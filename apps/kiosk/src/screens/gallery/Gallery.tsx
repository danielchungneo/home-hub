import { useMemo, useState } from 'react'
import { useNav } from '../../app/nav'
import { AppShell, PageHeader } from '../../components/AppShell'
import { Button } from '../../components/Button'
import { QrCode } from '../../components/QrCode'
import { Segmented } from '../../components/primitives'
import {
  useDeleteGalleryPiece,
  useGalleryWall,
  useHousehold,
  useHouseholdSettings,
  useMarkGalleryArtSeen,
  type GalleryPiece,
} from '../../data/hooks'
import { bathroomArtUrl } from '../../lib/bathroomArt'
import { Frame, hungAt, LoovreStage, loovre, pieceArtists, pieceKey, pieceTitle } from './parts'
import s from './Gallery.module.css'

type Filter = 'all' | 'doodles' | 'games'

function plaqueMeta(piece: GalleryPiece) {
  if (piece.kind === 'doodle') {
    if (piece.comment === 'Selfie with Moose') return `Bone Heist · selfie · ${hungAt(piece.arrivedAt, false)}`
    return `Doodle · ${hungAt(piece.arrivedAt, false)}`
  }
  const artists = new Set(pieceArtists(piece)).size
  return `${artists} artists · ${hungAt(piece.arrivedAt, false)}`
}

