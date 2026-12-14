import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { Icon } from '../../components/Icon'
import { QrCode } from '../../components/QrCode'
import {
  isNetworkError,
  markOffline,
  readPendingCode,
  serverNowMs,
  submitCode,
  useBeginHunt,
  useEndHunt,
  useLeaderboard,
  useNextHint,
  usePauseHunt,
  useResumeHunt,
  useSaveResult,
  useServerClock,
  writePendingCode,
  type PendingCode,
  type SaveResult,
} from '../../data/hunt'
import {
  CASE_LOG_KINDS,
  CODE_LENGTH,
  TEAM_NAME_MAX,
  cleanTeamName,
  elapsedMs,
  fmtClock,
  hintButtonLabel,
  hintCardLabel,
  huntContent,
  kioskHintText,
  ladderFor,
  rankOf,
  rightNowBlurb,
  stepKind,
  typeIntoName,
  type HuntEvent,
  type HuntPlayer,
  type HuntRow,
  type HuntSession,
  type HuntStep,
} from '../../lib/hunt'
import {
  Coaster,
  HuntDialog,
  HuntTimer,
  HuntTop,
  LeaderboardTable,
  Moose,
  TeamKeyboard,
  boardRows,
  cx,
  huntJoinUrl,
  initial,
} from './parts'
import s from './Hunt.module.css'

const BEAT_MS = 8000
const CHECKING_DELAY_MS = 300
const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err))

export interface SessionProps {
  session: HuntSession
  hunt: HuntRow
  steps: HuntStep[]
  players: HuntPlayer[]
}

// ---------- Lobby ----------

export function Lobby({ session, hunt, players }: SessionProps) {
  const begin = useBeginHunt()
  const end = useEndHunt()
  const url = huntJoinUrl(session.join_token)
  return (
    <div className={s.page}>
      <HuntTop no={hunt.no} title={hunt.title} players={players} live={false} />
      <div className={s.lobby}>
        <section className={cx(s.panel, s.qrPanel)}>
          <div className={s.label}>Step 1</div>
          <h2>Scan to join</h2>
          <div className={s.qrFrame}>
            <QrCode value={url} size={372} alt="QR code to join the hunt on a phone" />
          </div>
          <p className={s.qrNote}>Point your phone camera here. No app needed.</p>
        </section>
        <section className={cx(s.panel, s.players)}>
          <div className={s.label}>Detectives</div>
          <h2>
            {players.length
              ? `${players.length} detective${players.length > 1 ? 's' : ''} ready`
              : 'Waiting for detectives…'}
          </h2>
          {players.length ? (
            <div className={s.playerList} aria-live="polite">
              {players.map((p) => (
                <span key={p.id} className={s.playerChip} data-color={p.color}>
                  <span className={s.avatar}>{initial(p.name)}</span>
                  {p.name}
                </span>
              ))}
            </div>
          ) : (
            <div className={s.emptySlot} aria-live="polite">
              Nobody’s joined yet. Scan the code with a phone to join.
              <br />
              Each phone that joins shows up here.
            </div>
          )}
          {begin.isError && <p className={s.formError} role="alert">{errorText(begin.error)}</p>}
          <div className={s.lobbyActions}>
            <Button
              variant="gold"
              size="xl"
              pill
              disabled={!players.length || begin.isPending}
              onClick={() => begin.mutate(session.id)}
            >
              {begin.isPending ? 'Starting…' : 'Begin the hunt'}
            </Button>
            <Button variant="ghost" size="lg" pill disabled={end.isPending} onClick={() => end.mutate(session.id)}>
              Cancel
            </Button>
            {!players.length && <span className={s.lobbyHint}>At least one phone needs to join first.</span>}
          </div>
        </section>
      </div>
    </div>
  )
}

// ---------- Active scoreboard ----------

function eventClock(session: HuntSession, at: string) {
  return session.started_at ? fmtClock(Date.parse(at) - Date.parse(session.started_at)) : ''
}

