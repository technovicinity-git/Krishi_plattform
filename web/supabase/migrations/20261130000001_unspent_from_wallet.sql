-- Unspent fund money comes back out of the farmer's wallet.
--
-- Approved fund requests are credited to the farmer's wallet
-- (20261123000001). When a sale is confirmed (or a batch closed as a total
-- loss), funds_returned is the part of that money the farmer didn't spend.
-- Before: the farmer had to send all of it back with the sale money, while it
-- could still sit in her wallet (and be withdrawn later).
--
-- Now:
-- - funds_from_wallet: the part of funds_returned her wallet covers, decided
--   when the sale is confirmed (hold_unspent_from_wallet). It is held: it
--   can't be withdrawn while the sale waits to be settled.
-- - She sends sale_amount + funds_returned - funds_from_wallet.
-- - At settlement funds_from_wallet is taken out of her wallet
--   ('funds_returned' transaction).
-- funds_returned keeps its meaning (all unspent money), so the settlement
-- math is unchanged. Existing sales have funds_from_wallet = 0 and behave as
-- before.

alter table public.investment_sales
  add column if not exists funds_from_wallet numeric(14,2) not null default 0
  check (funds_from_wallet >= 0);

alter table public.investment_sales drop constraint if exists investment_sales_funds_from_wallet_le_returned;
alter table public.investment_sales
  add constraint investment_sales_funds_from_wallet_le_returned
  check (funds_from_wallet <= funds_returned);

alter table public.wallet_transactions drop constraint if exists wallet_transactions_type_check;
alter table public.wallet_transactions
  add constraint wallet_transactions_type_check
  check (type in ('settlement_payout', 'settlement_share', 'withdrawal', 'withdrawal_reversal',
                  'adjustment', 'fund_release', 'monthly_pay', 'funds_returned'));

-- One wallet deduction per batch.
create unique index if not exists wallet_tx_funds_returned_once
  on public.wallet_transactions(investment_id) where type = 'funds_returned';

-- Wallet money held for confirmed sales that aren't settled yet.
create or replace function public.wallet_held(p_user_id uuid, p_exclude_sale uuid default null)
returns numeric
language sql
stable
as $$
  select coalesce(sum(funds_from_wallet), 0)
    from public.investment_sales
   where farmer_id = p_user_id
     and status in ('awaiting_remittance', 'remittance_submitted')
     and (p_exclude_sale is null or id <> p_exclude_sale);
$$;

revoke all on function public.wallet_held(uuid, uuid) from public, anon, authenticated;
grant execute on function public.wallet_held(uuid, uuid) to service_role;

-- Decide how much of a confirmed sale's unspent money the farmer's wallet
-- covers, and hold it. Returns the amount held.
create or replace function public.hold_unspent_from_wallet(p_sale_id uuid)
returns numeric
language plpgsql
as $$
declare
  v_sale record;
  v_balance numeric;
  v_take numeric;
begin
  select id, farmer_id, funds_returned, status
    into v_sale
    from public.investment_sales
   where id = p_sale_id
   for update;

  if v_sale.id is null or v_sale.farmer_id is null
     or v_sale.status not in ('awaiting_remittance', 'remittance_submitted') then
    return 0;
  end if;

  -- Same lock as request_withdrawal, so a withdrawal can't slip in between.
  perform pg_advisory_xact_lock(hashtext('wallet:' || v_sale.farmer_id::text));

  select coalesce(sum(amount), 0) into v_balance
    from public.wallet_transactions where user_id = v_sale.farmer_id;

  v_take := round(least(v_sale.funds_returned,
                        greatest(v_balance - public.wallet_held(v_sale.farmer_id, p_sale_id), 0)), 2);

  update public.investment_sales set funds_from_wallet = v_take where id = p_sale_id;
  return v_take;
end;
$$;

revoke all on function public.hold_unspent_from_wallet(uuid) from public, anon, authenticated;
grant execute on function public.hold_unspent_from_wallet(uuid) to service_role;

-- Withdrawals can't touch held money.
create or replace function public.request_withdrawal(
  p_user_id uuid,
  p_amount numeric,
  p_min_amount numeric
)
returns uuid
language plpgsql
as $$
declare
  v_balance numeric;
  v_pref record;
  v_id uuid;
  v_ref text;
