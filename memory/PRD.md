# Cinema Tycoon — Round 4 Refinement (Hybrid + Bulk Tier Hierarchy)

## Round 4 Fixes (the 6 items from PDF)

### 1. Bulk Licensing modal (rivals.tsx)
- Wrapped both modals (`bulkRivalId` future-releases + `pickRivalId` catalog pack) in `SafeAreaView` + `ScrollView` with `keyboardShouldPersistTaps="handled"` — services are no longer hidden by status bar / overflow.
- Added **Tier Hierarchy** picker section in both modals: All Tiers preset · ladder presets ("Premium+", "Ultimate+", etc., auto-derived from price ladder) · individual tier toggles.
- Selected `tierIds` now plumb through `proposeBulkCatalogLicense` → `BulkCatalogOffer.tierIds` → applied to every film added under that deal (existing + future releases queued via bulk window).

### 2. Marketing Plans on My Studio (dashboard.tsx + app/marketing/index.tsx)
- New **"Marketing Plans"** button in dashboard with sublabel showing in-production count.
- New `/marketing` index page lists every in-production owned movie with a budget-progress bar and **PLAN / EDIT** CTA → routes to the per-movie marketing editor.
- Footer shows last 6 released films (read-only chronicle).

### 3. Crossover from External Franchise (create-movie.tsx)
- The "Pick YOUR Base Franchise" picker is now visually dominant: 3px magenta border, lighter magenta tint, hand-pointing icon, "👇 PICK YOUR BASE FRANCHISE" title, full-bleed chip cards with star icon and franchise stats (popularity + film count).

### 4. Individual License Tier Hierarchy (movie/[id].tsx)
- Replaced the lone "Top-only" preset with the full **All Tiers / Tier+** ladder presets in the Add-to-streaming modal.

### 5. Streaming Hub Licensed Tier Edit (streaming/[id].tsx)
- The licensed-row "Edit Tiers" button is now a dedicated magenta button (with `layers-edit` icon) sitting next to the cyan "+3y" renew button — no longer hidden inline as small grey text.

### 6. Hybrid Release: Same Customization + BO Penalty + Sub Boost (create-movie.tsx + sim.ts)
- Create-Movie: Hybrid now opens the SAME panel as streaming-exclusive — service picker, tier-hierarchy presets + custom toggles, **plus** a theatrical-window selector (8 / 12 / 16 / 24 weeks).
- Sim:
  - **Box-office penalty**: Hybrid opening weekend BO is multiplied by 0.78 (~22% penalty — audience splits, less FOMO).
  - **Fatigue boost**: +22 fatigue points stamped on hybrid films at release (industry burnout signal).
  - **Sub boost on streaming arrival**: bumped from +1.5%/+~2.25% to **+3.5% base, scaling up to +6%** of subscriber base for blockbusters; news log updated to reflect "launch buzz & cross-promotion".

## Plumbing changes (under-the-hood)
- `BulkCatalogOffer.tierIds?: string[]` and `BulkLicenseDeal.tierIds?: string[]` (types.ts).
- `proposeBulkCatalogLicense` accepts and persists `tierIds`.
- All 3 acceptance branches (`catalog`, `future_releases`, `franchise_bulk`) now seed `service.movieTierAccess` and stamp `licensedMovies[i].tierIds` for added films.
- `tickWeek` queued-bulk delivery loop applies the deal-wide tierIds to each auto-added film as its window closes.

## Status
- TypeScript: 0 errors (`tsc --noEmit`)
- Web bundle: compiles
- Expo native bundle: compiles (Metro running)
- All changes are surgical — no refactors, no behavior changes outside the 6 reported items.
