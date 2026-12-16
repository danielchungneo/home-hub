-- Each hint adds a 1-minute (+60s) penalty to the hunt clock and leaderboard time.
-- Jigsaw "peek" stays free so toggling the faint photo overlay doesn't add penalties.

create or replace function public.hunt_elapsed_seconds(s public.hunt_sessions)
returns integer
language sql
stable
as $$
  select case
    when s.started_at is null then 0
    else greatest(0, floor(extract(epoch from (
      coalesce(s.stopped_at, s.paused_at, now()) - s.started_at - s.paused_total
    ))))::integer + coalesce(s.hints_used, 0) * 60
  end
$$;

create or replace function public._hunt_bump_hint(p_session_id uuid, p_peek boolean)
returns void
language sql
security definer
set search_path = public
as $$
  update public.hunt_sessions
  set hint_level = hint_level + case when p_peek then 0 else 1 end,
      hints_used = hints_used + case when p_peek then 0 else 1 end
  where id = p_session_id
$$;
