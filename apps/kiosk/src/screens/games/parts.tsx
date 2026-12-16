import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Icon } from '../../components/Icon'
import { serverNowMs, syncServerClock, useServerClock } from '../../data/hunt'
import {
  TEAM_NAME_MAX,
  coasterFontSize,
  elapsedMs,
  fmtClock,
  shortDate,
  type HuntPlayer,
  type HuntSession,
  type LeaderboardEntry,
} from '../../lib/hunt'
import s from './Hunt.module.css'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function huntJoinUrl(joinToken: string) {
  const base = ((import.meta.env.VITE_HUNT_URL as string | undefined) || 'https://chung-smart-home.vercel.app')
    .replace(/\/$/, '')
    .replace(/\/hunt$/, '')
  return `${base}/api/hunt/join?s=${encodeURIComponent(joinToken)}`
}

export const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '?'

/** Golden-retriever Moose: the hunt's mascot, and the one who lost the bone. */
export function Moose({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <path
        className={s.mooseEar}
        d="M34 44c-6-8-18-10-24-4-7 7-6 26 1 40 5 10 16 14 24 8 6-5 8-16 6-26-1-7-3-12-7-18z"
      />
      <path
        className={s.mooseEar}
        d="M86 44c6-8 18-10 24-4 7 7 6 26-1 40-5 10-16 14-24 8-6-5-8-16-6-26 1-7 3-12 7-18z"
      />
      <path className={s.mooseMuzzle} d="M28 56c-3 5-3 16 1 24 3 6 9 8 12 4 2-8 1-18-2-24-2-3-7-6-11-4z" opacity=".55" />
      <path className={s.mooseMuzzle} d="M92 56c3 5 3 16-1 24-3 6-9 8-12 4-2-8-1-18 2-24 2-3 7-6 11-4z" opacity=".55" />
      <circle className={s.mooseFur} cx="60" cy="56" r="36" />
      <ellipse className={s.mooseFur} cx="28" cy="68" rx="10" ry="14" opacity=".9" />
      <ellipse className={s.mooseFur} cx="92" cy="68" rx="10" ry="14" opacity=".9" />
      <ellipse className={s.mooseMuzzle} cx="60" cy="74" rx="22" ry="18" />
      <ellipse className={s.mooseInk} cx="60" cy="66" rx="8" ry="6" />
      <circle className={s.mooseInk} cx="45" cy="50" r="5.2" />
      <circle className={s.mooseInk} cx="75" cy="50" r="5.2" />
      <circle className={s.mooseShine} cx="46.6" cy="48.4" r="1.7" />
      <circle className={s.mooseShine} cx="76.6" cy="48.4" r="1.7" />
      <path className={s.mooseMouth} d="M50 82q10 8 20 0" />
      <rect className={s.mooseCollar} x="30" y="92" width="60" height="10" rx="5" />
      <circle className={s.mooseTag} cx="60" cy="110" r="8" />
    </svg>
  )
}

/** Back of the wood coaster: one engraving, the same name as the leaderboard. */
export function Coaster({ name, size, caption, time }: { name: string; size: number; caption: string; time: string }) {
  const text = name || 'Your team'
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`Coaster back engraved: ${name || 'empty'}`}>
      <circle className={s.coasterWood} cx="100" cy="100" r="96" />
      <circle className={s.coasterEdge} cx="100" cy="100" r="96" />
      <circle className={s.coasterRing} cx="100" cy="100" r="78" />
      <g className={s.coasterInk} transform="translate(88 40)">
        <ellipse cx="5.5" cy="10" rx="2" ry="2.6" />
        <ellipse cx="9.5" cy="5.6" rx="2" ry="2.6" />
        <ellipse cx="14.5" cy="5.6" rx="2" ry="2.6" />
        <ellipse cx="18.5" cy="10" rx="2" ry="2.6" />
        <path d="M12 11c-3 0-6.2 4-6.2 6.6 0 2 1.7 2.8 3.1 2.3 1.2-.4 2-.8 3.1-.8s1.9.4 3.1.8c1.4.5 3.1-.3 3.1-2.3C18.2 15 15 11 12 11z" />
      </g>
      <text
        className={cx(s.coasterName, name ? s.coasterInk : s.coasterPlaceholder)}
        x="100"
        y="112"
        textAnchor="middle"
        fontSize={coasterFontSize(text)}
      >
        {text}
      </text>
      <text className={cx(s.coasterCaption, s.coasterInk)} x="100" y="146" textAnchor="middle" fontSize="11">
        {`${caption.toUpperCase()} · ${time}`}
      </text>
    </svg>
  )
}

