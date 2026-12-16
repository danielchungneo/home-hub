import { QueryClientProvider } from '@tanstack/react-query'
import { NavContext, type Nav } from '../../app/nav'
import { queryClient } from '../../data/queryClient'
import type { HuntEvent, HuntPlayer, HuntRow, HuntSession, HuntStep, LeaderboardEntry } from '../../lib/hunt'
import { Active, CodeEntry, Finish, Lobby, type FinishStage } from '../games/Session'
import { HuntLeaderboard, HuntStart } from '../games/Start'

const NAV: Nav = {
  screen: 'games',
  go: () => {},
  cook: () => {},
  requirePin: (req) => req.onSuccess(),
  settingsUnlockedUntil: 0,
  markSettingsUnlocked: () => {},
  sleep: () => {},
  keepAwake: () => {},
}

const HUNT: HuntRow = {
  id: 'h1', household_id: 'x', slug: 'bone-heist', no: 1, title: 'Moose’s Lost Bone', status: 'ready',
  blurb: 'Moose lost his prized bone. Help him retrace his steps — about 35 minutes.',
  content: {
    heroBlurb: 'Moose lost his prized bone somewhere around the house. He’s a good boy but a terrible rememberer, so you’ll have to retrace his steps until you find it.',
    minutes: 35, coasters: true, coasterCaption: 'Lost Bone',
  },
  created_at: '2026-12-01T00:00:00Z',
}
const HUNT2: HuntRow = { ...HUNT, id: 'h2', slug: 'holiday', no: 2, title: 'The Holiday Hunt', status: 'draft', blurb: 'Coming soon.' }

const step = (n: number, type: string, short: string, kind: string, title: string, beat: string, extra: Partial<HuntStep> = {}): HuntStep => ({
  hunt_id: 'h1', n, type, short, kind, title, beat, clue: '', clue_b: null,
  hints: ['Think about where dinner waits.', 'It’s on the kitchen floor.', 'Moose’s food bowl.'],
  diff_hints: [], play_hints: [], hints_b: [], config: {}, ...extra,
})
const STEPS: HuntStep[] = [
  step(1, 'riddle', 'Food bowl', 'Riddle → tag', 'Where dinner waits', 'Okay, yes — I always check my bowl when something goes missing. Next stop is… somewhere less dignified. Retracing is hungry work.'),
  step(2, 'riddle', 'Trash can', 'Riddle → tag', 'Where I scavenged', 'You found where I sniffed next. Dig carefully — I may have… recycled… a photo of where I played.', {
    hints: ['Still in the kitchen — not the bowl this time.', 'Think about where leftovers go.', 'Look in the kitchen trash can and tap the tag inside.'],
  }),
  step(3, 'slide', 'Trash dig', 'Sliding block puzzle', 'Dig through the trash', 'Gross. Effective. That torn photo is from where I was playing. Put it back together.', {
    hints: ['Clear a path down the center to the trashcan.', 'Move the outlined scrap next.', 'Follow the outline and arrow.'],
  }),
  step(4, 'jigsaw', 'Photo', 'Jigsaw → room hunt', 'Put the torn photo back together', 'Fine, you rebuilt the scene. Now look closer — and look at the real room. That’s where I bounced next.', {
    hints: ['Start with the corners.', 'Edges next.', 'Match the colors.'],
  }),
  step(5, 'piano', 'Piano', 'Piano lock + mic', 'Spell it on the piano', 'Bravo. That word is my favorite thing to hear before fetch.', {
    diff_hints: ['Suit icons are left to right.', 'One digit per suit from the cards.', '♠9 ♦2 ♣5 ♥4'],
    config: { piano: { word: 'BADGE', kind: 'Piano + mic', suits: ['spades', 'diamonds', 'clubs', 'hearts'] } },
  }),
  step(6, 'collar', 'Moose', 'Moving tag', 'Ask Moose', 'You found me. Fine. I buried my bone outside, and now I only speak in riddles.'),
  step(7, 'treasure', 'Selfie', 'Selfie → dig map → code', 'Facial recognition', ''),
]
const PLAYERS: HuntPlayer[] = [
  { id: 'p1', name: 'Nora', color: 'honey', joined_at: '' },
  { id: 'p2', name: 'Sam', color: 'clay', joined_at: '' },
  { id: 'p3', name: 'Dad', color: 'moss', joined_at: '' },
]
const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()
const session = (over: Partial<HuntSession>): HuntSession => ({
  id: 's1', household_id: 'x', hunt_id: 'h1', join_token: 'preview-token-abc123', status: 'running',
  started_at: minsAgo(14.5), stopped_at: null, paused_at: null, paused_total: '00:00:00',
  step: 4, phase: 'jig', hint_level: 0, hints_used: 2, created_at: minsAgo(16), updated_at: minsAgo(1), ...over,
})
const EVENTS: HuntEvent[] = [
  { id: 3, session_id: 's1', step_n: 3, kind: 'puzzle_solved', text: 'Puzzle box dug from the trash', player_id: 'p3', at: minsAgo(1) },
  { id: 2, session_id: 's1', step_n: 2, kind: 'checkin', text: 'Trash can found', player_id: 'p2', at: minsAgo(5.5) },
  { id: 1, session_id: 's1', step_n: 1, kind: 'checkin', text: 'Food bowl found', player_id: 'p1', at: minsAgo(10) },
]
const BOARD: LeaderboardEntry[] = [
  ['Bone Squad', 1712], ['The Sniffers', 1840], ['Team Biscuit', 1995], ['Paw Patrol Jr', 2104], ['Moose Hunters', 2231],
  ['Grandma & Co', 2390], ['Night Owls', 2502], ['The Diggers', 2650], ['Sock Thieves', 2788], ['Cul-de-sac Crew', 2901],
  ['Late Arrivals', 3120],
].map(([team_name, seconds], i) => ({
  id: `e${i}`, hunt_id: 'h1', session_id: `old${i}`, team_name: team_name as string, seconds: seconds as number,
  finished_at: new Date(Date.UTC(2026, 10, 2 + i)).toISOString(),
}))

