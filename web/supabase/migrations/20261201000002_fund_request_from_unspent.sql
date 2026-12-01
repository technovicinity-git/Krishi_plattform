-- A new fund request is first covered by money the farmer already holds for
-- the batch and hasn't spent; only the rest is new money.
--
-- Example: ৳80,000 released for the animals, which cost ৳70,000, and a
-- ৳4,000 expense: ৳6,000 is still unspent. A ৳10,000 feed request is then
-- approved: ৳6,000 comes from the unspent money (from_unspent) and ৳4,000 is
-- credited to the farmer's wallet.
--
-- from_unspent is decided when the steward approves (the API computes it from
-- the batch's spending, lib/investments/settlement.ts capitalSpent). Requests
-- approved before this change have 0 and behave as before.

alter table public.fund_requests
  add column if not exists from_unspent numeric(14,2) not null default 0;

alter table public.fund_requests drop constraint if exists fund_requests_from_unspent_range;
alter table public.fund_requests
  add constraint fund_requests_from_unspent_range
  check (from_unspent >= 0 and from_unspent <= amount);

-- Credit only the new money; nothing when unspent money covers it all.
create or replace function public.credit_fund_release()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('approved', 'disbursed')
     and (tg_op = 'INSERT' or old.status not in ('approved', 'disbursed'))
     and new.amount - new.from_unspent > 0 then
    insert into public.wallet_transactions (user_id, type, amount, description, investment_id, fund_request_id)
    select new.farmer_id, 'fund_release', new.amount - new.from_unspent,
           'Funds for ' || coalesce(i.reference, 'batch') || ' (' || replace(new.purpose, '_', ' ') || ')',
           new.investment_id, new.id
      from public.investments i
     where i.id = new.investment_id
    on conflict (fund_request_id) where fund_request_id is not null do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.credit_fund_release() from public, anon, authenticated;
grant execute on function public.credit_fund_release() to service_role;
