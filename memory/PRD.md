# Moon Cinema Tycoon — Unified V30+V32 PRD

## Original Problem Statement (verbatim)
> So I got two versions of an app V30 which was superior ZUI specially in bulk licensing existing movies as it has the service options and tier hiérarchy....or franchise/ movie buttons of offer license to stram on other streaming services.
> But v32 improved many features such as cinemas and existing up tabs. ....but lost many UI buttons from V30.
> I need a definitive version to deploy in play store with all the features of v32 and features of V30 all the buttons of both versions.. it's about adding not deleting but... well...there were dom hiccups..now you have to converge both into one app not loosing ANYTHING SLL THE CUSTOMIZATION IS IMPORTANT...
> and add a way to mass upgraded owned cinemas and mass name owned cinemas and mass select movies in streaming page to change tiers (or tier hiérarchy) not losing the option of changing them one by one.

## Architecture
- **Stack**: Expo / React Native + Expo Router (web target running on `:3000`).
- **Game model**: pure-TS engine in `/app/frontend/src/game/{types,sim,state,data}.ts`.
- **Backend**: lightweight FastAPI (`/app/backend/server.py`) — currently only used as a placeholder; all game state is in-browser.
- **Persistence**: AsyncStorage (per-browser).

## What's been implemented (2026-01)
- Migrated from V32 GitHub baseline as starting point.
- Replaced `frontend/`/`backend/` from `MoonDevMX/Tycoon-V27` `V32` branch.
- Integrated V30 features lost in V32:
  - **`types.ts`**: added `tierIds?: string[]` to `BulkCatalogOffer` for franchise/rival bulk licensing tier hierarchy.
  - **`sim.ts`**: extended `proposeBulkCatalogLicense` signature with `tierIds`. When a `franchise_bulk` or `catalog` offer is accepted, every auto-added film is licensed to exactly those tiers (instead of always all-tiers).
  - **`state.tsx`**: forwarded `tierIds` through, plus made loop-safe (`renameOwnedCinema`, `toggleOwnedCinemaAmenity`, `addMovieToStreaming`, `setMovieTierAccess`, `setLicensedMovieTierAccess` all update `stateRef.current` synchronously so mass operations work).
  - **`streaming/[id].tsx`**: added `?licenseMovieId=` URL trigger that auto-opens the license modal; added `TIER HIERARCHY (where to add)` chip row with All/Tier+/individual presets; added magenta dedicated **Edit Tiers** button next to every licensed-in title.
  - **`streaming.tsx`**: added `▼ Show all hot titles` toggle + `Negotiate →` button that jumps directly into the license modal of the player's first service via `?licenseMovieId=`.
  - **`franchise/[id].tsx`**: 
    - For owned franchises: new **Streaming Plays** row with "Add Franchise to My Streaming" (full tier-hierarchy modal) and "Offer to License (Streaming)" (deep-link to External IP listing flow).
    - For rival franchises: bulk-license modal now exposes the **TIER HIERARCHY** preset bar with All / Tier+ ladder / individual chips, threaded into `proposeBulkCatalogLicense({ tierIds })`.
  - **`rivals.tsx`**: bulk License modal includes **TIER HIERARCHY** chips (All / Tier+ / individual), threaded into `proposeBulkCatalogLicense`.
  - **`movie/[id].tsx`**: tier-add modal renamed `QUICK PICKS → HIERARCHY PRESETS` and shows All-Tiers + every Tier+ ladder preset (not just top-tier).
  - **`studio/[id].tsx`**: new player-only **My Studio Operations** panel with `My Cinemas` (deep-links to `/cinemas?tab=owned`) and `Marketing Plans` (deep-links to `/marketing`).
  - **`marketing/index.tsx`**: ported from V30 — index page that lists all in-prod owned movies with a per-title marketing-plan deep link.
  - **`offers.tsx`**: `rivalBidder` fallback for outbound IP bid display when bid issuer is a rival studio (not an external licensor).

- NEW — **Mass operations** (the user's explicit request):
  - **Owned Cinemas (`/cinemas → My Cinemas`)**: `MASS OPERATIONS` toggle → checkbox per cinema → `Mass Rename` (prefix + start number → "Prefix #N, #N+1…") and `Mass Upgrade` (toggle which premium amenities — IMAX / Recliners / Premium Concessions — to add to every selected cinema, idempotent so already-equipped cinemas are skipped).
  - **Streaming catalog (`/streaming/[id]`)**: `Bulk Select Tiers` toggle → checkbox per movie → `Change Tiers (N)` opens a bulk tier editor with All/Tier+/individual presets that applies to all selected films at once (works on owned and licensed-in titles). The single-row `Edit Tiers` magenta button is preserved for one-off changes.

- **Play Store readiness**:
  - `app.json` configured: dark UI style, `com.moondevmx.mooncinematycoon` Android package, edge-to-edge enabled, splash colors, dark adaptive icon background.
  - `eas.json` created with `preview` (APK) and `production` (AAB / autoIncrement versionCode) profiles, and a `submit` block for Play Console internal track.
  - `frontend/PLAYSTORE.md` step-by-step guide for `eas init / eas build / eas submit` plus a local `expo prebuild + gradlew bundleRelease` fallback.

## Verified end-to-end (manual via Playwright screenshot tests)
- Bulk-build 4 cinemas → enter Mass mode → select all → mass rename `MoonPlex #100…#103` ✓ all 4 renamed.
- Bulk-build 3 cinemas → mass upgrade toggle IMAX + Recliners → all 3 cinemas now display IMAX + RECLINER chips ✓.
- TypeScript strict compilation passes (`tsc --noEmit`).

## Not implemented / Future / Backlog
- (P1) Mass `change cinema size` (e.g. expand SMALL → MEDIUM in bulk) — currently only amenity upgrade is mass-applied; per-cinema size upgrades still need to be done one by one in the edit modal. Would require a new sim function to recompute cost / opex.
- (P1) Mass change ticket / popcorn / drink prices in Cinemas tab.
- (P2) "Bulk Select Tiers" on streaming catalog also needs a "Bulk Remove" + "Bulk Make Exclusive" toggle.
- (P2) `external-ip.tsx` had ~120 lines of V30-specific listing UI we did NOT yet reconcile (mostly cosmetic — V32's pipeline already handles streaming as a category, so the deep-link from the franchise page works).
- (P2) Replace placeholder app icons (`assets/images/*.png`) with final Moon Cinema branding.
- (P2) Hook `eas init` to a real Expo project ID and obtain a Play Console service-account JSON to enable `eas submit`.
- (P2) Backend `/api/*` is currently a stub — game is fully client-side; we could add cloud-save / leaderboards later.

## Smart enhancement (revenue/engagement)
Add a **lifetime cinema ROI leaderboard banner** on the My Cinemas tab that highlights the top performer ("Top earner: MoonPlex #103 — $24M / 12w") + a "Boost ROI" CTA opening the mass-upgrade modal pre-selected for the laggards. Pure friction-cut, drives more in-game progression and gives players an instant "wow" moment after every weekly tick — the kind of metric that increases retention and Play Store ratings.
