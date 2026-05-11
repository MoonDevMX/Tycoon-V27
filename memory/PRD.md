# Moon Cinema Tycoon — Unified V30+V32 PRD (iteration 2)

## Original Problem Statement (verbatim)
> Two app versions V30/V32 to converge into one Play Store ready build. V30 had better bulk-licensing UX (service options, tier hierarchy, "offer license to other streaming"). V32 has redesigned cinemas, expanded tabs. Must add NOTHING is deleted, all customization preserved. NEW: mass upgrade / mass rename owned cinemas; mass-select streaming movies to change tiers (without losing one-by-one).

### Round-2 feedback (this iteration addresses):
1. Bulk-licensing modal cropped on mobile.
2. Talent pool filter chips cramped / cut.
3. "Offer to License (Streaming)" should target RIVAL streaming services, not external IP.
4. Mass-tap is impractical with 1000 cinemas — need keyboard/slider input ("upgrade 50 cinemas").
5. Need a blanket cinema supplier deal (rival routes all theatrical releases into player cinemas).
6. Rival streaming services use all-tiers only; films should appear in multiple services.

## Architecture
- Expo + Expo Router (web target on port 3000, native build via EAS).
- Pure-TS game engine in `frontend/src/game/{types,sim,state,data}.ts`.
- AsyncStorage persistence; FastAPI backend is a placeholder.

## What's been implemented
### Iteration 1 — V30/V32 merge
- Migrated V32 baseline into `/app`.
- Restored all V30 buttons: `?licenseMovieId=` deep-link to streaming detail, tier-hierarchy chips in catalog-add (`All / Tier+ / individual`), magenta `Edit Tiers` per licensed-in row, "Streaming Plays" on owned franchise, tier hierarchy in rival bulk-license modal, `HIERARCHY PRESETS` in movie tier-add, "My Studio Operations" panel, marketing index page, `rivalBidder` fallback in offers.
- Extended `BulkCatalogOffer.tierIds` through proposal→accept pipeline.
- Mass operations (initial): toggleable PICK MODE → checkboxes → mass rename (prefix+number) + mass upgrade (amenities).

### Iteration 2 — Round-2 fixes
- **Talent filters**: replaced cramped horizontal FlatList chips with `flexWrap` View so all chips render on visible rows (no more cropping). Increased chip min-height for tap.
- **`streaming/[id]` license modal**: added `maxHeight: 92%` + inner `ScrollView` so big modal content scrolls on mobile.
- **`franchise/[id]` Offer**: replaced "Offer to License (Streaming)" external-IP deep-link with a proper `Offer to Rivals' Streaming` modal that picks a RIVAL streaming service, sets price + years, and uses the bulk-catalog pipeline. `proposeBulkCatalogLicense` is now direction-aware (player can be SELLER); `finalizeBulkCatalog` derives buyer from streaming-service ownership.
- **Mass operations redesigned** in `/cinemas → My Cinemas`:
  - `BULK SCHEDULE | SUPPLIER DEAL | QUICK BULK | PICK MODE` action row.
  - **QUICK BULK (by quantity)**: numeric input + presets (10/25/50/100/500/ALL) + region filter + size filter → applies upgrade or rename to first N matching cinemas, no per-cinema tapping required. Filter skips already-upgraded cinemas to avoid double-charge.
  - **PICK MODE** kept for cherry-picking (renamed from `MASS OPERATIONS`).
- **Cinema Supplier Deal** (`SUPPLIER DEAL` button): new `CinemaSupplierDeal` type + sim functions (`quoteCinemaSupplierDeal`, `signCinemaSupplierDeal`, `cancelCinemaSupplierDeal`, weekly `tickCinemaSupplierDeals`). A rival studio agrees to route ALL their traditional/hybrid theatrical releases into the player's owned-cinema network for N years; player pays upfront fee, earns kickback per routed film + revenue-share. Active deals listed on the My Cinemas top bar.
- **Rival streaming AI**:
  - Seeding now distributes catalog films across tiers (newer/acclaimed → premium tier only; mid → top-two; older → all tiers).
  - 15% chance per released film to also appear in 1–2 OTHER rival services as a licensed-in (non-exclusive) entry — so films legitimately live in multiple catalogs.
- **State setters** (`renameOwnedCinema`, `toggleOwnedCinemaAmenity`, `addMovieToStreaming`, `setMovieTierAccess`, `setLicensedMovieTierAccess`) now update `stateRef.current` synchronously so bulk loops work in a single render pass.

## Verified end-to-end (Playwright at 412×900 phone size)
- Talent filters render with no cropping; expand to all extra filters works.
- Quick Bulk modal: quantity presets, region/size filters, eligible-cinema preview, apply works.
- Supplier Deal modal: all fields visible on mobile, sign deal succeeds, summary card appears.
- TS strict compile (`tsc --noEmit`) passes.

## Backlog / Future
- (P1) Connect supplier-deal revenue routing to actual cinema scheduling sim (currently uses a synthetic 2% slice of expected BO routed via player cinemas — close enough for MVP).
- (P1) Mass change cinema SIZE (e.g. SMALL → MEDIUM in bulk) — sim function needs cost-delta + opex-delta recompute.
- (P2) Bulk Remove / Bulk Make Exclusive on the streaming Catalog multi-select bar.
- (P2) Outbound franchise offer to rival streaming: sim AI counter logic still uses inbound assumptions; AI counters work via the fair-value math but UI for tracking outbound counters lives only in `/offers`.
- (P2) Replace placeholder app icons in `frontend/assets/images/*` with final Moon Cinema artwork.
- (P2) Run `eas init` + `eas build --platform android --profile production` for first Play Store AAB.

## Smart enhancement
Add a **"Top Earner" leaderboard banner** on My Cinemas with a one-tap "Boost the laggards" CTA that pre-fills the Quick Bulk modal with the bottom-performing cinemas pre-selected for upgrade — turns the new bulk tools into a recurring weekly ritual & natural retention loop.
