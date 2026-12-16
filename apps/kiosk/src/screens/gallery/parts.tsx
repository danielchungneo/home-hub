import type { ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import type { GalleryGameType, GalleryPiece, GalleryTurn } from '../../data/hooks'
import { addDays, monthDay, sameDay, time } from '../../lib/format'
import s from './parts.module.css'

export const GAME_TITLE: Record<GalleryGameType, string> = {
  porcelain_picasso: 'Porcelain Picasso',
  toilet_telephone: 'Toilet Telephone',
}

export const pieceKey = (p: Pick<GalleryPiece, 'kind' | 'id'>) => `${p.kind}:${p.id}`

/** "today at 4:52 PM" / "yesterday at …" / "Dec 7 at …" */
export function hungAt(iso: string, withTime = true) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  const day = sameDay(d, now) ? 'today' : sameDay(d, addDays(now, -1)) ? 'yesterday' : monthDay(d)
  return withTime ? `${day} at ${time(d)}` : day
}

export function pieceArtists(piece: GalleryPiece) {
  return piece.kind === 'doodle' ? [piece.artist] : piece.turns.map((t) => t.artist)
}

export function joinNames(names: string[]) {
  const unique = [...new Set(names)]
  if (unique.length <= 2) return unique.join(' and ')
  return `${unique.slice(0, -1).join(', ')} and ${unique[unique.length - 1]}`
}

export function pieceTitle(piece: GalleryPiece) {
  return piece.kind === 'doodle' ? piece.artist : GAME_TITLE[piece.gameType]
}

function Rating({ value }: { value: number }) {
  return (
    <span className={s.rating} role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="poop" size={30} stroke={1.8} className={n <= value ? s.ratingOn : s.ratingOff} />
      ))}
    </span>
  )
}

function Drawing({ url, alt, className }: { url: string | null; alt: string; className: string }) {
  return url
    ? <img src={url} alt={alt} className={className} loading="lazy" decoding="async" />
    : <span className={`${className} ${s.missing}`}>Picture didn’t load</span>
}

function Artwork({ piece }: { piece: GalleryPiece }) {
  if (piece.kind === 'doodle') {
    const alt = piece.comment === 'Selfie with Moose'
      ? `Bone Heist selfie by ${piece.artist}`
      : `Doodle by ${piece.artist}`
    return <Drawing url={piece.imageUrl} alt={alt} className={s.doodle} />
  }
  if (piece.gameType === 'porcelain_picasso') {
    return (
      <div className={s.picasso} role="img" aria-label={`Porcelain Picasso by ${joinNames(pieceArtists(piece))}`}>
        {piece.turns.map((t) => (
          <Drawing key={t.turnIndex} url={t.imageUrl} alt="" className={s.picassoPart} />
        ))}
      </div>
    )
  }
  return (
    <ol className={s.telephone} aria-label="Toilet Telephone, in the order it was passed along">
      {piece.turns.map((t) => (
        <li key={t.turnIndex} className={s.call}>
          {t.text != null
            ? <p className={s.callText}>“{t.text}”</p>
            : <Drawing url={t.imageUrl} alt={`Drawing by ${t.artist}`} className={s.callDrawing} />}
        </li>
      ))}
    </ol>
  )
}

/** Gilt frame + mat around a piece. `lg` hangs alone on the stage; `sm` hangs on the gallery wall. */
export function Frame({ piece, size }: { piece: GalleryPiece; size: 'lg' | 'sm' }) {
  const tall = piece.kind === 'game' && piece.gameType === 'porcelain_picasso'
  return (
    <figure className={[s.frame, size === 'sm' && s.frameSm, tall && s.frameTall].filter(Boolean).join(' ')}>
      <div className={s.mat}>
        <Artwork piece={piece} />
      </div>
    </figure>
  )
}

function credit(t: GalleryTurn, type: GalleryGameType) {
  if (type === 'porcelain_picasso' && t.section) return t.section[0]!.toUpperCase() + t.section.slice(1)
  return t.text != null ? 'Wrote' : 'Drew'
}

/** The full museum label beside a hung piece. */
export function WallLabel({ piece }: { piece: GalleryPiece }) {
  if (piece.kind === 'doodle') {
    const huntSelfie = piece.comment === 'Selfie with Moose'
    return (
      <div className={s.plaque}>
        <h2 className={s.artist}>{piece.artist}</h2>
        <p className={s.work}>{huntSelfie ? 'Moose selfie' : 'Untitled'}</p>
        <p className={s.meta}>
          {huntSelfie ? `Bone Heist · selfie · ${hungAt(piece.arrivedAt)}` : `Bathroom doodle · ${hungAt(piece.arrivedAt)}`}
        </p>
        {!huntSelfie ? <Rating value={piece.rating} /> : null}
        {piece.comment && !huntSelfie ? <p className={s.comment}>“{piece.comment}”</p> : null}
      </div>
    )
  }
  return (
    <div className={s.plaque}>
      <h2 className={s.artist}>{GAME_TITLE[piece.gameType]}</h2>
      <p className={s.meta}>Finished {hungAt(piece.arrivedAt)}</p>
      <ol className={s.credits}>
        {piece.turns.map((t) => (
          <li key={t.turnIndex}>
            <span className={s.creditRole}>{credit(t, piece.gameType)}</span>
            <span className={s.creditName}>{t.artist}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Full-screen museum wall that hangs one piece with its label and actions. */
export function LoovreStage({
  title, lead, corner, piece, actions, label,
}: {
  title: string
  lead: string
  corner?: ReactNode
  piece: GalleryPiece
  actions: ReactNode
  /** Accessible name for the dialog. */
  label: string
}) {
  return (
    <div className={`${s.stage} anim-scrim-in`} role="dialog" aria-modal="true" aria-label={label}>
      <header className={s.top}>
        <div>
          <h1 className={s.title}>{title}</h1>
          <p className={s.lead}>{lead}</p>
        </div>
        {corner}
      </header>

      <div key={pieceKey(piece)} className={s.hang}>
        <div className={s.light} aria-hidden="true" />
        <div className={s.hangFrame}>
          <Frame piece={piece} size="lg" />
        </div>
        <aside className={s.side}>
          <WallLabel piece={piece} />
          <div className={s.actions}>{actions}</div>
        </aside>
      </div>
    </div>
  )
}

export { s as loovre }
