import { Button } from '../components/Button'
import type { GalleryPiece } from '../data/hooks'
import { joinNames, LoovreStage, loovre, pieceArtists } from './gallery/parts'

interface NewArtProps {
  pieces: GalleryPiece[]
  busy: boolean
  onSeen: (piece: GalleryPiece) => void
  onSeenAll: () => void
  onLater: () => void
}

/** The Loo-vre's new-acquisition notice: hangs each unseen bathroom piece until someone marks it as seen. */
export default function NewArt({ pieces, busy, onSeen, onSeenAll, onLater }: NewArtProps) {
  const piece = pieces[0]
  if (!piece) return null

  return (
    <LoovreStage
      label="New in the Loo-vre"
      title="New in the Loo-vre"
      lead={`${joinNames(pieceArtists(piece))} left something on the bathroom wall.`}
      corner={pieces.length > 1 && <p className={loovre.count} aria-live="polite">{pieces.length} new pieces</p>}
      piece={piece}
      actions={
        <>
          <Button size="xl" className={loovre.gilt} icon="tick" disabled={busy} onClick={() => onSeen(piece)}>
            Mark as seen
          </Button>
          <div className={loovre.row}>
            {pieces.length > 1 && (
              <Button size="lg" variant="ghost" className={loovre.quiet} disabled={busy} onClick={onSeenAll}>
                Mark all {pieces.length} as seen
              </Button>
            )}
            <Button size="lg" variant="ghost" className={loovre.quiet} onClick={onLater}>
              Later
            </Button>
          </div>
        </>
      }
    />
  )
}
