-- What a person agreed to at sign-up (investor and supervisor/steward).
-- Terms and the privacy policy are required for new accounts; promotional
-- messages are optional. Accounts made before this change have nulls/false.

alter table public.users
  add column if not exists terms_accepted_at   timestamptz,
  add column if not exists privacy_accepted_at timestamptz,
  add column if not exists marketing_opt_in    boolean not null default false,
  add column if not exists marketing_opt_in_at timestamptz;
