import { useQueryClient } from '@tanstack/react-query'
import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { ErrorBoundary, ErrorScreen } from '../components/ErrorScreen'
import { ScreenLoading } from '../components/ScreenLoading'
import { useHouseholdSettings, useMarkGalleryArtSeen, useNewGalleryArt } from '../data/hooks'
import { useLive } from '../data/live'
import { useIdle } from '../hooks/useIdle'
import type { ScreenId } from '@hub/shared'
import { NavContext, type Nav, type PinRequest } from './nav'

// One chunk per screen: the Pi only parses what's on screen at first, then preloads the rest in the background.
const screenLoaders = {
  calendar: () => import('../screens/calendar/Calendar'),
  tasks: () => import('../screens/tasks/Tasks'),
  rewards: () => import('../screens/rewards/Rewards'),
  workout: () => import('../screens/workout/Workout'),
  meals: () => import('../screens/meals/Meals'),
  recipes: () => import('../screens/recipes/Recipes'),
  lists: () => import('../screens/lists/Lists'),
  jukebox: () => import('../screens/jukebox/Jukebox'),
  games: () => import('../screens/games/Games'),
  gallery: () => import('../screens/gallery/Gallery'),
  more: () => import('../screens/more/More'),
  profiles: () => import('../screens/profiles/Profiles'),
  settings: () => import('../screens/Settings'),
} satisfies Record<ScreenId, () => Promise<{ default: () => JSX.Element }>>

const loaders = {
  ...screenLoaders,
  cooking: () => import('../screens/Cooking'),
  idle: () => import('../screens/Idle'),
  sleep: () => import('../screens/Sleep'),
  pinDialog: () => import('../screens/PinDialog'),
  newArt: () => import('../screens/NewArt'),
}

/** Loaders that already ran (by navigation or preload), so the preloader skips them. */
const started = new Set<string>()
const track = <T,>(id: keyof typeof loaders, load: () => Promise<T>) => () => {
  started.add(id)
  return load()
}

const screens = Object.fromEntries(
  Object.entries(screenLoaders).map(([id, load]) => [id, lazy(track(id as ScreenId, load))]),
) as Record<ScreenId, React.LazyExoticComponent<() => JSX.Element>>
const Cooking = lazy(track('cooking', loaders.cooking))
const Idle = lazy(track('idle', loaders.idle))
const Sleep = lazy(track('sleep', loaders.sleep))
const PinDialog = lazy(track('pinDialog', loaders.pinDialog))
const NewArt = lazy(track('newArt', loaders.newArt))

const pieceKey = (p: { kind: string; id: string }) => `${p.kind}:${p.id}`

const PRELOAD_DELAY_MS = 2000
const PRELOAD_GAP_MS = 200

function whenIdle(fn: () => void) {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 2000 })
  else window.setTimeout(fn, 0)
}

/** Dev helper: open http://localhost:5173/#rewards, #idle, #sleep, #cooking or #pin. */
function fromHash() {
  const h = window.location.hash.replace('#', '')
  return {
    screen: (h in screens ? h : h.startsWith('jukebox') ? 'jukebox' : h.startsWith('workout') ? 'workout' : 'tasks') as ScreenId, // #tasks-add / #workout-session
    idle: h === 'idle',
    sleep: h === 'sleep',
    cooking: h === 'cooking' ? { recipeId: 'sheetpan' } : null,
    pin: h === 'pin',
  }
}

