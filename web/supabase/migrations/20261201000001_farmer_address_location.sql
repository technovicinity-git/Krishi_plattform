-- A farmer's address as division → district → thana (picked from the fixed
-- location lists) plus the village/road line. present_address keeps the full
-- address as text ("line, thana, district, division") so everything that
-- shows it keeps working; the ids let us filter and localise by place later.
-- Existing farmers keep their free-text address with null ids.

alter table public.kyc_profiles
  add column if not exists division_id uuid references public.divisions(id) on delete set null,
  add column if not exists district_id uuid references public.districts(id) on delete set null,
  add column if not exists thana_id uuid references public.thanas(id) on delete set null,
  add column if not exists address_line text;

create index if not exists kyc_profiles_district_idx on public.kyc_profiles(district_id);
create index if not exists kyc_profiles_thana_idx on public.kyc_profiles(thana_id);
