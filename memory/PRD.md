# Movie Tycoon V30 — Product Requirements Document

## Original Problem Statement
> Friend's Movie Tycoon app (V30 — cloned from `https://github.com/MoonDevMX/Tycoon-V27.git`).
> User has **100 credits strict** and asked to:
> 1. Add **Marketing Manager** that automates optimal marketing for movies (not perfect — optimal) without losing customization.
> 2. Add **Cinema Manager** that handles cinema deals + programs movies in calendar (optimal deals & weeks). Cinema deals must be approved by user.
> 3. **Scale Cinemas page**: build multiple cinemas at once + multiple licenses at once + calendar to map releases.
> 4. **Pre-licensing future movies** according to rivals' release schedules; release windows enforced (cannot release before filming/coming-soon completes).
> 5. **Fix AI-to-AI deals** — more crossovers/licensing between AI streamers; exclusives must have real impact.
> 6. **Fix negotiation counter offers** — make math logical.
> 7. **AI direct-only streaming releases** — bumps popularity & subs.
> 8. **AI hybrid 0-week releases**.
> 9. **AI tier content gating** — newer/exclusive/high-quality movies should be gated to premium tiers.
> 10. **UI fix** — Awards rectangle on Franchise page overflowed off-screen.

## Architecture
- **Frontend**: Expo (React Native Web) static export via `expo export --platform web --output-dir dist`, served by `serve`.
  - Route system: `expo-router` (file-based in `/app/frontend/app/`)
  - Game logic: `/app/frontend/src/game/sim.ts` (~3500 lines), `state.tsx`, `marketing.ts`, `data.ts`, `types.ts`
  - UI: React Native components, MaterialCommunityIcons
- **Backend**: FastAPI minimal stub (game state lives client-side in AsyncStorage)
- **Storage**: AsyncStorage (`mooncinema_save_v8` key) — single-player offline simulation game
- **Build pipeline**: Static export → served on port 3000 (avoids inotify watcher limits in container)

## What's Been Implemented (May 10, 2026)

### V30 Marketing Manager
- `computeOptimalMarketingAllocation()` (sim.ts) — auto-builds channel mix per movie's audience + genre tilt (60% proportional, 40% even spread for resilience).
- `setMarketingAuto(movieId, enabled)` + `setMarketingAutoBulk()` for whole-studio toggle.
- Re-optimises every 8 weeks during tick (audience drift handling).
- UI: Marketing page (`/marketing/[movieId]`) — toggle button at top.
- Manual edits flip `marketingAuto` to false (manual override preserved).

### V30 Cinema Manager
- `generateCinemaProposals()` — scans unsigned chains, prioritises low-deal regions + high-rep chains, proposes terms at ~60% of range (optimal-not-aggressive).
- `approveCinemaProposal()` / `rejectCinemaProposal()` — player must approve.
- Auto-runs every 4 weeks during tick if proposals < 6.
- UI: Cinemas → **Manager** tab with badge count.

### V30 Cinemas Page Scale-Up (4 tabs)
- **Deals**: existing single-chain negotiation flow.
- **Manager**: AI proposals with full rationale + Approve/Reject buttons.
- **Bulk**: multi-select chains → `bulkSignCinemaDeals()` (auto-accepts counters at neutral terms).
- **Calendar**: schedules movies into specific cinema chains/weeks via `scheduleMovieInCinemas()`.

### V30 Release-Window Guard
- `scheduleMovieInCinemas()` enforces movie's `targetReleaseWeek/Year` (or actual `releaseWeek/Year` for released).
- Movies in production cannot be scheduled before they finish filming.

### AI-to-AI Streaming Licensing Improvements
- AI service weekly licensing budget increased ($30M-$86M, was $20M-$68M).
- Each AI service may now make up to 2 picks per tick (was 1).
- **Exclusivity respected** — movies with active exclusive licenses elsewhere are skipped.
- **High-rated rivals (★4+) pursue exclusivity** (~20% chance) on premium movies — pays 1.45× standard fee, blocks rivals from licensing.
- **Exclusivity sub bump** — winning an exclusive bumps subs 1.5%-4% based on quality + reputation +1.

### AI Direct-To-Streaming Releases
- Top-rated rivals (★3+) with own streaming services occasionally:
  - 15% release direct-to-streaming (premium tier only).
  - 10% hybrid 0-week (theatrical + streaming same day).
  - 15% hybrid with 4–16w window.
- Direct-to-streaming releases trigger sub bump (2.5%-7% scaled by critic + budget + marketing) + reputation +1-3.

### AI Tier Content Gating
- New helper `tierGatingFor()` in `aiLicenseMovies` — picks tier IDs based on:
  - Exclusive OR (recent + high-quality) → top tier only
  - High-quality OR recent → top 2 tiers
  - Decent (≥60 critic) → drop bottom tier
  - Otherwise → all tiers (default)
- Applied on every AI licensing event (sets `movieTierAccess`).

### Negotiation Counter-Offer Fix (License + Cinema)
- `counterLicenseOffer`: rebuilt logic anchored to fair value:
  - ≤110% fair → AI accepts.
  - 110-130% → AI counters at midpoint between fair*1.10 and player counter.
  - 130-160% → AI gives one final counter at fair*1.15.
  - >160% → walks immediately.
