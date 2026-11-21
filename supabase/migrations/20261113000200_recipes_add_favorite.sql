alter table public.recipes
  add column if not exists favorite boolean not null default false;

comment on column public.recipes.favorite is 'Family favorite — shown on recipe cards and the Family favorites filter.';