begin
  perform pg_advisory_xact_lock(hashtext('wallet:' || p_user_id::text));

  if p_amount < p_min_amount then
    raise exception 'BELOW_MINIMUM' using errcode = 'P0001';
  end if;

  select coalesce(sum(amount), 0) - public.wallet_held(p_user_id) into v_balance
    from public.wallet_transactions where user_id = p_user_id;
  if p_amount > v_balance then
    raise exception 'INSUFFICIENT_BALANCE' using errcode = 'P0001';
  end if;

  select * into v_pref from public.withdrawal_preferences where user_id = p_user_id;
  if v_pref.user_id is null then
    raise exception 'NO_PAYOUT_ACCOUNT' using errcode = 'P0001';
  end if;

  insert into public.withdrawal_requests (
    user_id, amount, method, account_holder_name, mfs_provider, mobile_number,
    bank_name, bank_account_number, bank_branch, bank_routing_number
  ) values (
    p_user_id, p_amount, v_pref.method, v_pref.account_holder_name, v_pref.mfs_provider,
    v_pref.mobile_number, v_pref.bank_name, v_pref.bank_account_number,
    v_pref.bank_branch, v_pref.bank_routing_number
  )
  returning id, reference into v_id, v_ref;

  insert into public.wallet_transactions (user_id, type, amount, description, withdrawal_id)
  values (p_user_id, 'withdrawal', -p_amount, 'Withdrawal ' || v_ref, v_id);

  return v_id;
end;
$$;

revoke all on function public.request_withdrawal(uuid, numeric, numeric) from public, anon, authenticated;
grant execute on function public.request_withdrawal(uuid, numeric, numeric) to service_role;

-- Settlement also takes the held unspent money out of the farmer's wallet.
create or replace function public.settle_investment_sale(
  p_sale_id uuid,
  p_admin_id uuid,
  p_capital numeric,
  p_funds_released numeric,
  p_sale_amount numeric,
  p_total_return numeric,
  p_net_result numeric,
  p_outcome text,
  p_investor_payout numeric,
  p_farmer_share numeric,
  p_steward_share numeric,
  p_platform_share numeric,
  p_split jsonb,
  p_note text
)
returns uuid
language plpgsql
as $$
declare
  v_investment_id uuid;
  v_settlement_id uuid;
begin
  update public.investment_sales
     set status = 'settled',
         received_by = p_admin_id,
         received_at = now(),
         remit_rejection_reason = null
   where id = p_sale_id
     and status = 'remittance_submitted'
  returning investment_id into v_investment_id;

  if v_investment_id is null then
    raise exception 'SALE_NOT_READY' using errcode = 'P0001';
  end if;

  -- No monthly pay is sent for this batch while it settles.
  perform 1 from public.investments where id = v_investment_id for update;

  insert into public.investment_settlements (
    investment_id, sale_id, capital, funds_released, sale_amount, total_return,
    net_result, outcome, investor_payout, farmer_share, steward_share,
    platform_share, split, note, settled_by
  ) values (
    v_investment_id, p_sale_id, p_capital, p_funds_released, p_sale_amount, p_total_return,
    p_net_result, p_outcome, p_investor_payout, p_farmer_share, p_steward_share,
    p_platform_share, p_split, p_note, p_admin_id
  )
  returning id into v_settlement_id;

  update public.investments
     set status = 'completed',
         current_stage = 'settled'
   where id = v_investment_id;

  perform public.settle_monthly_pay(v_investment_id, v_settlement_id, p_admin_id);
  perform public.credit_settlement(v_settlement_id);

  insert into public.wallet_transactions (user_id, type, amount, description, investment_id)
  select s.farmer_id, 'funds_returned', -s.funds_from_wallet,
         'Unspent funds for ' || i.reference || ' returned from wallet', s.investment_id
    from public.investment_sales s
    join public.investments i on i.id = s.investment_id
   where s.id = p_sale_id
     and s.farmer_id is not null
     and s.funds_from_wallet > 0
  on conflict (investment_id) where type = 'funds_returned' do nothing;

  return v_settlement_id;
end;
$$;
