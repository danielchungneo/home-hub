// House hunts (Games): queries, RPC mutations, the server clock and one realtime channel per session.
// Lives outside hooks.ts so none of it loads until the Games screen opens.
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'
import { ensureSession, supabase } from '../lib/supabase'
import type { HuntEvent, HuntPlayer, HuntRow, HuntSession, HuntStep, LeaderboardEntry } from '../lib/hunt'

type Result<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>

async function run<T>(query: () => Result<T>): Promise<T> {
  await ensureSession()
  const { data, error } = await query()
  if (error) throw new Error(error.message)
  return data as T
}

/** A fetch that never reached the server (as opposed to the server saying no). */
export function isNetworkError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err)
  return /failed to fetch|network|load failed|fetch failed|timeout/i.test(msg) || !navigator.onLine
}

// ---------- Server clock: offset + online, shared by every timer on screen ----------

type ClockState = { offsetMs: number; online: boolean; synced: boolean }
let clock: ClockState = { offsetMs: 0, online: true, synced: false }
const listeners = new Set<() => void>()
const setClock = (next: Partial<ClockState>) => {
  clock = { ...clock, ...next }
  listeners.forEach((l) => l())
}

export const serverNowMs = () => Date.now() + clock.offsetMs

/** Ask the server for its time (one round trip), then mark the hub online or offline. */
export async function syncServerClock() {
  try {
    await ensureSession()
    const t0 = Date.now()
    const { data, error } = await supabase.rpc('server_now')
    const t1 = Date.now()
    if (error || !data) throw new Error(error?.message ?? 'No server time')
    setClock({ offsetMs: Date.parse(data) - (t0 + t1) / 2, online: true, synced: true })
    return true
  } catch {
    setClock({ online: false })
    return false
  }
}

export const markOffline = () => setClock({ online: false })

export function useServerClock() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    () => clock,
  )
}

