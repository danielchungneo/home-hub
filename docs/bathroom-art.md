# Bathroom art & games

Guest doodle wall + async bathroom games: scan a QR in the bathroom → draw / play on phone → see everyone’s art.

## Flow

1. **Kiosk Games** (More → Games, when no hunt is running) shows a QR for bathroom art. The empty **Bathroom art** tab shows it too.
2. Phone opens `https://chung-smart-home.vercel.app/bathroom-art/t/<bathroom_art_token>`.
3. The token is stored on the phone and removed from the address bar — it only exists so guests can post to the right household without logging in.
4. Guests can:
   - **Doodle** — draw, sign, rate, optionally comment, then save (multipart image upload).
   - **Porcelain Picasso** — three sequential section drawings (head / torso / legs) across different visitors.
   - **Toilet Telephone** — six-turn text ↔ drawing chain across different visitors.
5. Completed doodles and games appear on `/bathroom-art/gallery`.
6. The kiosk announces each new doodle and finished game with a full-screen "New in the Loo-vre" popup until someone taps **Mark as seen** (stored as `kiosk_seen_at`).

## Kiosk new-art popup

- `kiosk_seen_at` on `bathroom_doodles` and `bathroom_games` is null until the kiosk marks the piece as seen. Pieces that existed before the column was added were marked seen by the migration.
- The kiosk listens to both tables over realtime (`galleryUnseen` query) and also refetches every 30 minutes, which keeps the signed image links fresh.
- It pops up whenever unseen art exists and the hub is in use, including right after waking from idle or sleep. It waits while cooking mode or the PIN dialog is open.
- **Later** hides the current pieces until the hub next goes idle/asleep and wakes, or a new piece arrives. **Mark as seen** / **Mark all N as seen** stamp `kiosk_seen_at`.
- The kiosk user may only update `kiosk_seen_at` on doodles (column grant).
- Preview the design without Supabase at `http://localhost:5173/dev/new-art` (`?piece=duck|picasso|telephone`).

## Stack

| Piece | Where |
|---|---|
| Schema + storage | `supabase/migrations/20261130000000_bathroom_doodles.sql`, `20261201000000_bathroom_games.sql` |
| Doodle API | `supabase/functions/bathroom-art` (`x-bathroom-token`) |
| Games API | `supabase/functions/bathroom-games` (`x-bathroom-token` + `x-bathroom-guest-id`) |
| Phone UI | `smart-home/.../spotify-nfc` → `/bathroom-art`, games routes, `/bathroom-art/gallery` |
| Kiosk QR | Games tab → Bathroom art section |
| Kiosk Bathroom art tab | More → Bathroom art (`apps/kiosk/src/screens/gallery`): the 40 newest pieces on one wall; opening a piece marks it seen |
| Kiosk new-art popup | `apps/kiosk/src/screens/NewArt.tsx`, wired in `app/App.tsx`; migration `20261209221650_bathroom_art_kiosk_seen.sql` |

Token lives on `households.bathroom_art_token` (separate from recipe `import_token`). Images go in the private `bathroom-doodles` bucket; edge functions return signed URLs.

## Guest identity (games)

- Each browser gets a UUID in `localStorage` (`bathroom_guest_id`), sent as `x-bathroom-guest-id`.
- `bathroom_guests` stores a persistent display name per household + guest id (prefilled, editable).
- A guest may contribute at most once per game. If every active game of that type already includes them, claim returns **wait** (no solo parallel games).

## Deploy

```bash
pnpm deploy:bathroom-art
pnpm deploy:bathroom-games
```