/** Bathroom art: the whole Loo-vre collection hung along one wall. Tap a piece to see it up close. */
export default function Gallery() {
  const { go, requirePin } = useNav()
  const wall = useGalleryWall()
  const household = useHousehold()
  const { data: settings } = useHouseholdSettings()
  const markSeen = useMarkGalleryArtSeen()
  const remove = useDeleteGalleryPiece()
  const [filter, setFilter] = useState<Filter>('all')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const all = wall.data ?? []
  const doodleCount = all.filter((p) => p.kind === 'doodle').length
  const pieces = useMemo(
    () => (wall.data ?? []).filter((p) => filter === 'all' || (filter === 'doodles') === (p.kind === 'doodle')),
    [wall.data, filter],
  )
  const openIndex = openKey ? pieces.findIndex((p) => pieceKey(p) === openKey) : -1
  const open = openIndex >= 0 ? pieces[openIndex]! : null
  const pinProtectsDelete = !!settings?.pinProtectDeletes

  // Looking at a piece up close counts as seeing it, so it stops announcing itself.
  const show = (piece: GalleryPiece) => {
    setConfirmDelete(false)
    remove.reset()
    setOpenKey(pieceKey(piece))
    if (!piece.seen) markSeen.mutate([piece])
  }

  const closeStage = () => {
    setConfirmDelete(false)
    remove.reset()
    setOpenKey(null)
  }

  const askDelete = (piece: GalleryPiece) => {
    remove.reset()
    if (pinProtectsDelete) {
      requirePin({
        title: `To delete ${pieceTitle(piece)}`,
        detail: 'This permanently removes it from the Loo-vre.',
        onSuccess: () => setConfirmDelete(true),
      })
      return
    }
    setConfirmDelete(true)
  }

  const runDelete = (piece: GalleryPiece) => {
    remove.mutate(piece, {
      onSuccess: () => {
        setConfirmDelete(false)
        setOpenKey(null)
      },
    })
  }

  const token = household.data?.bathroom_art_token
  const collection = all.length === 1 ? '1 piece' : `${all.length} pieces`

  return (
    <AppShell>
      <PageHeader
        eyebrow={wall.data ? `The Loo-vre · ${collection}` : 'The Loo-vre'}
        title="Bathroom art"
        actions={
          <>
            {all.length > 0 && (
              <Segmented<Filter>
                label="Show"
                value={filter}
                onChange={(f) => { setFilter(f); closeStage() }}
                options={[
                  { value: 'all', label: 'Everything', sub: String(all.length) },
                  { value: 'doodles', label: 'Doodles', sub: String(doodleCount) },
                  { value: 'games', label: 'Games', sub: String(all.length - doodleCount) },
                ]}
              />
            )}
            <Button variant="outline" size="lg" pill icon="arrow-left" onClick={() => go('more')}>
              Back to More
            </Button>
          </>
        }
      />

      <section className={`${s.wall} ${loovre.wallFocus}`} aria-label="Gallery wall">
        {wall.isPending ? (
          <p className={s.note}>Hanging the collection…</p>
        ) : wall.isError ? (
          <div className={s.empty}>
            <p className={s.emptyTitle}>The gallery didn’t load.</p>
            <p className={s.note}>Check the internet connection, then try again.</p>
            <Button size="lg" pill className={s.giltBtn} icon="refresh" onClick={() => void wall.refetch()}>Try again</Button>
          </div>
        ) : !all.length ? (
          <div className={s.empty}>
            <p className={s.emptyTitle}>The walls are bare.</p>
            <p className={s.note}>Scan this in the bathroom to draw the opening piece.</p>
            {token && (
              <span className={s.qr}>
                <QrCode value={bathroomArtUrl(token)} size={200} alt="Bathroom art QR code" />
              </span>
            )}
          </div>
        ) : !pieces.length ? (
          <div className={s.empty}>
            <p className={s.emptyTitle}>No finished games yet.</p>
            <p className={s.note}>Picasso and Telephone pieces hang here once the last guest takes a turn.</p>
          </div>
        ) : (
          <ol key={filter} className={`${s.corridor} scroll-x`}>
            {pieces.map((p, i) => (
              <li
                key={pieceKey(p)}
                className={i < 6 ? `${s.spot} ${s.enter}` : s.spot}
                style={i < 6 ? { animationDelay: `${i * 70}ms` } : undefined}
              >
                <button
                  type="button"
                  className={s.hanging}
                  aria-label={`${pieceTitle(p)}, ${plaqueMeta(p)}${p.seen ? '' : ', new'}. Open`}
                  onClick={() => show(p)}
                >
                  <Frame piece={p} size="sm" />
                  <span className={s.plaque}>
                    <span className={s.plaqueName}>{pieceTitle(p)}</span>
                    <span className={s.plaqueMeta}>{plaqueMeta(p)}</span>
                    {!p.seen && <span className={s.newTag}>New</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      {open && (
        <LoovreStage
          label={`${pieceTitle(open)} in the Loo-vre`}
          title="The Loo-vre"
          lead={`Piece ${openIndex + 1} of ${pieces.length}`}
          piece={open}
          actions={
            <>
              <Button size="xl" className={loovre.gilt} icon="chevron-left" disabled={remove.isPending} onClick={closeStage}>
                Back to the wall
              </Button>
              <div className={loovre.row}>
                <Button
                  size="lg" variant="ghost" className={loovre.quiet} icon="arrow-left"
                  disabled={openIndex === 0 || remove.isPending}
                  onClick={() => show(pieces[openIndex - 1]!)}
                >
                  Newer
                </Button>
                <Button
                  size="lg" variant="ghost" className={loovre.quiet} iconRight="arrow-right"
                  disabled={openIndex === pieces.length - 1 || remove.isPending}
                  onClick={() => show(pieces[openIndex + 1]!)}
                >
                  Older
                </Button>
              </div>
              {confirmDelete ? (
                <div className={loovre.confirmBox} role="region" aria-label="Confirm deletion">
                  <p className={loovre.confirmText}>Delete this piece from the Loo-vre forever?</p>
                  {remove.isError && (
                    <p className={loovre.confirmError} role="alert">
                      Couldn’t delete it: {remove.error.message}
                    </p>
                  )}
                  <div className={loovre.row}>
                    <Button
                      size="lg" variant="ghost" className={loovre.quiet}
                      disabled={remove.isPending}
                      onClick={() => { setConfirmDelete(false); remove.reset() }}
                    >
                      Keep
                    </Button>
                    <Button
                      size="lg" variant="alert" icon="trash" className={loovre.confirmBtn}
                      disabled={remove.isPending}
                      onClick={() => runDelete(open)}
                    >
                      {remove.isPending ? 'Deleting…' : 'Delete forever'}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  size="lg"
                  variant="ghost"
                  icon="trash"
                  iconRight={pinProtectsDelete ? 'lock' : undefined}
                  className={loovre.danger}
                  disabled={remove.isPending}
                  onClick={() => askDelete(open)}
                >
                  Delete piece
                </Button>
              )}
            </>
          }
        />
      )}
    </AppShell>
  )
}
