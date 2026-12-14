import { useState } from 'react'
import type { WeeklyDrink } from '@hub/shared'
import { useNav } from '../../app/nav'
import { Button, IconButton } from '../../components/Button'
import { Icon } from '../../components/Icon'
import { useAddDrinkIngredients, useDislikeWeeklyDrink, useMixWeeklyDrinks, useSaveWeeklyDrink } from '../../data/hooks'
import { monthDay } from '../../lib/format'
import { amount, timeLabel } from '../../lib/recipes'
import { DrinkGlass } from './DrinkGlass'
import s from './DrinksOfWeek.module.css'

const GLASS_LABEL: Record<WeeklyDrink['glass'], string> = {
  coupe: 'Coupe glass', rocks: 'Rocks glass', highball: 'Tall glass', wine: 'Wine glass', mug: 'Mug',
}

/** This week's cocktail and mocktail on two paper cards, each with Add to Groceries, Save and Not for us. */
export function DrinksOfWeek({ weekOf, drinks, loading, pinProtectsDelete, onFlash, onClose }: {
  /** Sunday that starts the week (yyyy-mm-dd). */
  weekOf: string
  drinks: WeeklyDrink[]
  loading: boolean
  pinProtectsDelete: boolean
  onFlash: (msg: string) => void
  onClose: () => void
}) {
  const mix = useMixWeeklyDrinks()
  const [y, m, d] = weekOf.split('-').map(Number)
  const ordered = [...drinks].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'cocktail' ? -1 : 1))

  return (
    <div className={s.layer} data-course="Drinks">
      <div className={`${s.scrim} anim-scrim-in`} onClick={onClose} />
      <section className={s.sheet} role="dialog" aria-modal="true" aria-label="Drinks of the week">
        <header className={s.head}>
          <div className={s.headText}>
            <h2 className={s.title}>Drinks of the week</h2>
            <span className={s.sub}>Week of {monthDay(new Date(y!, m! - 1, d))}. A new pair arrives every Sunday morning.</span>
          </div>
          <IconButton variant="secondary" size="lg" icon="close" label="Close drinks of the week" onClick={onClose} />
        </header>

        {ordered.length ? (
          <div className={s.cards}>
            {ordered.map((drink) => (
              <DrinkCard key={drink.id} drink={drink} pinProtectsDelete={pinProtectsDelete} onFlash={onFlash} />
            ))}
          </div>
        ) : (
          <div className={s.empty}>
            <span className={s.emptyGlass}><Icon name="glass" size={64} /></span>
            <span className={s.emptyTitle}>{loading ? 'Loading this week’s drinks…' : 'This week’s drinks aren’t mixed yet'}</span>
            {!loading && (
              <>
                <span className={s.emptyText}>
                  {mix.isPending
                    ? 'Mixing a cocktail and a mocktail. This takes about 20 seconds.'
                    : 'They usually arrive on Sunday morning. You can mix them now instead.'}
                </span>
                <Button size="lg" pill icon="glass" disabled={mix.isPending} onClick={() => mix.mutate()}>
                  {mix.isPending ? 'Mixing…' : 'Mix this week’s drinks'}
                </Button>
                {mix.isError && <span className={s.error}>Couldn’t mix them: {mix.error.message}</span>}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function DrinkCard({ drink: dr, pinProtectsDelete, onFlash }: {
  drink: WeeklyDrink
  pinProtectsDelete: boolean
  onFlash: (msg: string) => void
}) {
  const { requirePin } = useNav()
  const save = useSaveWeeklyDrink()
  const dislike = useDislikeWeeklyDrink()
  const addIngredients = useAddDrinkIngredients()
  const [added, setAdded] = useState<string | null>(null)

  const saved = !!dr.recipeId
  const disliked = dr.verdict === 'disliked'
  const busy = save.isPending || dislike.isPending
  const kindLabel = dr.kind === 'cocktail' ? 'Cocktail' : 'Mocktail'

  const onSave = () =>
    save.mutate(dr, {
      onSuccess: () => onFlash(`Saved “${dr.title}” to the recipe box`),
      onError: (err) => onFlash(err instanceof Error ? err.message : 'Couldn’t save that drink'),
    })

  const onDislike = () => {
    const go = () =>
      dislike.mutate(dr, {
        onSuccess: () => onFlash(saved ? `Removed “${dr.title}” from the recipe box` : `Got it. Less like “${dr.title}” from now on`),
        onError: (err) => onFlash(err instanceof Error ? err.message : 'Couldn’t update that drink'),
      })
    if (saved && pinProtectsDelete) {
      requirePin({ title: `To remove ${dr.title}`, detail: 'This takes it back out of the recipe box.', onSuccess: go })
      return
    }
    go()
  }

  const onAdd = () =>
    addIngredients.mutate(dr, {
      onSuccess: (r) => {
        const list = r.listName || 'Groceries'
        setAdded(
          r.added && r.updated ? `Added ${r.added}, updated ${r.updated} on ${list}`
            : r.added ? `Added ${r.added} to ${list}`
              : r.updated ? `Updated ${r.updated} on ${list}`
                : `Already on ${list}`,
        )
      },
      onError: (err) => onFlash(err instanceof Error ? err.message : 'Couldn’t add the ingredients'),
    })

  return (
    <article className={s.card} data-kind={dr.kind} data-disliked={disliked || undefined} aria-label={`${kindLabel} of the week: ${dr.title}`}>
      <span className={s.band} />
      <div className={s.cardHead}>
        <span className={s.glassWell}><DrinkGlass glass={dr.glass} color={dr.color} className={s.glass} /></span>
        <div className={s.cardHeadText}>
          <span className={s.kicker}>{kindLabel} of the week</span>
          <h3 className={s.cardTitle}>{dr.title}</h3>
          {dr.blurb && <p className={s.blurb}>{dr.blurb}</p>}
          <span className={s.chips}>
            <span className={s.chip}>{GLASS_LABEL[dr.glass]}</span>
            <span className={s.chip}>{timeLabel(dr.prepMin)}</span>
            <span className={s.chip}>Makes {dr.servings}</span>
          </span>
        </div>
        {disliked && <span className={s.stamp}>Not for us</span>}
      </div>

      <div className={s.ruled}>
        <div className={s.ingredients}>
          <span className={s.colLabel}>Ingredients</span>
          <div className="scroll-y">
            {dr.ingredients.map((i) => (
              <div key={i.name} className={s.ing}>
                <span className={s.amt}>{amount(i.qty, i.unit)}</span>
                <span className={s.ingName}>{i.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className={s.steps}>
          <span className={s.colLabel}>Steps</span>
          <ol className="scroll-y">
            {dr.steps.map((st, n) => (
              <li key={n} className={s.step}>
                <span className={s.stepNum}>{n + 1}</span>
                <span className={s.stepText}>
                  {st.text}
                  {st.tip && <span className={s.tip}>{st.tip}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className={s.foot}>
        {added ? (
          <span className={`${s.done} anim-pop`} role="status"><Icon name="tick" size={20} stroke={3} />{added}</span>
        ) : (
          <Button size="lg" pill icon="cart" disabled={addIngredients.isPending} onClick={onAdd}>
            {addIngredients.isPending ? 'Adding…' : 'Add to Groceries'}
          </Button>
        )}
        <span className={s.spacer} />
        {!disliked && (
          <Button variant="secondary" size="lg" pill disabled={busy} onClick={onDislike}>
            {dislike.isPending ? 'Removing…' : 'Not for us'}
          </Button>
        )}
        {saved ? (
          <span className={`${s.done} anim-pop`}><Icon name="heart-solid" size={20} />In the recipe box</span>
        ) : (
          <Button variant="secondary" size="lg" pill icon="heart" disabled={busy} onClick={onSave}>
            {save.isPending ? 'Saving…' : disliked ? 'Save anyway' : 'Save to recipe box'}
          </Button>
        )}
      </div>
    </article>
  )
}