/** Mount once (the Games root): keeps the offset fresh and retries fast while offline. */
export function useServerClockSync() {
  const state = useServerClock()
  useEffect(() => {
    void syncServerClock()
    const id = window.setInterval(() => void syncServerClock(), clock.online ? 30_000 : 5_000)
    const onOnline = () => void syncServerClock()
    const onOffline = () => markOffline()
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [state.online])
}

// ---------- Queries ----------

const huntsQuery = () =>
  queryOptions({
    queryKey: ['hunts'],
    queryFn: () =>
      run<HuntRow[]>(() =>
        supabase.from('hunts').select('*').neq('status', 'archived').order('no'),
      ),
  })

/** Fastest finish per hunt, for "Record: 28:32 · Bone Squad". */
const huntRecordsQuery = () =>
  queryOptions({
    queryKey: ['huntRecords'],
    queryFn: async () => {
      const rows = await run<Pick<LeaderboardEntry, 'hunt_id' | 'team_name' | 'seconds' | 'finished_at'>[]>(() =>
        supabase
          .from('leaderboard_entries')
          .select('hunt_id, team_name, seconds, finished_at')
          .order('seconds')
          .order('finished_at')
          .limit(500),
      )
      const best = new Map<string, { team: string; seconds: number }>()
      for (const r of rows) if (!best.has(r.hunt_id)) best.set(r.hunt_id, { team: r.team_name, seconds: r.seconds })
      return best
    },
  })

const liveSessionQuery = () =>
  queryOptions({
    queryKey: ['huntSession'],
    queryFn: async () =>
      (await run<HuntSession[]>(() =>
        supabase
          .from('hunt_sessions')
          .select('*')
          .in('status', ['lobby', 'running', 'paused', 'finished'])
          .order('created_at', { ascending: false })
          .limit(1),
      ))[0] ?? null,
  })

const huntStepsQuery = (huntId: string | null) =>
  queryOptions({
    queryKey: ['huntSteps', huntId],
    enabled: Boolean(huntId),
    staleTime: 5 * 60_000,
    queryFn: () => run<HuntStep[]>(() => supabase.from('hunt_steps').select('*').eq('hunt_id', huntId!).order('n')),
  })

const huntPlayersQuery = (sessionId: string | null) =>
  queryOptions({
    queryKey: ['huntPlayers', sessionId],
    enabled: Boolean(sessionId),
    queryFn: () =>
      run<HuntPlayer[]>(() =>
        supabase.from('hunt_session_players').select('id, name, color, joined_at').eq('session_id', sessionId!).order('joined_at'),
      ),
  })

const huntEventsQuery = (sessionId: string | null) =>
  queryOptions({
    queryKey: ['huntEvents', sessionId],
    enabled: Boolean(sessionId),
    queryFn: () =>
      run<HuntEvent[]>(() =>
        supabase.from('hunt_events').select('*').eq('session_id', sessionId!).order('id', { ascending: false }).limit(20),
      ),
  })

const leaderboardQuery = (huntId: string | null) =>
  queryOptions({
    queryKey: ['leaderboard', huntId],
    enabled: Boolean(huntId),
    queryFn: () =>
      run<LeaderboardEntry[]>(() =>
        supabase
          .from('leaderboard_entries')
          .select('*')
          .eq('hunt_id', huntId!)
          .order('seconds')
          .order('finished_at')
          .limit(500),
      ),
  })

export const useHunts = () => useQuery(huntsQuery())
export const useHuntRecords = () => useQuery(huntRecordsQuery())
export const useLiveHuntSession = () => useQuery(liveSessionQuery())
export const useHuntSteps = (huntId: string | null) => useQuery(huntStepsQuery(huntId))
export const useHuntPlayers = (sessionId: string | null) => useQuery(huntPlayersQuery(sessionId))
export const useHuntEvents = (sessionId: string | null) => useQuery(huntEventsQuery(sessionId))
export const useLeaderboard = (huntId: string | null) => useQuery(leaderboardQuery(huntId))

let channelCount = 0

/** One realtime channel for the open session: the row, its players, its case log and the board. */
export function useHuntLive(sessionId: string | null) {
  const queryClient = useQueryClient()
  useEffect(() => {
    let cancelled = false
    let channel: ReturnType<typeof supabase.channel> | undefined
    const refresh = (...keys: string[]) => () => {
      for (const key of keys) void queryClient.invalidateQueries({ queryKey: [key] })
    }
    void ensureSession().then(() => {
      if (cancelled) return
      let joined = false
      let c = supabase
        .channel(`hunt:${sessionId ?? 'none'}:${++channelCount}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'hunt_sessions' }, refresh('huntSession'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'leaderboard_entries' }, refresh('leaderboard', 'huntRecords'))
      if (sessionId) {
        const filter = `session_id=eq.${sessionId}`
        c = c
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hunt_session_players', filter }, refresh('huntPlayers'))
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'hunt_events', filter }, refresh('huntEvents'))
      }
      channel = c.subscribe((status) => {
        if (status !== 'SUBSCRIBED') return
        // A rejoin means the connection dropped; catch up on anything missed.
        if (joined) refresh('huntSession', 'huntPlayers', 'huntEvents', 'leaderboard', 'huntRecords')()
        joined = true
      })
    })
    return () => {
      cancelled = true
      if (channel) void supabase.removeChannel(channel)
    }
  }, [queryClient, sessionId])
}

// ---------- Mutations (every state change is a server function) ----------

function useSessionRpc<TVars>(call: (vars: TVars) => Result<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (vars: TVars) => run(() => call(vars)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['huntSession'] }),
  })
}

export const useCreateLobby = () => useSessionRpc((huntId: string) => supabase.rpc('hunt_create_lobby', { p_hunt_id: huntId }))
export const useBeginHunt = () => useSessionRpc((sessionId: string) => supabase.rpc('hunt_begin', { p_session_id: sessionId }))
export const usePauseHunt = () => useSessionRpc((sessionId: string) => supabase.rpc('hunt_pause', { p_session_id: sessionId }))
export const useResumeHunt = () => useSessionRpc((sessionId: string) => supabase.rpc('hunt_resume', { p_session_id: sessionId }))
export const useEndHunt = () => useSessionRpc((sessionId: string) => supabase.rpc('hunt_end', { p_session_id: sessionId }))
export const useNextHint = () =>
  useSessionRpc((v: { sessionId: string; step: number; phase: string | null }) =>
    supabase.rpc('hunt_next_hint', { p_session_id: v.sessionId, p_step: v.step, p_phase: v.phase ?? undefined }),
  )

export type CodeResult = { ok: boolean; reason?: 'wrong' | 'locked' | 'not_running' | 'finished' | null; stoppedAt?: string; seconds?: number; step?: number }

export async function submitCode(sessionId: string, code: string, enteredAt?: string) {
  return run<CodeResult>(() =>
    supabase.rpc('hunt_submit_code', { p_session_id: sessionId, p_code: code, p_entered_at: enteredAt }) as Result<CodeResult>,
  )
}

export type SaveResult = { entryId: string; teamName: string; seconds: number; rank: number; total: number }

export function useSaveResult() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { sessionId: string; teamName: string; coasters: number | null }) =>
      run<SaveResult>(() =>
        supabase.rpc('hunt_save_result', {
          p_session_id: v.sessionId,
          p_team_name: v.teamName,
          p_coasters: v.coasters ?? undefined,
        }) as Result<SaveResult>,
      ),
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] }),
      queryClient.invalidateQueries({ queryKey: ['huntRecords'] }),
    ]),
  })
}

// ---------- Kiosk-local memory that must survive a reload ----------

const DISMISSED_KEY = 'hunt.dismissedSession'
const PENDING_KEY = 'hunt.pendingCode'

/** A finished session the kiosk has moved past (Done / Don't save our time). */
export const dismissedSession = () => localStorage.getItem(DISMISSED_KEY)
export const dismissSession = (id: string) => localStorage.setItem(DISMISSED_KEY, id)

/** A code typed while offline. The stop time is fixed at Enter and checked on reconnect. */
export type PendingCode = { sessionId: string; code: string; enteredAt: string }
export function readPendingCode(): PendingCode | null {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as PendingCode | null
  } catch {
    return null
  }
}
export const writePendingCode = (p: PendingCode | null) =>
  p ? localStorage.setItem(PENDING_KEY, JSON.stringify(p)) : localStorage.removeItem(PENDING_KEY)