- `signCinemaDeal`: counter math anchored to mid-range fair (50% of band, was 40%); "years" auto-reduced when player aggression > 0.65.

### V30 PLAYER-OWNED CINEMAS — Customization Pass (May 10 — second follow-up)
After user feedback ("everything related to tiers/catalog/hierarchy + own cinemas page customization is downgrade-prone — this is about adding, not deleting"):
- **Audit complete**: streaming pages (954/180/217 lines) are byte-identical to original V30. Marketing only got the Manager toggle additively. Only `cinemas.tsx` was rewritten; restored the missing `modalHint` text in chain-deal modal ("Higher % = more revenue but harder to sign…").
- **Owned cinema customization** added on top:
  - **Rename** any cinema (text input + SAVE)
  - **Premium Amenities** (3 togglable):
    - IMAX Screen — $30M install / $0.4M wk / +25% revenue
    - Luxury Recliners — $15M install / $0.2M wk / +12% revenue
    - Premium Snacks — $5M install / $0.1M wk / +8% revenue
    - Removing refunds 30%
  - **Lifetime P&L** per cinema (Revenue / Opex / Profit) shown in edit modal & summary line on row
  - **Amenity chips** rendered inline on each cinema row (IMAX / RECLINER / PREM SNACKS badges)
  - **Scheduled runs** list inside edit modal with per-run unschedule
  - Cumulative amenity multipliers stack (1.25 × 1.12 × 1.08 = +51% revenue all three)
  - Gear icon (cog) opens edit modal; bulldozer icon stays for demolish
After user clarification, added a **completely separate mechanic** distinct from chain-deals:
- **Bulk-build owned cinemas** (cinemas tab → "My Cinemas") — keyboard input per region × size grid (Small / Medium / Large / Mega), shows total cost vs cash, single "BUILD" CTA constructs all in one transaction.
- 4 sizes (`OWNED_CINEMA_SPECS` in sim.ts):
  - Small (2 screens): $20M build, $0.5M/wk opex
  - Medium (6 screens): $50M build, $1.2M/wk opex
  - Large (12 screens): $100M build, $2.5M/wk opex
  - Mega (20 screens): $180M build, $4.5M/wk opex
- Auto-generated names per region (`Liberty Multiplex 73`, `Nordic Megaplex 96`, `Sakura Imperial 12`, …).
- **Bulk-schedule movies into owned cinemas** — multi-select movies × multi-select cinemas → one start week → auto-runs each scheduled film for N weeks; release-window guard enforced.
- **Weekly tick** (`tickOwnedCinemas`): deducts opex, advances current runs, auto-starts due scheduled runs, accrues 100% of cinema-side share to player cash.
- **Demolish** (bulldozer icon): refunds 30% of build cost.
- Tab badge shows total owned-cinema count.

### V30 Marketing Tile on Dashboard
Direct shortcut from dashboard → most recently created in-production movie's marketing page (with sublabel showing "{N} in production · {N} on auto"). Marketing page itself unchanged — full channel allocator + Manager toggle preserved.

## Files Modified
- `/app/frontend/src/game/types.ts` — Added `marketingAuto?: boolean` on Movie; `CinemaProposal`, `CinemaSchedule`; `cinemaProposals?[]`, `cinemaCalendar?[]` on GameState.
- `/app/frontend/src/game/sim.ts` — Counter-offer logic fixes; AI-to-AI licensing rewrite; AI release strategies; Marketing Manager + Cinema Manager + Bulk + Schedule functions; tickWeek hooks.
- `/app/frontend/src/game/state.tsx` — Exposed all new sim functions through GameContext.
- `/app/frontend/app/cinemas.tsx` — Full rewrite: 4-tab UI (Deals / Manager / Bulk / Calendar) + schedule modal.
- `/app/frontend/app/marketing/[movieId].tsx` — Added Marketing Manager toggle card + auto-allocation hook.
- `/app/frontend/app/franchise/[id].tsx` — Stats overflow fix (horizontal ScrollView).
- `/app/frontend/metro.config.js` — Restricted watcher to `src`/`app`/`assets` (container watcher limits).
- `/app/frontend/package.json` — Added `serve` dep + `start: serve dist -l 3000 -s` (static-export workflow).

## Backlog / Future Iterations
- **P1**: Pre-license rival's future releases UI (logic exists via `bulkLicenseDeals.queuedMovies`; needs cinemas-page surface).
- **P1**: Cinema Calendar visual week grid (currently a per-movie list — could be a Y-axis week-grid of all releases by chain).
- **P2**: Marketing Manager bulk apply across all in-production movies via a single dashboard tile.
- **P2**: Cinema Manager could rank chains by ROI vs reputation.
- **P2**: Tier-gating heuristic exposure to player on `streaming/[id]` page (show which of player's licensed-in titles are gated).

## Test Credentials
N/A — no auth in this game; all state in AsyncStorage. See `/app/memory/test_credentials.md` if any service auth is added later.
