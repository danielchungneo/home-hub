import { useState } from 'react'
import type { GalleryPiece } from '../../data/hooks'
import NewArt from '../NewArt'

// Sample drawings: placeholder art in data, like photo swatches elsewhere.
const sketch = (body: string, w = 600, h = 600) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#fbf8f2"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="9">${body}</g></svg>`,
  )}`

const now = Date.now()
const ago = (min: number) => new Date(now - min * 60_000).toISOString()

const SAMPLES: GalleryPiece[] = [
  {
    kind: 'doodle',
    id: 'duck',
    arrivedAt: ago(42),
    seen: false,
    artist: 'Aunt Mei',
    rating: 4,
    comment: 'Drew this while the fan was running. The duck is me. The tub is also me.',
    imageUrl: sketch(
      '<path d="M120 380h360c0 90-70 140-180 140S120 470 120 380z" stroke="#4b6270"/><path d="M140 380v-30M460 380v-30" stroke="#4b6270"/>'
      + '<circle cx="330" cy="250" r="48" stroke="#c9a24a"/><path d="M250 330c0-50 40-70 90-60 40 10 50 50 40 80" stroke="#c9a24a"/>'
      + '<path d="M378 245l38 10-36 14" stroke="#b4533a"/><circle cx="340" cy="238" r="5" fill="#25231f" stroke="none"/>'
      + '<path d="M200 170c10-30 30-30 40 0M270 140c10-30 30-30 40 0" stroke="#8a8178" stroke-width="6"/>',
    ),
  },
  {
    kind: 'game',
    id: 'picasso',
    arrivedAt: ago(18),
    seen: false,
    gameType: 'porcelain_picasso',
    turns: [
      { turnIndex: 1, artist: 'Noah', section: 'head', text: null, imageUrl: sketch('<circle cx="300" cy="220" r="130" stroke="#7d513c"/><circle cx="250" cy="200" r="14" stroke="#25231f"/><circle cx="350" cy="200" r="14" stroke="#25231f"/><path d="M240 280c40 30 80 30 120 0" stroke="#25231f"/><path d="M220 100l-30-60M380 100l30-60" stroke="#55623f"/>', 600, 400) },
      { turnIndex: 2, artist: 'Grandpa Joe', section: 'torso', text: null, imageUrl: sketch('<path d="M240 0v60h-90l-40 220M360 0v60h90l40 220" stroke="#4b6270"/><rect x="220" y="60" width="160" height="300" rx="30" stroke="#6e5a72"/><path d="M260 140h80M260 200h80" stroke="#c9a24a"/>', 600, 400) },
      { turnIndex: 3, artist: 'Priya', section: 'legs', text: null, imageUrl: sketch('<path d="M250 0l-40 300h-70M350 0l40 300h70" stroke="#3f5e4a"/><path d="M140 300c-20 30 60 40 70 0M460 300c20 30-60 40-70 0" stroke="#b4533a"/>', 600, 400) },
    ],
  },
  {
    kind: 'game',
    id: 'telephone',
    arrivedAt: ago(3),
    seen: false,
    gameType: 'toilet_telephone',
    turns: [
      { turnIndex: 1, artist: 'Shelby', section: null, text: 'A cat running for mayor', imageUrl: null },
      { turnIndex: 2, artist: 'Marco', section: null, text: null, imageUrl: sketch('<circle cx="300" cy="300" r="120" stroke="#8a6f4b"/><path d="M200 200l20-90 50 60M400 200l-20-90-50 60" stroke="#8a6f4b"/><rect x="230" y="420" width="140" height="80" stroke="#b4533a"/>') },
      { turnIndex: 3, artist: 'Dana', section: null, text: 'Fox giving a speech at a podium', imageUrl: null },
      { turnIndex: 4, artist: 'Theo', section: null, text: null, imageUrl: sketch('<path d="M150 450l150-300 150 300z" stroke="#b4533a"/><path d="M300 150v-60M260 90h80" stroke="#25231f"/>') },
      { turnIndex: 5, artist: 'Rae', section: null, text: 'A traffic cone wearing a tiny hat', imageUrl: null },
      { turnIndex: 6, artist: 'Daniel', section: null, text: null, imageUrl: sketch('<path d="M190 480l110-320 110 320z" stroke="#e9a27e"/><path d="M230 360h140M255 280h90" stroke="#fbf8f2"/><rect x="250" y="110" width="100" height="50" stroke="#25231f"/><path d="M220 160h160" stroke="#25231f"/>') },
    ],
  },
]

/** Dev playground for the new-art popup: walk through the sample pieces without Supabase. */
export default function NewArtPreview() {
  // ?piece=picasso jumps straight to one sample.
  const only = new URLSearchParams(window.location.search).get('piece')
  const samples = only ? SAMPLES.filter((p) => p.id === only) : SAMPLES
  const [pieces, setPieces] = useState(samples)
  const reset = () => window.setTimeout(() => setPieces(samples), 1200)
  return (
    <NewArt
      pieces={pieces}
      busy={false}
      onSeen={(piece) => {
        const rest = pieces.filter((p) => p.id !== piece.id)
        setPieces(rest)
        if (!rest.length) reset()
      }}
      onSeenAll={() => { setPieces([]); reset() }}
      onLater={() => { setPieces([]); reset() }}
    />
  )
}
