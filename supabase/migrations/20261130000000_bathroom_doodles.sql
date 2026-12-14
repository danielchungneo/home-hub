-- Bathroom art: guest doodles via QR (phone page + bathroom-art edge function).

alter table public.households
  add column if not exists bathroom_art_token uuid not null default gen_random_uuid();

create unique index if not exists households_bathroom_art_token_uidx
  on public.households (bathroom_art_token);

create table public.bathroom_doodles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  image_path text not null,
  signature text not null check (char_length(trim(signature)) between 1 and 80),
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default timezone('utc', now())
);

create index bathroom_doodles_household_created_idx
  on public.bathroom_doodles (household_id, created_at desc);

alter table public.bathroom_doodles enable row level security;

create policy bathroom_doodles_select on public.bathroom_doodles
for select to authenticated
using (household_id = public.current_household_id());

create policy bathroom_doodles_insert on public.bathroom_doodles
for insert to authenticated
with check (household_id = public.current_household_id());

create policy bathroom_doodles_delete on public.bathroom_doodles
for delete to authenticated
using (household_id = public.current_household_id());

alter publication supabase_realtime add table public.bathroom_doodles;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bathroom-doodles',
  'bathroom-doodles',
  false,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy bathroom_doodles_images_select on storage.objects
for select to authenticated
using (
  bucket_id = 'bathroom-doodles'
  and (storage.foldername(name))[1] = public.current_household_id()::text
);

create policy bathroom_doodles_images_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'bathroom-doodles'
  and (storage.foldername(name))[1] = public.current_household_id()::text
);

create policy bathroom_doodles_images_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'bathroom-doodles'
  and (storage.foldername(name))[1] = public.current_household_id()::text
);