export function Active({
  session, hunt, steps, players, events, onOpenCode, preview,
}: SessionProps & {
  events: HuntEvent[]
  onOpenCode: () => void
  /** Dev playground only: open with a dialog showing. */
  preview?: 'beat' | 'locked' | 'end'
}) {
  const pause = usePauseHunt()
  const resume = useResumeHunt()
  const end = useEndHunt()
  const hint = useNextHint()
  const [confirmEnd, setConfirmEnd] = useState(preview === 'end')
  const [codeEarly, setCodeEarly] = useState(preview === 'locked')
  const [beat, setBeat] = useState<HuntStep | null>(
    preview === 'beat' ? steps.find((x) => x.n === session.step - 1) ?? null : null,
  )

  const step = steps.find((x) => x.n === session.step) ?? steps[steps.length - 1]
  const paused = session.status === 'paused'
  const unlocked = session.step >= steps.length

  // A step finishing anywhere shows Moose's confession here for 8 seconds.
  const seenStep = useRef(session.step)
  useEffect(() => {
    if (session.step > seenStep.current) {
      const done = steps.find((x) => x.n === seenStep.current)
      if (done?.beat) setBeat(done)
    }
    seenStep.current = session.step
  }, [session.step, steps])
  useEffect(() => {
    if (!beat) return
    const t = window.setTimeout(() => setBeat(null), BEAT_MS)
    return () => window.clearTimeout(t)
  }, [beat])

  if (!step) return null
  const ladder = ladderFor(step, session.phase)
  const level = Math.min(session.hint_level, ladder.max)
  const log = events.filter((e) => CASE_LOG_KINDS.has(e.kind)).slice(0, 3)
  const colorOf = (id: string | null) => players.find((p) => p.id === id)?.color ?? 'honey'

  return (
    <div className={s.page}>
      <HuntTop no={hunt.no} title={hunt.title} players={players} live />
      <div className={s.grid}>
        <section className={cx(s.panel, s.timerPanel)} aria-label="Timer and progress">
          <div className={s.label}>{paused ? 'Paused' : 'Time'}</div>
          <HuntTimer session={session} className={cx(s.timer, paused && s.timerPaused)} />
          <div className={s.stepLine}>Step {step.n} of {steps.length} · {stepKind(step, session.phase)}</div>
          <div className={cx(s.label, s.trailLabel)}>Moose’s trail</div>
          <ol className={s.trail} aria-label={`Progress: ${session.step - 1} of ${steps.length} steps done`}>
            {steps.map((x) => {
              const done = x.n < session.step
              const now = x.n === session.step
              return (
                <li key={x.n} className={cx(s.trailStep, done && s.trailDone, now && s.trailNow)}>
                  <span className={s.trailIcon}><Icon name={done ? 'tick' : 'paw'} size={38} /></span>
                  <span className={s.trailName}>{x.n} · {x.short}</span>
                  <span className={s.trailState}>{done ? 'Done' : now ? 'Now' : 'Locked'}</span>
                </li>
              )
            })}
          </ol>
        </section>
        <div className={s.side}>
          <section className={cx(s.panel, s.now)}>
            <div className={s.label}>Right now</div>
            <h2>{step.title}</h2>
            <p>{rightNowBlurb(step, session.phase)}</p>
            {level > 0 ? (
              <div className={s.hintNote} role="status" key={`${step.n}-${session.phase}-${level}`}>
                <b>{hintCardLabel(level, ladder.max)}</b>
                {kioskHintText(step, session.phase, level)}
              </div>
            ) : (
              <div className={s.phoneHint}>
                <Icon name="phone" size={40} />
                The clue is on your phones
              </div>
            )}
            <div className={s.hintRow}>
              {level < ladder.max && (
                <Button
                  variant="outline"
                  size="lg"
                  pill
                  disabled={hint.isPending || paused}
                  onClick={() => hint.mutate({ sessionId: session.id, step: step.n, phase: session.phase })}
                >
                  {hintButtonLabel(level, ladder.max)}
                </Button>
              )}
              <Button
                variant={unlocked ? 'gold' : 'outline'}
                size="lg"
                pill
                icon={unlocked ? 'key' : 'lock'}
                className={unlocked ? undefined : s.locked}
                onClick={() => (unlocked ? onOpenCode() : setCodeEarly(true))}
              >
                Enter Moose’s code
              </Button>
            </div>
          </section>
          <section className={cx(s.panel, s.feed)} aria-label="Recent activity">
            <div className={s.label}>Case log</div>
            <ul aria-live="polite">
              {log.length ? log.map((e) => (
                <li key={e.id}>
                  <span className={s.feedDot} data-color={colorOf(e.player_id)}><Icon name="tick" size={20} /></span>
                  {e.text}
                  <time>{eventClock(session, e.at)}</time>
                </li>
              )) : <li className={s.feedEmpty}>Nothing yet. Moose is feeling confident.</li>}
            </ul>
          </section>
        </div>
      </div>
      <div className={s.foot}>
        <Button
          variant="outline"
          pill
          disabled={pause.isPending || resume.isPending}
          onClick={() => (paused ? resume.mutate(session.id) : pause.mutate(session.id))}
        >
          {paused ? 'Resume' : 'Pause'}
        </Button>
        <Button variant="ghost" pill onClick={() => setConfirmEnd(true)}>End hunt</Button>
        <span className={s.spacer} />
        <span className={s.footNote}>Timer runs from the server clock, so it survives a reload.</span>
      </div>

      {beat && (
        <HuntDialog labelledBy="hunt-beat" onClose={() => setBeat(null)} closeOnScrim>
          <div className={s.beatDone}>
            <span className={s.stepDone}><Icon name="tick" size={110} /></span>
            <div>Step {beat.n} of {steps.length} done</div>
          </div>
          <div>
            <div className={cx(s.label, s.beatEyebrow)}>Moose’s confession</div>
            <h2 id="hunt-beat">“{beat.beat}”</h2>
            <div className={s.dialogActions}>
              <Button size="xl" pill onClick={() => setBeat(null)}>Keep going</Button>
              <span className={s.autoClose}>Closes by itself in 8 seconds</span>
            </div>
          </div>
        </HuntDialog>
      )}
      {codeEarly && (
        <HuntDialog labelledBy="hunt-locked" onClose={() => setCodeEarly(false)} className={s.dialogLocked}>
          <Moose className={s.mooseLg} />
          <div>
            <div className={s.label}>Keypad locked</div>
            <h2 id="hunt-locked">Nice try. The keypad opens at step {steps.length}.</h2>
            <p>
              Moose’s code is written on his buried treasure. Follow the trail to step {steps.length} first.
              You’re on step {session.step}.
            </p>
            <Button size="xl" pill onClick={() => setCodeEarly(false)}>Back to the hunt</Button>
          </div>
        </HuntDialog>
      )}
      {confirmEnd && (
        <HuntDialog labelledBy="hunt-end" onClose={() => setConfirmEnd(false)} className={s.dialogNarrow}>
          <div>
            <h2 id="hunt-end">End the hunt?</h2>
            <p>Everyone’s phones will show “Hunt ended.” This run won’t go on the leaderboard.</p>
            {end.isError && <p className={s.formError} role="alert">{errorText(end.error)}</p>}
            <div className={s.dialogActions}>
              <Button variant="alert" size="xl" pill disabled={end.isPending} onClick={() => end.mutate(session.id)}>
                End hunt
              </Button>
              <Button variant="outline" size="xl" pill onClick={() => setConfirmEnd(false)}>Keep playing</Button>
            </div>
          </div>
        </HuntDialog>
      )}
    </div>
  )
}

