import { useState } from 'react'
import { useNav } from '../../app/nav'
import { AppShell, PageHeader } from '../../components/AppShell'
import { Button } from '../../components/Button'
import { useHuntRecords, useHunts, useLeaderboard } from '../../data/hunt'
import { fmtClock, huntContent, type HuntRow } from '../../lib/hunt'
import { HuntSegmented, LeaderboardTable, Moose, boardRows, cx } from './parts'
import s from './Hunt.module.css'

/** Games → House hunts: pick a hunt, open its lobby, or browse the boards. */
export function HuntStart({
  onOpenLobby, opening, openError, onLeaderboard,
}: {
  onOpenLobby: (huntId: string) => void
  opening: boolean
  openError: string | null
  onLeaderboard: (huntId: string | null) => void
}) {
  const { go } = useNav()
  const hunts = useHunts()
  const records = useHuntRecords()
  const list = hunts.data ?? []
  const [picked, setPicked] = useState<string | null>(null)
  const ready = list.filter((h) => h.status === 'ready')
  const hunt = list.find((h) => h.id === picked && h.status === 'ready') ?? ready[0] ?? null

  const header = (
    <PageHeader
      eyebrow="Games"
      title="House hunts"
      actions={
        <>
          {list.length > 0 && (
            <Button variant="outline" size="lg" pill icon="trophy" onClick={() => onLeaderboard(hunt?.id ?? null)}>
              Leaderboards
            </Button>
          )}
          <Button variant="outline" size="lg" pill icon="arrow-left" onClick={() => go('more')}>
            Back to More
          </Button>
        </>
      }
    />
  )

  if (hunts.isPending) {
    return (
      <AppShell>
        {header}
        <div className={s.skelGrid} role="status">
          <div className={s.skeleton} />
          <div className={s.skeleton} />
          <span className={s.srOnly}>Loading the hunts</span>
        </div>
      </AppShell>
    )
  }

  if (hunts.isError) {
    return (
      <AppShell>
        {header}
        <div className={s.center} role="alert">
          <Moose className={s.mooseLg} />
          <h2 className={s.heroTitle}>Couldn’t load the hunts</h2>
          <p className={s.heroText}>The hub can’t reach the hunt server right now. Nothing is lost.</p>
          <div className={s.errorMono}>{hunts.error.message}</div>
          <Button size="xl" pill onClick={() => void hunts.refetch()}>Reload</Button>
        </div>
      </AppShell>
    )
  }

  if (!hunt) {
    return (
      <AppShell>
        {header}
        <div className={s.center}>
          <div className={s.emptySlot}>
            <div className={s.emptyTitle}>No hunts set up yet</div>
            Hunts are added on the house-hunt server. Moose is ready when you are.
          </div>
        </div>
      </AppShell>
    )
  }

  const record = (h: HuntRow) => {
    const r = records.data?.get(h.id)
    return r ? `${fmtClock(r.seconds * 1000)} · ${r.team}` : 'none yet'
  }

  return (
    <AppShell>
      {header}
      <div className={s.startGrid}>
        <nav className={s.picker} aria-label="Pick a hunt">
          {list.map((h) => {
            const isReady = h.status === 'ready'
            return (
              <button
                key={h.id}
                type="button"
                className={s.huntCard}
                aria-pressed={h.id === hunt.id}
                aria-disabled={!isReady || undefined}
                onClick={() => { if (isReady) setPicked(h.id) }}
              >
                <span className={s.label}>Hunt #{h.no}{isReady ? '' : ' · coming soon'}</span>
                <span className={s.huntName}>{h.title}</span>
                <span className={s.huntBlurb}>{h.blurb}</span>
                {isReady && <span className={s.huntRecord}>Record: {record(h)}</span>}
              </button>
            )
          })}
        </nav>
        <section className={cx(s.panel, s.hero)}>
          <Moose className={s.mooseHero} />
          <h1>{hunt.title}</h1>
          <p>{huntContent(hunt).heroBlurb ?? hunt.blurb}</p>
          {openError && <p className={s.formError} role="alert">{openError}</p>}
          <div className={s.heroActions}>
            <Button variant="gold" size="xl" pill disabled={opening} onClick={() => onOpenLobby(hunt.id)}>
              {opening ? 'Opening…' : 'Start the hunt'}
            </Button>
            <Button variant="outline" size="xl" pill onClick={() => onLeaderboard(hunt.id)}>See the leaderboard</Button>
          </div>
        </section>
      </div>
    </AppShell>
  )
}

/** Fastest detectives, one board per hunt. `mineId` highlights the row just saved. */
export function HuntLeaderboard({
  initialHuntId, mineId, onBack,
}: {
  initialHuntId: string | null
  mineId?: string | null
  onBack: () => void
}) {
  const hunts = useHunts()
  const list = (hunts.data ?? []).filter((h) => h.status !== 'draft')
  const [huntId, setHuntId] = useState<string | null>(initialHuntId)
  const id = huntId ?? list[0]?.id ?? null
  const hunt = list.find((h) => h.id === id) ?? hunts.data?.find((h) => h.id === id)
  const board = useLeaderboard(id)

  let body
  if (board.isPending || hunts.isPending) {
    body = (
      <div className={s.lbSkel} role="status" aria-label="Loading leaderboard">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className={s.skeleton} />)}
      </div>
    )
  } else if (board.isError) {
    body = (
      <div className={cx(s.emptySlot, s.lbEmpty)} role="alert">
        <div className={s.emptyTitle}>Couldn’t load the leaderboard</div>
        The hub can’t reach the server. Times are safe; this is just the display.
        <div>
          <Button size="xl" pill onClick={() => void board.refetch()}>Try again</Button>
        </div>
      </div>
    )
  } else {
    body = <LeaderboardTable rows={boardRows(board.data, mineId)} />
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Leaderboard"
        title="Fastest detectives"
        actions={
          <>
            {list.length > 1 && <HuntSegmented hunts={list} value={id} onChange={setHuntId} />}
            <Button variant="outline" size="lg" pill icon="arrow-left" onClick={onBack}>Back</Button>
          </>
        }
      />
      <section className={cx(s.panel, s.lbPanel)}>
        <div className={s.lbHead}>
          <h2>{hunt ? `#${hunt.no} ${hunt.title}` : 'Leaderboard'}</h2>
          <span className={s.label}>Top 10 · each hunt has its own board</span>
        </div>
        {body}
      </section>
    </AppShell>
  )
}
