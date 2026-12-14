import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import type { WeeklyDrink } from '@hub/shared'
import { NavContext, type Nav } from '../../app/nav'
import { queryClient } from '../../data/queryClient'
import { DrinksOfWeek } from '../recipes/DrinksOfWeek'

const NAV: Nav = {
  screen: 'recipes',
  go: () => {},
  cook: () => {},
  requirePin: (req) => req.onSuccess(),
  settingsUnlockedUntil: 0,
  markSettingsUnlocked: () => {},
  keepAwake: () => {},
  sleep: () => {},
}

const COCKTAIL: WeeklyDrink = {
  id: 'cocktail', weekOf: '2026-12-06', kind: 'cocktail',
  title: 'Cranberry Rosemary Smash',
  blurb: 'Tart cranberry and piney rosemary over bourbon, with a bright lemon finish.',
  glass: 'rocks', color: '#B23A48', servings: 2, prepMin: 25,
  ingredients: [
    { qty: 4, unit: 'oz', name: 'bourbon' },
    { qty: 2, unit: 'oz', name: 'rosemary cranberry syrup' },
    { qty: 1.5, unit: 'oz', name: 'fresh lemon juice' },
    { qty: 0.5, unit: 'cup', name: 'fresh cranberries' },
    { qty: 2, unit: 'sprig', name: 'rosemary' },
    { qty: 0, unit: '', name: 'sparkling water' },
  ],
  steps: [
    { text: 'Simmer cranberries, sugar, water and a rosemary sprig until the berries pop.', timerMin: 10 },
    { text: 'Strain the syrup and let it cool.', tip: 'Keeps a week in the fridge; the mocktail uses it too.', timerMin: 15 },
    { text: 'Shake bourbon, syrup and lemon with ice.' },
    { text: 'Strain over fresh ice and top with a splash of sparkling water.' },
    { text: 'Garnish with a rosemary sprig and a few cranberries.' },
  ],
  verdict: null, recipeId: null,
}

const MOCKTAIL: WeeklyDrink = {
  id: 'mocktail', weekOf: '2026-12-06', kind: 'mocktail',
  title: 'Winter Citrus Fizz',
  blurb: 'Blood orange and cranberry with a gentle ginger fizz.',
  glass: 'highball', color: '#E8734A', servings: 2, prepMin: 5,
  ingredients: [
    { qty: 6, unit: 'oz', name: 'blood orange juice' },
    { qty: 2, unit: 'oz', name: 'rosemary cranberry syrup' },
    { qty: 8, unit: 'oz', name: 'ginger ale' },
    { qty: 2, unit: 'slice', name: 'blood orange' },
  ],
  steps: [
    { text: 'Fill two tall glasses with ice.' },
    { text: 'Stir the juice and syrup together, then divide between the glasses.' },
    { text: 'Top with ginger ale and tuck in an orange slice.' },
  ],
  verdict: null, recipeId: null,
}

/** Drinks of the week sheet with sample drinks: /dev/drinks, /dev/drinks?state=saved|disliked|empty. */
export default function DrinksPreview() {
  const state = new URLSearchParams(window.location.search).get('state')
  const drinks = state === 'empty' ? []
    : state === 'saved' ? [{ ...COCKTAIL, verdict: 'liked' as const, recipeId: 'r1' }, MOCKTAIL]
      : state === 'disliked' ? [COCKTAIL, { ...MOCKTAIL, verdict: 'disliked' as const }]
        : [COCKTAIL, MOCKTAIL]
  const [toast, setToast] = useState<string | null>(null)
  return (
    <QueryClientProvider client={queryClient}>
      <NavContext.Provider value={NAV}>
        <div style={{ width: 1920, height: 1080, background: 'var(--color-bg)' }}>
          <DrinksOfWeek weekOf="2026-12-06" drinks={drinks} loading={false} pinProtectsDelete={false} onFlash={setToast} onClose={() => {}} />
          {toast && <div role="status" style={{ position: 'fixed', bottom: 20, left: 200, zIndex: 40 }}>{toast}</div>}
        </div>
      </NavContext.Provider>
    </QueryClientProvider>
  )
}