/**
 * The hunt clock. Ticks a text node every 500 ms from the server-synced clock, so React
 * doesn't re-render the scoreboard every second on the Pi.
 */
export function HuntTimer({
  session, className, stoppedAtMs,
}: {
  session: Pick<HuntSession, 'started_at' | 'stopped_at' | 'paused_at' | 'paused_total'> & { hints_used?: number }
  className?: string
  stoppedAtMs?: number | null
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const frozen = Boolean(session.stopped_at || session.paused_at || stoppedAtMs)
  useEffect(() => {
    const paint = () => {
      if (ref.current) ref.current.textContent = fmtClock(elapsedMs(session, serverNowMs(), stoppedAtMs))
    }
    paint()
    if (frozen) return
    const id = window.setInterval(paint, 500)
    return () => window.clearInterval(id)
  }, [session.started_at, session.stopped_at, session.paused_at, session.paused_total, session.hints_used, stoppedAtMs, frozen]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={ref} className={className} role="timer" aria-live="off">
      {fmtClock(elapsedMs(session, serverNowMs(), stoppedAtMs))}
    </span>
  )
}

const FOCUSABLE = 'button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])'

/** Modal over the scoreboard: focus moves in, Tab stays inside, Escape closes, focus goes back. */
export function HuntDialog({
  labelledBy, onClose, className, children, closeOnScrim,
}: {
  labelledBy: string
  onClose: () => void
  className?: string
  children: ReactNode
  closeOnScrim?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close.current()
        return
      }
      if (e.key !== 'Tab' || !ref.current) return
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (!items.length) return
      const [a, z] = [items[0], items[items.length - 1]]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      before?.focus?.()
    }
  }, [])
  return (
    <div className={s.scrim} onClick={closeOnScrim ? (e) => { if (e.target === e.currentTarget) onClose() } : undefined}>
      <div ref={ref} className={cx(s.dialog, className)} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  )
}

/** Session header: Moose, hunt name, live/offline status and who's playing. */
export function HuntTop({
  no, title, players, live, extra,
}: {
  no: number
  title: string
  players: HuntPlayer[]
  live: boolean
  extra?: ReactNode
}) {
  const { online } = useServerClock()
  return (
    <header className={s.top}>
      <Moose className={s.mooseSm} />
      <div>
        <div className={s.label}>Hunt #{no}</div>
        <h1 className={s.topTitle}>{title}</h1>
      </div>
      <div className={s.topMeta}>
        {extra}
        {live && (online ? (
          <span className={cx(s.pill, s.pillLive)}>
            <span className={s.dot} />
            Live · {players.length} phone{players.length === 1 ? '' : 's'}
          </span>
        ) : (
          <span className={cx(s.pill, s.pillAlert, s.offPill)} role="alert">
            <Icon name="wifi-off" size={26} />
            <span>Hub offline. Phones keep playing and the timer keeps counting. Reconnecting…</span>
            <Button variant="outline" pill onClick={() => void syncServerClock()}>Try now</Button>
          </span>
        ))}
        {live && players.length > 0 && (
          <div className={s.avatars} aria-label={`Players: ${players.map((p) => p.name).join(', ')}`}>
            {players.map((p) => (
              <span key={p.id} className={s.avatar} data-color={p.color}>{initial(p.name)}</span>
            ))}
          </div>
        )}
      </div>
    </header>
  )
}

export type BoardRow = Pick<LeaderboardEntry, 'id' | 'team_name' | 'seconds' | 'finished_at'> & { rank: number; mine: boolean }

export function boardRows(entries: LeaderboardEntry[], mineId?: string | null): BoardRow[] {
  return entries.map((e, i) => ({ ...e, rank: i + 1, mine: e.id === mineId }))
}

