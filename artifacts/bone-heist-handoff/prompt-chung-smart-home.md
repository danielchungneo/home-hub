Build the phone web app, API, and NFC routes for "The Great Bone Heist", a 7-step house puzzle hunt, in this repo (chung-smart-home, under spotify-nfc/, deployed on Vercel).

Source material (attached): SPEC.md is the approved implementation spec and the contract; read all of it, especially sections 2.2, 2.3, 3, 4.2, 5, 6, 8, 9, 10, 11, 12 and 13. prototype.tar.gz is the clickable HTML prototype (open index.html; js/ has puzzle and solver logic; shots/p*.png are phone reference screens) and is the visual source of truth. RATIONALE.md is the designer's reasoning.

Architecture: the kiosk tablet (danielchungneo/home-hub) only starts the hunt, runs the timer, shows the current step and takes the final code. The hunt itself happens on players' phones in this web app. Another agent is building the kiosk and the Supabase migrations/RPCs in home-hub in parallel using spec section 3 as the shared contract. Code against those signatures exactly; don't add competing migrations here. Keep any local stand-in clearly dev-only and document schema assumptions in the PR.

Scope (spec section 13): CSH-1 (API + NFC routes: /api/hunt/join, /api/hunt/tag, letters backup, check-in logic per 6.6) through CSH-7 (finish on phone). Existing routes like /api/play (Spotify) must keep working unchanged.

Requirements:
- Follow the repo's conventions. React; feel free to use libraries to make the puzzle UIs better and cleaner (section 10 has suggestions), keeping mobile performance in mind.
- All placeholder content (riddles, hints, beats, piano word, room photos, tag letters) must be config/data-driven (section 12).
- Unit tests for the sliding block BFS solver (the configured layout solves in 22 moves), check-in logic, and piano pitch tolerance at minimum.
- Small, reviewable PRs, stacked in section 13 order (CSH-1 first). If the full stack isn't practical, open CSH-1 and CSH-2 at minimum and say what remains.
- Each PR description includes 390x844 screenshots next to the matching shots/p*.png, a Vercel preview link if generated, and deviations from the spec.
- Open pull requests only. Do not merge, force-push, or delete anything.

Final report: each PR URL and what it covers, preview links, schema/RPC assumptions, and open questions.