/** House hunt screens with sample data: /dev/hunt?state=start|lb|lobby|lobby-empty|active|hint|paused|beat|locked|end|code|success|claim|typing|rank|made */
export default function HuntPreview() {
  const q = new URLSearchParams(window.location.search)
  const state = q.get('state') ?? 'active'
  const n = Number(q.get('step') ?? 4)
  queryClient.setQueryData(['hunts'], [HUNT, HUNT2])
  queryClient.setQueryData(['huntRecords'], new Map([['h1', { team: 'Bone Squad', seconds: 1712 }]]))
  queryClient.setQueryData(['leaderboard', 'h1'], state === 'lb-empty' ? [] : BOARD)
  const base = { hunt: HUNT, steps: STEPS, players: PLAYERS }
  const finished = session({ status: 'finished', step: 7, phase: 'dug', stopped_at: minsAgo(0.2), started_at: minsAgo(31.2) })
  const finishStage: Record<string, { stage: FinishStage; team: string; editing?: boolean }> = {
    success: { stage: 'success', team: '' },
    claim: { stage: 'claim', team: '' },
    typing: { stage: 'claim', team: 'The Moose Hunte', editing: true },
    rank: { stage: 'rank', team: 'The Moose Hunters' },
    made: { stage: 'made', team: 'The Moose Hunters' },
  }

  let screen
  if (state === 'start') screen = <HuntStart onOpenLobby={() => {}} opening={false} openError={null} onLeaderboard={() => {}} />
  else if (state === 'lb' || state === 'lb-empty') screen = <HuntLeaderboard initialHuntId="h1" onBack={() => {}} />
  else if (state === 'lobby' || state === 'lobby-empty') {
    screen = <Lobby {...base} players={state === 'lobby' ? PLAYERS : []} session={session({ status: 'lobby', started_at: null, step: 1 })} />
  } else if (state === 'code') {
    screen = <CodeEntry {...base} session={session({ step: 7, phase: 'dug' })} onBack={() => {}} />
  } else if (finishStage[state]) {
    screen = (
      <Finish
        {...base}
        session={finished}
        onDone={() => {}}
        onLeaderboard={() => {}}
        preview={{ ...finishStage[state], saved: { entryId: 'mine', teamName: 'The Moose Hunters', seconds: 1872, rank: 3, total: 12 } }}
      />
    )
  } else {
    const s = session({
      step: n,
      phase: n === 4 ? 'jig' : n === 7 ? 'a' : null,
      hint_level: state === 'hint' ? 1 : state === 'show' ? 3 : 0,
      status: state === 'paused' ? 'paused' : 'running',
      paused_at: state === 'paused' ? minsAgo(0.5) : null,
    })
    screen = (
      <Active
        {...base}
        session={s}
        events={EVENTS}
        onOpenCode={() => {}}
        preview={state === 'beat' || state === 'locked' || state === 'end' ? state : undefined}
      />
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NavContext.Provider value={NAV}>
        <div style={{ width: 1920, height: 1080, display: 'flex', background: 'var(--color-bg)' }}>{screen}</div>
      </NavContext.Provider>
    </QueryClientProvider>
  )
}
