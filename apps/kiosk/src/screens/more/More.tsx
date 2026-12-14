import { useNav } from '../../app/nav'
import { AppShell, PageHeader } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { useGalleryWall, useNewGalleryArt } from '../../data/hooks'
import { useLiveHuntSession } from '../../data/hunt'
import { Frame, pieceTitle } from '../gallery/parts'
import s from './More.module.css'

const TRAIL = 7

/** More: doorways to the tabs that don't need a spot on the sidebar. Each door previews its room. */
export default function More() {
  const { go } = useNav()
  const huntSession = useLiveHuntSession().data
  const wall = useGalleryWall()
  const unseen = useNewGalleryArt().data?.length ?? 0
  const newest = wall.data?.[0]
  const pieces = wall.data?.length ?? 0

  // Moose's trail: a paw per step, ticked off as a live hunt moves along.
  const hunt = huntSession?.status === 'running' || huntSession?.status === 'paused' ? huntSession : null
  const done = hunt ? hunt.step - 1 : 0
  const huntLine = hunt
    ? `A hunt is on · step ${hunt.step} of ${TRAIL}`
    : huntSession?.status === 'lobby'
      ? 'A hunt is waiting for detectives'
      : 'Start a house hunt'

  const galleryLine = !wall.data
    ? 'The Loo-vre'
    : !pieces
      ? 'Nothing hung yet'
      : `${pieces === 1 ? '1 piece' : `${pieces} pieces`} · newest ${
        newest?.kind === 'doodle' ? `by ${newest.artist}` : `is a ${newest ? pieceTitle(newest) : ''}`
      }`

  return (
    <AppShell>
      <PageHeader title="More" />
      <div className={s.doors}>
        <button type="button" className={`${s.door} ${s.games}`} data-color="sand" onClick={() => go('games')}>
          <span className={s.preview} aria-hidden="true">
            <span className={s.trail}>
              {Array.from({ length: TRAIL }, (_, i) => (
                <span key={i} className={i < done ? s.paw : `${s.paw} ${s.pawGhost}`}>
                  <Icon name={i < done ? 'tick' : 'paw'} size={30} />
                </span>
              ))}
            </span>
          </span>
          <span className={s.caption}>
            <span className={s.text}>
              <span className={s.name}>Games</span>
              <span className={s.sub}>{huntLine}</span>
            </span>
            <Icon name="chevron-right" size={34} />
          </span>
        </button>

        <button type="button" className={`${s.door} ${s.gallery}`} onClick={() => go('gallery')}>
          <span className={s.preview} aria-hidden="true">
            <span className={s.light} />
            {newest ? (
              <span className={s.mini}><Frame piece={newest} size="sm" /></span>
            ) : (
              <span className={s.bare}>
                <Icon name="frame" size={120} stroke={1.8} />
              </span>
            )}
          </span>
          <span className={s.caption}>
            <span className={s.text}>
              <span className={s.name}>Bathroom art</span>
              <span className={s.sub}>{galleryLine}</span>
            </span>
            {unseen > 0 && <span className={s.newPill}>{unseen} new</span>}
            <Icon name="chevron-right" size={34} />
          </span>
        </button>
      </div>
    </AppShell>
  )
}
