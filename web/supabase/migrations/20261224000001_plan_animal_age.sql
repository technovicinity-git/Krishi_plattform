-- Age of the animals bought for a plan (for example "4–6 months"), shown on
-- the plan page and printed on the agreements. Optional free text.

alter table public.investment_plans
  add column if not exists animal_age_en text,
  add column if not exists animal_age_bn text;
