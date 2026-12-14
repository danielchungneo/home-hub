Build the kiosk side of "The Great Bone Heist", a 7-step house puzzle hunt, in this repo (home-hub), plus the shared Supabase data layer.

Source material (attached): SPEC.md is the approved implementation spec and the contract; read all of it, especially sections 2.1, 2.3, 3, 4.1, 5, 6.5, 6.6, 7, 8, 9, 10, 11, 12 and 13. prototype.tar.gz is the clickable HTML prototype (open index.html; js/ has the logic; shots/k*.png are kiosk reference screens) and is the visual source of truth. RATIONALE.md is the designer's reasoning.

Architecture: the kiosk is a RAM-limited tablet. It only starts the hunt, runs the timer, shows which step the team is on, takes the final code, and records the team name and time. The puzzles happen on phones in danielchungneo/chung-smart-home, which another agent is building in parallel against the same Supabase schema (spec section 3). Treat section 3/13 schema and RPC signatures as a shared contract; document any deviation clearly in the PR.

Scope (spec section 13): DB-1 (hunt tables, RLS, server-only final_code, listed RPCs, server_now, dev-only placeholder seed data), then HH-1 to HH-5 (entry/picker/leaderboard + lobby with join QR; active scoreboard with server-authoritative timer; code keypad; team name + coaster preview + rank + claims; polish incl. reduced motion, dialog focus/Escape, low-RAM performance pass).

Requirements:
- Follow the repo's existing conventions and components (section 10). React; libraries are fine where they make the UI cleaner, but keep bundle and memory light.
- All placeholder content (riddles, hints, beats, piano word, photos, final code, tag letters, sample leaderboard rows) must be config/data-driven (section 12). Put the open questions (coaster prize, claims delivery) behind config flags.
- Add tests where the repo has a test setup.
- Small, reviewable PRs, stacked in section 13 order (DB-1 first). If the full stack isn't practical, open DB-1 and HH-1 at minimum and say what remains.
- Each PR description includes screenshots next to the matching shots/k*.png, and lists deviations from the spec.
- Open pull requests only. Do not merge, force-push, or delete anything.

Final report: each PR URL and what it covers, schema/RPC deviations the phone-app agent needs, and open questions.
