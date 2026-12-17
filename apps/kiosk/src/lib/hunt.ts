import type { Database } from '@hub/shared'

// House hunts (Games). Pure helpers shared by the hunt screens: timing, hint ladder, copy.

export type HuntRow = Database['public']['Tables']['hunts']['Row']
export type HuntStep = Database['public']['Tables']['hunt_steps']['Row']
export type HuntSession = Omit<Database['public']['Tables']['hunt_sessions']['Row'], 'hunt_elapsed_seconds'>
export type HuntPlayer = Pick<Database['public']['Tables']['hunt_session_players']['Row'], 'id' | 'name' | 'color' | 'joined_at'>
export type HuntEvent = Database['public']['Tables']['hunt_events']['Row']
export type LeaderboardEntry = Database['public']['Tables']['leaderboard_entries']['Row']

export const TEAM_NAME_MAX = 20
export const CODE_LENGTH = 5

export interface HuntContent {
  heroBlurb?: string
  intro?: string
  minutes?: number
  coasters?: boolean
  coasterCaption?: string
}

export const huntContent = (h: Pick<HuntRow, 'content'> | null | undefined) => (h?.content ?? {}) as HuntContent

/** Postgres interval text ("01:02:03.5", "1 day 00:00:04") to seconds. */
export function intervalSeconds(value: unknown): number {
  if (typeof value === 'number') return value
  if (typeof value !== 'string' || !value) return 0
  let days = 0
  const dayMatch = value.match(/(-?\d+)\s+days?/)
  if (dayMatch) days = Number(dayMatch[1])
  const time = value.match(/(-?)(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/)
  let secs = 0
  if (time) secs = (Number(time[2]) * 3600 + Number(time[3]) * 60 + Number(time[4])) * (time[1] === '-' ? -1 : 1)
  return days * 86400 + secs
}

export const HINT_PENALTY_SECONDS = 60

/** Elapsed hunt time in ms: server now − started − paused + 1 min per hint, frozen at stopped/paused. */
export function elapsedMs(
  s: Pick<HuntSession, 'started_at' | 'stopped_at' | 'paused_at' | 'paused_total'> & { hints_used?: number },
  serverNowMs: number,
  stoppedOverrideMs?: number | null,
) {
  if (!s.started_at) return 0
  const start = Date.parse(s.started_at)
  const end = stoppedOverrideMs ?? (s.stopped_at ? Date.parse(s.stopped_at) : s.paused_at ? Date.parse(s.paused_at) : serverNowMs)
  const penalty = (s.hints_used ?? 0) * HINT_PENALTY_SECONDS * 1000
  return Math.max(0, end - start - intervalSeconds(s.paused_total) * 1000 + penalty)
}

export function fmtClock(ms: number) {
  const t = Math.floor(Math.max(0, ms) / 1000)
  const m = Math.floor(t / 60)
  return `${m}:${String(t % 60).padStart(2, '0')}`
}

const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

type StepConfig = {
  piano?: { word?: string; kind?: string }
  slide?: { theme?: string }
}
const cfg = (step: HuntStep) => (step.config ?? {}) as StepConfig

export type LadderKind = 'text' | 'slide' | 'jig' | 'lock' | 'piano'

/** The hint ladder for the current step/phase. `max` is the "Show me how" tier. */
export function ladderFor(step: HuntStep, phase: string | null) {
  if (step.type === 'slide') return { kind: 'slide' as const, list: list(step.hints), max: 4 }
  if (step.type === 'jigsaw') return { kind: 'jig' as const, list: list(step.hints), max: 3 }
  if (step.type === 'piano' && phase === 'lock') {
    const l = list(step.diff_hints)
    return { kind: 'lock' as const, list: l, max: Math.max(1, l.length) }
  }
  if (step.type === 'piano' && phase === 'play') return { kind: 'piano' as const, list: list(step.play_hints), max: 3 }
  if (step.type === 'treasure' && (phase === 'b' || phase === 'dug')) {
    const l = list(step.hints_b)
    return { kind: 'text' as const, list: l, max: Math.max(1, l.length) }
  }
  const l = list(step.hints)
  return { kind: 'text' as const, list: l, max: Math.max(1, l.length) }
}

export function hintButtonLabel(level: number, max: number) {
  if (level >= max - 1) return 'Show me how'
  return level ? 'Another hint' : 'Stuck? Show a hint'
}

export function hintCardLabel(level: number, max: number) {
  if (level >= max) return 'Show me how'
  return level > 1 ? `Hint ${level}` : 'Hint'
}

/** What the kiosk's sticky note says. Puzzle finals describe what the phones are showing. */
export function kioskHintText(step: HuntStep, phase: string | null, level: number) {
  const { kind, list: l, max } = ladderFor(step, phase)
  const final = level >= max
  const c = cfg(step)
  if (kind === 'slide') return final ? 'The phones are walking you through the solution, one move at a time.' : l[Math.min(level, 3) - 1] ?? ''
  if (kind === 'jig') {
    return final ? 'The phones show where the next piece goes, and Moose puts one piece in for you each time you ask.' : l[level - 1] ?? ''
  }
  if (kind === 'lock') return l[Math.min(level, l.length) - 1] ?? ''
  if (kind === 'piano') {
    const word = c.piano?.word ?? ''
    return final ? `The word is ${word}. Play ${word.split('').join(', ')} on the piano, in that order.` : l[level - 1] ?? ''
  }
  return l[Math.min(level, l.length) - 1] ?? ''
}

export function rightNowBlurb(step: HuntStep, phase: string | null) {
  switch (step.type) {
    case 'riddle': return 'Read the riddle on your phones, find the spot, then tap the tag.'
    case 'slide': return cfg(step).slide?.theme === 'trash'
      ? 'Slide the scraps on any phone until the puzzle box drops into the trashcan.'
      : 'Slide the blocks on any phone until the scroll drops out.'
    case 'jigsaw': return 'Rebuild the torn photo on a phone to find the next room.'
    case 'piano':
      if (phase === 'play') return 'Spell the word by playing notes on the real piano.'
      if (phase === 'lock') return 'Compare the photo to the room to find the playing cards and enter the 4-digit code.'
      return 'Find the room in the photo and tap the clue sticker on the piano.'
    case 'collar': return 'Find Moose and tap the tag on his collar.'
    case 'treasure': return 'Selfie unlocks the yard map. Pull up the green spout, then bring the bone code back here.'
    default: return ''
  }
}

export function stepKind(step: HuntStep, phase: string | null) {
  if (step.type === 'piano' && phase === 'play') return cfg(step).piano?.kind ?? step.kind
  if (step.type === 'piano' && phase === 'lock') return step.kind
  return step.kind
}

/** Case-log events (code tries, pauses and hints stay out of the log). */
export const CASE_LOG_KINDS = new Set(['checkin', 'phase', 'puzzle_solved', 'code_ok'])

// ---------- Team name (kiosk soft keyboard) ----------

/** Type one key into the team name: no leading or double spaces, 20 characters max. */
export function typeIntoName(name: string, key: string) {
  if (name.length >= TEAM_NAME_MAX) return name
  if (key === ' ' && (!name.length || name.endsWith(' '))) return name
  return name + key
}

export const cleanTeamName = (name: string) => name.replace(/\s+/g, ' ').trim()

/** Coaster engraving shrinks with the name so 20 characters still fit on one line. */
export function coasterFontSize(name: string) {
  const n = name.length
  return n > 16 ? 17 : n > 12 ? 21 : n > 10 ? 26 : 34
}

export function rankOf(entries: Pick<LeaderboardEntry, 'id' | 'seconds' | 'finished_at'>[], mine: { seconds: number; finished_at: string }) {
  const better = entries.filter(
    (e) => e.seconds < mine.seconds || (e.seconds === mine.seconds && e.finished_at < mine.finished_at),
  ).length
  return better + 1
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
