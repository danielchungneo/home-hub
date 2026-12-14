-- Bathroom games: Porcelain Picasso + Toilet Telephone (async collaborative turns).

create table public.bathroom_guests (
  id uuid not null,
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  display_name text not null
    check (char_length(trim(display_name)) between 1 and 80),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (household_id, id)
);

create index bathroom_guests_household_updated_idx
  on public.bathroom_guests (household_id, updated_at desc);

alter table public.bathroom_guests enable row level security;

create policy bathroom_guests_select on public.bathroom_guests
for select to authenticated
using (household_id = public.current_household_id());

create policy bathroom_guests_insert on public.bathroom_guests
for insert to authenticated
with check (household_id = public.current_household_id());

create policy bathroom_guests_update on public.bathroom_guests
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());

create policy bathroom_guests_delete on public.bathroom_guests
for delete to authenticated
using (household_id = public.current_household_id());

create table public.bathroom_games (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  type text not null check (type in ('porcelain_picasso', 'toilet_telephone')),
  status text not null default 'active'
    check (status in ('active', 'completed', 'hidden')),
  current_turn integer not null default 1 check (current_turn >= 1),
  total_turns integer not null check (total_turns >= 2 and total_turns <= 12),
  composite_image_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz
);

create index bathroom_games_household_type_status_created_idx
  on public.bathroom_games (household_id, type, status, created_at asc);

create index bathroom_games_household_completed_idx
  on public.bathroom_games (household_id, completed_at desc)
  where status = 'completed';

alter table public.bathroom_games enable row level security;

create policy bathroom_games_select on public.bathroom_games
for select to authenticated
using (household_id = public.current_household_id());

create policy bathroom_games_insert on public.bathroom_games
for insert to authenticated
with check (household_id = public.current_household_id());

create policy bathroom_games_update on public.bathroom_games
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());

create policy bathroom_games_delete on public.bathroom_games
for delete to authenticated
using (household_id = public.current_household_id());

create table public.bathroom_game_turns (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.bathroom_games (id) on delete cascade,
  turn_index integer not null check (turn_index >= 1),
  guest_id uuid not null,
  display_name text not null
    check (char_length(trim(display_name)) between 1 and 80),
  contribution_type text not null check (contribution_type in ('text', 'drawing')),
  section text check (section is null or section in ('head', 'torso', 'legs')),
  text_content text check (text_content is null or char_length(text_content) <= 120),
  drawing_image_path text,
  idempotency_key text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (game_id, turn_index),
  unique (game_id, guest_id),
  unique (game_id, idempotency_key)
);

create index bathroom_game_turns_game_idx
  on public.bathroom_game_turns (game_id, turn_index);

alter table public.bathroom_game_turns enable row level security;

create policy bathroom_game_turns_select on public.bathroom_game_turns
for select to authenticated
using (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);

create policy bathroom_game_turns_insert on public.bathroom_game_turns
for insert to authenticated
with check (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);

create policy bathroom_game_turns_delete on public.bathroom_game_turns
for delete to authenticated
using (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);

create table public.bathroom_turn_reservations (
  game_id uuid not null references public.bathroom_games (id) on delete cascade,
  turn_index integer not null check (turn_index >= 1),
  guest_id uuid not null,
  reservation_token uuid not null default gen_random_uuid(),
  expires_at timestamptz not null,
  renewed_at timestamptz not null default timezone('utc', now()),
  primary key (game_id, turn_index)
);

create index bathroom_turn_reservations_expires_idx
  on public.bathroom_turn_reservations (expires_at);

alter table public.bathroom_turn_reservations enable row level security;

create policy bathroom_turn_reservations_select on public.bathroom_turn_reservations
for select to authenticated
using (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);

create policy bathroom_turn_reservations_insert on public.bathroom_turn_reservations
for insert to authenticated
with check (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);

create policy bathroom_turn_reservations_update on public.bathroom_turn_reservations
for update to authenticated
using (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
)
with check (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);

create policy bathroom_turn_reservations_delete on public.bathroom_turn_reservations
for delete to authenticated
using (
  exists (
    select 1 from public.bathroom_games g
    where g.id = game_id and g.household_id = public.current_household_id()
  )
);