// ---------- Code keypad ----------

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'del'] as const

export function CodeEntry({ session, hunt, players, onBack }: Omit<SessionProps, 'steps'> & { onBack: () => void }) {
  const queryClient = useQueryClient()
  const { online } = useServerClock()
  const [pending, setPending] = useState<PendingCode | null>(() => {
    const p = readPendingCode()
    return p?.sessionId === session.id ? p : null
  })
  const [code, setCode] = useState(pending?.code ?? '')
  const [wrong, setWrong] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  const [checking, setChecking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const finish = useCallback(() => queryClient.invalidateQueries({ queryKey: ['huntSession'] }), [queryClient])

  const check = useCallback(async (value: string, enteredAt?: string) => {
    setBusy(true)
    setMessage(null)
    const slow = window.setTimeout(() => setChecking(true), CHECKING_DELAY_MS)
    try {
      const res = await submitCode(session.id, value, enteredAt)
      writePendingCode(null)
      setPending(null)
      if (res.ok || res.reason === 'finished') {
        await finish()
      } else if (res.reason === 'wrong') {
        setWrong(true)
        setShakeKey((k) => k + 1)
      } else if (res.reason === 'locked') {
        setMessage(`The keypad opens at step 7. You’re on step ${res.step ?? session.step}.`)
      } else {
        setMessage('The hunt isn’t running right now. Resume it first.')
      }
    } catch (err) {
      if (isNetworkError(err)) {
        markOffline()
        const p = { sessionId: session.id, code: value, enteredAt: enteredAt ?? new Date(serverNowMs()).toISOString() }
        writePendingCode(p)
        setPending(p)
      } else {
        setMessage(errorText(err))
      }
    } finally {
      window.clearTimeout(slow)
      setChecking(false)
      setBusy(false)
    }
  }, [finish, session.id, session.step])

  // Back online: check the code that was entered while offline, with its original stop time.
  useEffect(() => {
    if (!pending || !online || busy) return
    const t = window.setTimeout(() => void check(pending.code, pending.enteredAt), 0)
    return () => window.clearTimeout(t)
  }, [pending, online, busy, check])

  const locked = Boolean(pending) || busy
  const press = useCallback((k: (typeof KEYS)[number]) => {
    if (locked) return
    setMessage(null)
    if (k === 'clear') { setCode(''); setWrong(false); return }
    if (k === 'del') { setCode((c) => (wrong ? '' : c.slice(0, -1))); setWrong(false); return }
    if (wrong) { setCode(k); setWrong(false); return }
    setCode((c) => (c.length >= CODE_LENGTH ? c : c + k))
  }, [locked, wrong])
  const enter = useCallback(() => {
    if (locked || code.length < CODE_LENGTH || wrong) return
    void check(code)
  }, [check, code, locked, wrong])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key as (typeof KEYS)[number])
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Enter') enter()
      else if (e.key === 'Escape' && !pending) onBack()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, enter, onBack, pending])

  const stoppedAtMs = pending ? Date.parse(pending.enteredAt) : null
  let msg
  if (pending) {
    msg = (
      <span className={cx(s.pill, s.pillAlert, s.codePending)}>
        <Icon name="wifi-off" size={26} />
        The hub is offline. Your time stopped when you pressed Enter. We’ll check the code the moment it reconnects.
      </span>
    )
  } else if (checking) msg = 'Checking…'
  else if (wrong) msg = <span className={s.codeErr}>That’s not Moose’s code. Check the bone and try again.</span>
  else if (message) msg = <span className={s.codeErr}>{message}</span>
  else msg = code.length === CODE_LENGTH ? 'Press Enter to check it.' : `Tap the digits. ${CODE_LENGTH - code.length} to go.`

  return (
    <div className={s.page}>
      <HuntTop
        no={hunt.no}
        title={hunt.title}
        players={players}
        live
        extra={
          <span className={cx(s.pill, s.pillWarn)}>
            {pending ? 'Timer stopped · ' : 'Timer running · '}
            <HuntTimer session={session} stoppedAtMs={stoppedAtMs} />
          </span>
        }
      />
      <div className={s.codeGrid}>
        <section className={cx(s.panel, s.codeSide)}>
          <Moose className={s.mooseLg} />
          <div className={s.label}>Step 7 · the last one</div>
          <h1>Enter the code from the bone</h1>
          <p>Five digits, written on Moose’s buried treasure. The right code stops the clock.</p>
          <Button variant="ghost" size="lg" pill icon="arrow-left" className={s.codeBack} disabled={Boolean(pending)} onClick={onBack}>
            Back to the hunt
          </Button>
        </section>
        <section className={cx(s.panel, s.keypadWrap)}>
          <div
            key={shakeKey}
            className={cx(s.codeBoxes, shakeKey > 0 && s.shake)}
            role="group"
            aria-label={`Code entered: ${code.split('').join(' ') || 'nothing yet'}`}
          >
            {Array.from({ length: CODE_LENGTH }, (_, i) => (
              <span
                key={i}
                className={cx(
                  s.codeBox,
                  i < code.length && s.codeBoxOn,
                  i === code.length && !pending && s.codeBoxCur,
                  wrong && s.codeBoxErr,
                )}
              >
                {code[i] ?? ''}
              </span>
            ))}
          </div>
          <div className={s.codeMsg} role={wrong || pending || message ? 'alert' : 'status'}>{msg}</div>
          <div className={s.keypad}>
            {KEYS.map((k) => k === 'clear' ? (
              <button key={k} type="button" className={cx(s.key, s.keySub)} aria-disabled={locked || undefined} onClick={() => press(k)}>Clear</button>
            ) : k === 'del' ? (
              <button key={k} type="button" className={cx(s.key, s.keySub)} aria-label="Delete" aria-disabled={locked || undefined} onClick={() => press(k)}>
                <Icon name="backspace" size={40} />
              </button>
            ) : (
              <button
                key={k}
                type="button"
                className={s.key}
                aria-disabled={locked || (code.length >= CODE_LENGTH && !wrong) || undefined}
                onClick={() => press(k)}
              >
                {k}
              </button>
            ))}
          </div>
          <Button variant="gold" size="xl" pill className={s.enter} disabled={code.length < CODE_LENGTH || locked || wrong} onClick={enter}>
            {checking ? 'Checking…' : 'Enter'}
          </Button>
        </section>
      </div>
    </div>
  )
}