export function App() {
  const queryClient = useQueryClient()
  const settings = useHouseholdSettings()
  const initial = useMemo(fromHash, [])
  const [screen, setScreen] = useState<ScreenId>(initial.screen)
  const [cooking, setCooking] = useState<{ recipeId: string; servings?: number } | null>(initial.cooking)
  const [pin, setPin] = useState<PinRequest | null>(
    initial.pin ? { title: 'To approve Shelby’s reward', detail: 'Uninterrupted nap · 120 stars', onSuccess: () => {} } : null,
  )
  const [sleeping, setSleeping] = useState(initial.sleep)
  const [settingsUnlockedUntil, setSettingsUnlockedUntil] = useState(0)
  const [awake, setAwake] = useState(false)
  const [idleRaw, forceIdle] = useIdle(settings.data?.idleMinutes ?? 5)
  const idle = idleRaw && !awake
  const [slideshow, setSlideshow] = useState(initial.idle)
  const [signInError, setSignInError] = useState<Error | null>(null)
  const [signInAttempt, setSignInAttempt] = useState(0)

  // New bathroom art keeps announcing itself until it's marked as seen. "Later" hides the pieces
  // on the wall right now, until the hub next wakes from idle or sleep or another piece arrives.
  const newArt = useNewGalleryArt()
  const markArtSeen = useMarkGalleryArtSeen()
  useLive('bathroom_doodles', 'galleryUnseen', 'gallery')
  useLive('bathroom_games', 'galleryUnseen', 'gallery')
  const [artLater, setArtLater] = useState<Set<string> | null>(null)
  const away = idle || slideshow || sleeping
  useEffect(() => { if (away) setArtLater(null) }, [away])
  const pieces = newArt.data ?? []
  const showArt = !away && !awake && !cooking && !pin && pieces.some((p) => !artLater?.has(pieceKey(p)))

  // Any interaction ends a manually started slideshow too.
  useEffect(() => {
    if (!slideshow) return
    const end = () => setSlideshow(false)
    const t = window.setTimeout(() => window.addEventListener('pointerdown', end, { once: true }), 300)
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', end) }
  }, [slideshow])

  // Sign in, then once the first screen is up, warm the cache for Tasks, Rewards and Lists.
  // Supabase is imported dynamically so a missing env var shows the sign-in error instead of a white page.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const { ensureSession, supabase } = await import('../lib/supabase')
        await ensureSession()
        // A reload mid-hunt goes straight back to the scoreboard.
        const { data: liveHunt } = await supabase
          .from('hunt_sessions')
          .select('id')
          .in('status', ['lobby', 'running', 'paused'])
          .limit(1)
        if (!cancelled && liveHunt?.length && !window.location.hash) setScreen('games')
      } catch (err) {
        console.error('[hub] sign-in failed', err)
        if (!cancelled) setSignInError(err instanceof Error ? err : new Error(String(err)))
        return
      }
      await loaders[initial.screen]().catch(() => {})
      const { prefetchLiveScreens } = await import('../data/hooks')
      whenIdle(() => { if (!cancelled) void prefetchLiveScreens(queryClient) })
    })()
    return () => { cancelled = true }
  }, [queryClient, initial.screen, signInAttempt])

  // Preload every other chunk one at a time while the Pi is idle, so later taps don't wait on parsing.
  useEffect(() => {
    let cancelled = false
    let timer = 0
    const queue = Object.entries(loaders) as [keyof typeof loaders, () => Promise<unknown>][]
    const step = () => {
      if (cancelled) return
      const next = queue.find(([id]) => !started.has(id))
      if (!next) return
      const [id, load] = next
      started.add(id)
      // Preload errors are ignored: the real navigation calls the loader again and surfaces them.
      void load().catch(() => {}).then(() => {
        if (!cancelled) timer = window.setTimeout(() => whenIdle(step), PRELOAD_GAP_MS)
      })
    }
    timer = window.setTimeout(() => whenIdle(step), PRELOAD_DELAY_MS)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [])

  const nav: Nav = useMemo(() => ({
    screen,
    go: (s) => { setCooking(null); setScreen(s) },
    cook: (id, servings) => setCooking({ recipeId: id, servings }),
    requirePin: (req) => setPin(req),
    settingsUnlockedUntil,
    markSettingsUnlocked: setSettingsUnlockedUntil,
    sleep: () => setSleeping(true),
    keepAwake: setAwake,
  }), [screen, forceIdle, settingsUnlockedUntil])

  if (signInError) {
    return (
      <ErrorScreen
        title="Can't sign in to the hub"
        message="Check the internet connection."
        detail={signInError.message}
        actionLabel="Retry"
        onAction={() => { setSignInError(null); setSignInAttempt((n) => n + 1) }}
      />
    )
  }

  const Screen = screens[screen]

  return (
    <NavContext.Provider value={nav}>
      <ErrorBoundary>
        <Suspense fallback={<ScreenLoading />}>
          {cooking ? <Cooking recipeId={cooking.recipeId} servings={cooking.servings} onExit={() => setCooking(null)} /> : <Screen />}
        </Suspense>
        <Suspense fallback={null}>
          {(idle || slideshow) && !sleeping && !cooking && <Idle />}
          {sleeping && <Sleep onWake={() => setSleeping(false)} />}
          {pin && <PinDialog request={pin} onClose={() => setPin(null)} />}
          {showArt && (
            <NewArt
              pieces={pieces}
              busy={markArtSeen.isPending}
              onSeen={(piece) => markArtSeen.mutate([piece])}
              onSeenAll={() => markArtSeen.mutate(pieces)}
              onLater={() => setArtLater(new Set(pieces.map(pieceKey)))}
            />
          )}
        </Suspense>
      </ErrorBoundary>
    </NavContext.Provider>
  )
}