/** Top 10, plus "…" and your row when you finished further down. */
export function LeaderboardTable({ rows, compact }: { rows: BoardRow[]; compact?: boolean }) {
  if (!rows.length) {
    return (
      <div className={cx(s.emptySlot, s.lbEmpty)}>
        <Moose className={s.mooseLg} />
        <div className={s.emptyTitle}>No times yet</div>
        Be the first detectives on the board. The first finish sets the record.
      </div>
    )
  }
  const top = rows.slice(0, 10)
  const mine = rows.find((r) => r.mine)
  const row = (r: BoardRow) => (
    <tr key={r.id} className={r.mine ? s.mine : undefined} aria-current={r.mine ? 'true' : undefined}>
      <td className={s.lbRank}>
        {r.rank === 1 ? <span className={s.crown} aria-label="Record"><Icon name="trophy" size={34} /></span> : r.rank}
      </td>
      <td>
        {r.team_name}
        {r.mine && <span className={cx(s.pill, s.pillLive, s.youPill)}>You</span>}
      </td>
      <td className={s.lbTime}>{fmtClock(r.seconds * 1000)}</td>
      <td className={s.lbDate}>{r.mine ? 'Today' : shortDate(r.finished_at)}</td>
    </tr>
  )
  return (
    <div className={s.lbScroll}>
      <table className={cx(s.lb, compact && s.lbCompact)}>
        <thead>
          <tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Time</th><th scope="col">Date</th></tr>
        </thead>
        <tbody>
          {top.map(row)}
          {mine && mine.rank > 10 && (
            <>
              <tr className={s.gap}><td colSpan={4}>…</td></tr>
              {row(mine)}
            </>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function HuntSegmented({
  hunts, value, onChange,
}: {
  hunts: { id: string; no: number; title: string }[]
  value: string | null
  onChange: (id: string) => void
}) {
  return (
    <div className={s.seg} role="radiogroup" aria-label="Choose a hunt">
      {hunts.map((h) => (
        <button key={h.id} type="button" role="radio" aria-checked={value === h.id} onClick={() => onChange(h.id)}>
          #{h.no} {h.title}
        </button>
      ))}
    </div>
  )
}

const KB_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

/** Team-name keyboard with a live coaster preview. The 20-character cap matches the engraving. */
export function TeamKeyboard({
  value, shift, onKey, onShift, onBackspace, onDone, coaster,
}: {
  value: string
  shift: boolean
  onKey: (ch: string) => void
  onShift: () => void
  onBackspace: () => void
  onDone: () => void
  coaster: ReactNode
}) {
  const full = value.length >= TEAM_NAME_MAX
  const key = (ch: string) => (
    <button
      key={ch}
      type="button"
      className={s.kbKey}
      aria-disabled={full || undefined}
      onClick={() => { if (!full) onKey(ch) }}
    >
      {ch}
    </button>
  )
  return (
    <div className={s.kb} role="group" aria-label="On-screen keyboard">
      <div className={s.kbPreview}>
        {coaster}
        <div>
          <div className={s.label}>Live preview</div>
          <div className={s.kbPreviewTitle}>Back of the coaster</div>
          <div className={s.kbPreviewCount}>{value.length} of {TEAM_NAME_MAX} letters</div>
        </div>
      </div>
      {KB_ROWS.map((row, i) => (
        <div key={row} className={s.kbRow}>
          {i === 2 && (
            <button type="button" className={cx(s.kbKey, s.kbWide)} aria-pressed={shift} onClick={onShift}>⇧ Aa</button>
          )}
          {row.split('').map((ch) => key(shift ? ch : ch.toLowerCase()))}
          {i === 2 && key('-')}
          {i === 2 && key('&')}
          {i === 2 && (
            <button type="button" className={cx(s.kbKey, s.kbWide)} aria-label="Delete" onClick={onBackspace}>
              <Icon name="backspace" size={32} />
            </button>
          )}
        </div>
      ))}
      <div className={s.kbRow}>
        <button
          type="button"
          className={cx(s.kbKey, s.kbSpace)}
          aria-disabled={full || undefined}
          onClick={() => { if (!full) onKey(' ') }}
        >
          space
        </button>
        <button type="button" className={cx(s.kbKey, s.kbDone)} onClick={onDone}>Done</button>
      </div>
    </div>
  )
}