// ---------- Finish: success → team name → rank → made ----------

function finalSeconds(session: HuntSession) {
  return Math.floor(elapsedMs(session, serverNowMs()) / 1000)
}

export type FinishStage = 'success' | 'claim' | 'rank' | 'made'

export function Finish({
  session, hunt, players, onDone, onLeaderboard, preview,
}: Omit<SessionProps, 'steps'> & {
  onDone: () => void
  onLeaderboard: (mineId: string | null) => void
  /** Dev playground only: open on a given stage with a name typed. */
  preview?: { stage: FinishStage; team: string; editing?: boolean; saved?: SaveResult }
}) {
  const content = huntContent(hunt)
  const coastersOn = content.coasters !== false
  const caption = content.coasterCaption ?? hunt.title
  const [stage, setStage] = useState<FinishStage>(preview?.stage ?? 'success')
  const [team, setTeam] = useState(preview?.team ?? '')
  const [editing, setEditing] = useState(preview?.editing ?? false)
  const [shift, setShift] = useState(true)
  const [coasters, setCoasters] = useState(() => Math.min(8, Math.max(1, players.length)))
  const [nameError, setNameError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SaveResult | null>(preview?.saved ?? null)
  const save = useSaveResult()
  const board = useLeaderboard(hunt.id)

  const seconds = useMemo(() => finalSeconds(session), [session])
  const time = fmtClock(seconds * 1000)
  const coaster = (size: number) => <Coaster name={team} size={size} caption={caption} time={time} />
  const top = <HuntTop no={hunt.no} title={hunt.title} players={players} live={false} />

  if (stage === 'success') {
    return (
      <div className={s.page}>
        {top}
        <div className={s.success}>
          <div className={s.burst} aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--a': `${(i * 360) / 14}deg` } as React.CSSProperties} />)}
          </div>
          <Moose className={s.mooseXl} />
          <div className={s.label}>Code accepted · clock stopped</div>
          <h1>Case closed!</h1>
          <HuntTimer session={session} className={s.timer} />
          <p>
            {session.hints_used} hint{session.hints_used === 1 ? '' : 's'} · hints are free · Moose has been read his rights.
          </p>
          <Button variant="gold" size="xl" pill onClick={() => setStage('claim')}>Put your team on the board</Button>
        </div>
      </div>
    )
  }

  if (stage === 'claim') {
    const done = () => {
      setEditing(false)
      setTeam((t) => cleanTeamName(t))
    }
    const review = () => {
      const clean = cleanTeamName(team)
      setTeam(clean)
      if (!clean) {
        setNameError('Add a team name first. It goes on the board and the coasters.')
        return
      }
      setNameError(null)
      setStage('rank')
    }
    return (
      <div className={s.page}>
        <HuntTop
          no={hunt.no}
          title={hunt.title}
          players={players}
          live={false}
          extra={<span className={cx(s.pill, s.pillLive)}>Final time {time}</span>}
        />
        <div className={cx(s.claim, editing && s.claimEditing)}>
          <section className={cx(s.panel, s.claimPanel)}>
            <div className={s.label}>{coastersOn ? 'Leaderboard + coasters' : 'Leaderboard'}</div>
            <h1>Name your detective team.</h1>
            <p>
              {coastersOn
                ? `You type it once. It goes on the leaderboard and gets engraved on the back of your wood coasters. Up to ${TEAM_NAME_MAX} letters.`
                : `It goes on the leaderboard. Up to ${TEAM_NAME_MAX} letters.`}
            </p>
            <div className={cx(s.nameRow, editing && s.nameRowOn)}>
              <button
                type="button"
                className={s.nameField}
                aria-label={`Team name, ${team || 'empty'}. Edit`}
                onClick={() => { setEditing(true); setNameError(null) }}
              >
                {team || <span className={s.namePh}>Team name, like Bone Squad</span>}
                {editing && <span className={s.caret} />}
              </button>
              <span className={cx(s.nameCount, team.length >= TEAM_NAME_MAX && s.nameCountMax)}>
                {team.length}/{TEAM_NAME_MAX}
              </span>
            </div>
            {nameError && <div className={cx(s.formError, s.nameErr)} role="alert">{nameError}</div>}
            {editing && team.length >= TEAM_NAME_MAX && (
              <div className={s.nameLimit} role="status">
                <Icon name="close" size={28} />
                That’s the {TEAM_NAME_MAX}-character limit, so the name fits on the leaderboard.
              </div>
            )}
            {!editing && (
              <>
                {coastersOn && (
                  <div className={s.coasters}>
                    <div>
                      <div className={s.coastersTitle}>Coasters to engrave</div>
                      <div className={s.coastersSub}>One per detective. Same team name on each.</div>
                    </div>
                    <div className={s.stepper}>
                      <button
                        type="button"
                        className={s.stepBtn}
                        aria-label="One fewer coaster"
                        disabled={coasters <= 1}
                        onClick={() => setCoasters((c) => Math.max(1, c - 1))}
                      >
                        <Icon name="minus" size={28} />
                      </button>
                      <span aria-live="polite">{coasters}</span>
                      <button
                        type="button"
                        className={s.stepBtn}
                        aria-label="One more coaster"
                        disabled={coasters >= 8}
                        onClick={() => setCoasters((c) => Math.min(8, c + 1))}
                      >
                        <Icon name="plus" size={28} />
                      </button>
                    </div>
                  </div>
                )}
                <div className={s.claimActions}>
                  <Button variant="gold" size="xl" pill onClick={review}>See our rank</Button>
                  <Button variant="ghost" size="lg" pill onClick={onDone}>Don’t save our time</Button>
                </div>
              </>
            )}
          </section>
          {editing ? (
            <TeamKeyboardPanel
              team={team}
              shift={shift}
              setShift={setShift}
              setTeam={setTeam}
              onDone={done}
              coaster={coaster(200)}
            />
          ) : (
            <aside className={cx(s.panel, s.aside)}>
              {coastersOn ? coaster(300) : <Moose className={s.mooseHero} />}
              <p className={s.asideNote}>Tap the name to type it.</p>
            </aside>
          )}
        </div>
      </div>
    )
  }

  if (stage === 'rank') {
    const entries = (board.data ?? []).filter((e) => e.session_id !== session.id)
    const finishedAt = session.stopped_at ?? new Date().toISOString()
    const rank = rankOf(entries, { seconds, finished_at: finishedAt })
    const mine = { id: 'mine', team_name: team, seconds, finished_at: finishedAt, rank, mine: true }
    const rows = [...boardRows(entries).map((r) => ({ ...r, rank: r.rank >= rank ? r.rank + 1 : r.rank }))]
    rows.splice(rank - 1, 0, mine)
    const engrave = () =>
      save.mutate(
        { sessionId: session.id, teamName: team, coasters: coastersOn ? coasters : null },
        { onSuccess: (res) => { setSaved(res); setStage('made') } },
      )
    return (
      <div className={s.page}>
        {top}
        <div className={s.rankGrid}>
          <section className={cx(s.panel, s.rankPanel)}>
            <div className={s.label}>#{hunt.no} {hunt.title} · leaderboard</div>
            <h1>{rank === 1 ? 'New record! You’re #1.' : `You’re #${rank} of ${rows.length}.`}</h1>
            {board.isPending ? (
              <div className={s.lbSkel} role="status" aria-label="Loading leaderboard">
                {Array.from({ length: 6 }, (_, i) => <div key={i} className={s.skeleton} />)}
              </div>
            ) : (
              <LeaderboardTable rows={rows} compact />
            )}
          </section>
          <aside className={cx(s.panel, s.aside, s.asideTop)}>
            <div className={s.label}>{coastersOn ? 'Check the engraving' : 'Check the name'}</div>
            {coastersOn ? coaster(280) : <Moose className={s.mooseHero} />}
            <p className={s.asideNote}>
              {coastersOn ? (
                <>
                  {coasters} coaster{coasters > 1 ? 's' : ''} · once the laser starts, there’s no undo.
                  <br />
                  Moose has been told the same about the couch.
                </>
              ) : `${team} goes on the board.`}
            </p>
            {save.isError && (
              <p className={s.formError} role="alert">
                {isNetworkError(save.error) ? 'The hub is offline. Try again when it reconnects.' : errorText(save.error)}
              </p>
            )}
            <div className={s.asideActions}>
              <Button variant="gold" size="xl" pill disabled={save.isPending} onClick={engrave}>
                {save.isPending ? 'Saving…' : coastersOn ? 'Save and engrave' : 'Save our time'}
              </Button>
              <Button variant="outline" size="lg" pill icon="pencil" onClick={() => setStage('claim')}>Edit name</Button>
            </div>
          </aside>
        </div>
      </div>
    )
  }

  const n = coastersOn ? coasters : 0
  return (
    <div className={s.page}>
      {top}
      <div className={cx(s.center, s.hero)}>
        <Moose className={s.mooseLg} />
        <h1>{n ? `Your coaster${n > 1 ? 's are' : ' is'} being made.` : 'You’re on the board.'}</h1>
        <p>
          {saved?.teamName ?? team} is #{saved?.rank ?? '?'} on the board.
          {n ? ` The laser is warming up for ${n} coaster${n > 1 ? 's' : ''}.` : ''} Moose is serving his sentence: one (1) real bone, eaten slowly.
        </p>
        {n > 0 && (
          <div className={s.coasterRow}>
            {Array.from({ length: Math.min(n, 5) }, (_, i) => (
              <Coaster key={i} name={saved?.teamName ?? team} size={140} caption={caption} time={time} />
            ))}
          </div>
        )}
        <div className={s.heroActions}>
          <Button size="xl" pill onClick={onDone}>Done</Button>
          <Button variant="outline" size="xl" pill onClick={() => onLeaderboard(saved?.entryId ?? null)}>See the leaderboard</Button>
        </div>
      </div>
    </div>
  )
}

function TeamKeyboardPanel({
  team, shift, setShift, setTeam, onDone, coaster,
}: {
  team: string
  shift: boolean
  setShift: (v: boolean) => void
  setTeam: (fn: (t: string) => string) => void
  onDone: () => void
  coaster: React.ReactNode
}) {
  // Physical keyboards work too (handy for testing on a laptop).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') onDone()
      else if (e.key === 'Backspace') setTeam((t) => t.slice(0, -1))
      else if (/^[A-Za-z0-9 &'-]$/.test(e.key)) setTeam((t) => typeIntoName(t, e.key))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone, setTeam])
  return (
    <TeamKeyboard
      value={team}
      shift={shift}
      onShift={() => setShift(!shift)}
      onKey={(ch) => {
        setTeam((t) => typeIntoName(t, ch))
        if (shift && ch !== ' ') setShift(false)
        if (ch === ' ') setShift(true)
      }}
      onBackspace={() => setTeam((t) => t.slice(0, -1))}
      onDone={onDone}
      coaster={coaster}
    />
  )
}
