-- Bathroom art: the kiosk shows new gallery pieces until someone marks them as seen.

alter table public.bathroom_doodles
  add column if not exists kiosk_seen_at timestamptz;

alter table public.bathroom_games
  add column if not exists kiosk_seen_at timestamptz;

-- Everything already on the wall counts as seen, so the kiosk only announces new pieces.
update public.bathroom_doodles set kiosk_seen_at = timezone('utc', now()) where kiosk_seen_at is null;
update public.bathroom_games set kiosk_seen_at = timezone('utc', now())
  where kiosk_seen_at is null and status = 'completed';

create index if not exists bathroom_doodles_household_unseen_idx
  on public.bathroom_doodles (household_id, created_at)
  where kiosk_seen_at is null;

create index if not exists bathroom_games_household_unseen_idx
  on public.bathroom_games (household_id, completed_at)
  where kiosk_seen_at is null and status = 'completed';

-- The kiosk may only stamp kiosk_seen_at on doodles; the art itself stays as the guest left it.
revoke update on public.bathroom_doodles from authenticated;
grant update (kiosk_seen_at) on public.bathroom_doodles to authenticated;

create policy bathroom_doodles_update on public.bathroom_doodles
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());

-- Games finish with an UPDATE (status -> completed), so the kiosk needs their changes live.
alter publication supabase_realtime add table public.bathroom_games;
