import { memo } from 'react'
import type { DrinkGlass as Glass } from '@hub/shared'

/**
 * A drink drawn in its glass, filled with the drink's own color. Like FoodPhoto's palette,
 * the fill is content from the data; the outline is currentColor (the course color).
 */
const GLASSES: Record<Glass, { outline: string; liquid: string; extra?: string }> = {
  coupe: {
    outline: 'M18 26h64c0 20-14 34-32 34S18 46 18 26zM50 60v38M34 102h32',
    liquid: 'M21 34h58c-2 14-13 23-29 23S23 48 21 34z',
  },
  rocks: {
    outline: 'M23 44l4 54q0 4 4 4h38q4 0 4-4l4-54',
    liquid: 'M25.4 62l2.6 35q0.4 2.5 3 2.5h38q2.6 0 3-2.5l2.6-35z',
    extra: 'M34 54h14v14H34zM50 58h13v13H50z',
  },
  highball: {
    outline: 'M31 18l4 82q0 4 4 4h22q4 0 4-4l4-82',
    liquid: 'M32.7 38l3.3 61q0.4 2.5 3 2.5h22q2.6 0 3-2.5l3.3-61z',
    extra: 'M62 6l-9 62',
  },
  wine: {
    outline: 'M28 14h44c2 26-6 46-22 46S26 40 28 14zM50 60v38M34 102h32',
    liquid: 'M29.3 34h41.4c-1 15-8 23.5-20.7 23.5S30.3 49 29.3 34z',
  },
  mug: {
    outline: 'M24 36h48v54q0 10-10 10H34q-10 0-10-10zM72 48h6q10 0 10 12t-10 12h-6',
    liquid: 'M26.5 44h43v45.5q0 8-8 8h-27q-8 0-8-8z',
    extra: 'M40 12q-4 5 0 10t0 10M52 10q-4 5 0 10t0 10',
  },
}

export const DrinkGlass = memo(function DrinkGlass({ glass, color, className }: {
  glass: Glass
  /** #RRGGBB, or undefined to use the course tint. */
  color?: string
  className?: string
}) {
  const g = GLASSES[glass]
  return (
    <svg className={className} viewBox="0 0 100 112" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d={g.liquid} stroke="none" style={{ fill: color ?? 'var(--member-tint)' }} />
      {g.extra && <path d={g.extra} />}
      <path d={g.outline} />
    </svg>
  )
})
