-- Location moves from the plan to each supervisor (steward) offering: one
-- plan, e.g. "Cow fattening", can be offered by supervisors in different
-- districts. The offering carries division + district; thana is no longer
-- used (the column stays so old rows keep their data).
--
-- Existing offerings copy their plan's division and district, so public
-- offering links (plan-district-supervisor) do not change. The plan columns
-- stay for history but are no longer required or read.

alter table public.steward_plan_offerings
  add column if not exists division_id uuid references public.divisions(id) on delete restrict,
  add column if not exists district_id uuid references public.districts(id) on delete restrict;

update public.steward_plan_offerings o
   set division_id = p.division_id,
       district_id = p.district_id
  from public.investment_plans p
 where p.id = o.plan_id
   and o.district_id is null;

alter table public.steward_plan_offerings
  alter column division_id set not null,
  alter column district_id set not null;

create index if not exists offerings_district_idx on public.steward_plan_offerings(district_id);
create index if not exists offerings_division_idx on public.steward_plan_offerings(division_id);

alter table public.investment_plans
  alter column division_id drop not null,
  alter column district_id drop not null;
