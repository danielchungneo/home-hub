import { useEffect, useState } from 'react'
import { useNav } from '../../app/nav'
import { AppShell, PageHeader } from '../../components/AppShell'
import { Button } from '../../components/Button'
import {
  dismissSession,
  dismissedSession,
  readPendingCode,
  useCreateLobby,
  useHuntLive,
  useHuntPlayers,
  useHuntSteps,
  useHunts,
  useLiveHuntSession,
  useServerClockSync,
} from '../../data/hunt'
import { Active, CodeEntry, Finish, Lobby } from './Session'
import { HuntLeaderboard, HuntStart } from './Start'
import { Moose } from './parts'
import s from './Hunt.module.css'

/** A finish nobody claimed within a few hours isn't worth reopening. */
const FINISH_TTL_MS = 6 * 60 * 60_000
const isStale = (stoppedAt: string | null) => !stoppedAt || Date.now() - Date.parse(stoppedAt) > FINISH_TTL_MS

/**
 * Games → House hunts. The kiosk is the scoreboard; puzzles run on the phones.
 * Which screen shows follows the live session row, so a reload lands back in the same place.
 */
export default function Games() {
  useServerClockSync()
  const nav = useNav()
  const sessionQ = useLiveHuntSession()
  const hunts = useHunts()
  const [dismissed, setDismissed] = useState(dismissedSession)
  const raw = sessionQ.data ?? null
  const session = raw && !(raw.status === 'finished' && (raw.id === dismissed || isStale(raw.stopped_at))) ? raw : null
  const hunt = hunts.data?.find((h) => h.id === session?.hunt_id) ?? null
  const steps = useHuntSteps(session?.hunt_id ?? null)
  const players = useHuntPlayers(session?.id ?? null)
  useHuntLive(session?.id ?? null)
  const createLobby = useCreateLobby()

  const [board, setBoard] = useState<{ huntId: string | null; mineId?: string | null } | null>(null)
  const [codeFor, setCodeFor] = useState(() => readPendingCode()?.sessionId ?? null)
  const codeOpen = Boolean(session) && codeFor === session?.id && (session?.status === 'running' || session?.status === 'paused')

  const live = Boolean(session)
  useEffect(() => {
    nav.keepAwake(live)
    return () => nav.keepAwake(false)
  }, [live]) // eslint-disable-line react-hooks/exhaustive-deps

  const done = (mineId?: string | null) => {
    if (session) dismissSession(session.id)
    setDismissed(session?.id ?? null)
    if (mineId !== undefined) setBoard({ huntId: session?.hunt_id ?? null, mineId })
  }

  const backToMore = (
    <Button variant="outline" size="lg" pill icon="arrow-left" onClick={() => nav.go('more')}>
      Back to More
    </Button>
  )

  if (sessionQ.isError && !raw) {
    return (
      <AppShell>
        <PageHeader eyebrow="Games" title="House hunts" actions={backToMore} />
        <div className={s.center} role="alert">
          <Moose className={s.mooseLg} />
          <h2 className={s.heroTitle}>Couldn’t load the hunt</h2>
          <p className={s.heroText}>The hub can’t reach the hunt server right now. Nothing is lost.</p>
          <div className={s.errorMono}>{sessionQ.error.message}</div>
          <Button size="xl" pill onClick={() => void sessionQ.refetch()}>Reload</Button>
        </div>
      </AppShell>
    )
  }

  if (session && hunt && steps.data && players.data) {
    const props = { session, hunt, steps: steps.data, players: players.data }
    if (session.status === 'lobby') return <Lobby {...props} />
    if (session.status === 'finished') {
      return <Finish key={session.id} {...props} onDone={() => done()} onLeaderboard={(mineId) => done(mineId)} />
    }
    if (codeOpen) return <CodeEntry {...props} onBack={() => setCodeFor(null)} />
    return <Active {...props} onOpenCode={() => setCodeFor(session.id)} />
  }

  if (sessionQ.isPending || (session && (!hunt || !steps.data || !players.data))) {
    if (steps.isError || players.isError || (session && hunts.isSuccess && !hunt)) {
      const err = steps.error ?? players.error
      return (
        <AppShell>
          <PageHeader eyebrow="Games" title="House hunts" actions={backToMore} />
          <div className={s.center} role="alert">
            <Moose className={s.mooseLg} />
            <h2 className={s.heroTitle}>Couldn’t load the hunt</h2>
            <p className={s.heroText}>The hub can’t reach the hunt server right now. Nothing is lost.</p>
            {err && <div className={s.errorMono}>{err.message}</div>}
            <Button size="xl" pill onClick={() => { void steps.refetch(); void players.refetch(); void hunts.refetch() }}>Reload</Button>
          </div>
        </AppShell>
      )
    }
    return (
      <AppShell>
        <PageHeader eyebrow="Games" title="House hunts" actions={backToMore} />
        <div className={s.skelGrid} role="status">
          <div className={s.skeleton} />
          <div className={s.skeleton} />
          <span className={s.srOnly}>Loading the hunt</span>
        </div>
      </AppShell>
    )
  }

  if (board) {
    return <HuntLeaderboard initialHuntId={board.huntId} mineId={board.mineId} onBack={() => setBoard(null)} />
  }

  return (
    <HuntStart
      onOpenLobby={(huntId) => createLobby.mutate(huntId)}
      opening={createLobby.isPending}
      openError={createLobby.isError ? createLobby.error.message : null}
      onLeaderboard={(huntId) => setBoard({ huntId })}
    />
  )
}
