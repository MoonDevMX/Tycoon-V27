# Cinema Tycoon — Round 7 Bug Fixes (5 items)

## Round 7 Fixes

### 1. Bulk quick-add streaming — was adding nothing + no tier hierarchy
**Root cause**: `stateRef.current` doesn't update synchronously inside React state updates. Tight loops in the quick-add UI (e.g., "+ ALL" or "Y2024 (5)") were reading the same stale state on every iteration → only the LAST `setStateInner` call won, so just 1 movie persisted. **Fix**: `addMovieToStreaming` wrapper in `state.tsx` now writes `stateRef.current = r.state;` synchronously before persist, so loops see the latest state and pile up properly.

**Plus**: New TIER HIERARCHY chip row above the quick-add buttons (`All Tiers`, `Premium+`, `Ultimate+` ladder presets). Selected tier set is applied to every quick-add button below — so you can bulk-add to specific tiers in one shot.

### 2. Hybrid release window: added 0w (Day-1)
The hybrid window picker now offers `Day-1 / 8w / 12w / 16w / 24w`. "Day-1" sends the film to streaming on the same day as theatrical (full hybrid penalty, full sub boost).

### 3. Streaming Bid Wars panel was a dead end
- Was showing only 4 hot titles with "+N more" text (no link). Now toggles **▼ Show all N hot titles** to expand.
- Was routing to `/streaming/{id}` (catalog browse) on click — didn't open negotiation.
- **New flow**: click → `router.push({ pathname: '/streaming/[id]', params: { id, licenseMovieId: movieId } })`.
- Service detail (`/streaming/[id]`) now reads `licenseMovieId` and **auto-opens the license negotiation modal** for that title (with default tiers and 3-year term pre-set). CTA on each row changed from "License →" to "Negotiate →".

### 4. Franchise page (own franchise): 2 new buttons under "Streaming Plays"
- **"Add Franchise to My Streaming"** — opens an inline modal with a service picker, tier-hierarchy chips (All / Tier+ ladder / custom toggles), and a confirm button that bulk-adds every released franchise film to the chosen service in chosen tiers (uses the fixed sync-state path from #1).
- **"Offer to License (Streaming)"** — routes to `/external-ip?listFranchiseId={id}&category=streaming&openList=1`, which auto-opens the create-listing modal pre-set to streaming + this franchise + the existing exclusivity / sublicensable toggles.

### 5. Outbound IP licensing: streaming category added
- `IPCategory` extended: `'book' | 'video_game' | 'toy' | 'sports' | 'comic' | 'music' | 'streaming'`.
- `external-ip.tsx` and `offers.tsx` Cat label/icon maps include streaming with `play-circle` icon.
- `sim.ts.generateOutboundBid` has a new branch for `category === 'streaming'`: bidders are **rival studios that own a streaming service** (not external licensors). Fee scales with franchise/movie popularity × bidder reputation × exclusivity multiplier. Royalty range narrower (1.5–5.5%).
- `acceptOutboundBid` and the offers/external-ip UIs fall back to `state.rivals` lookup for the licensorId so streaming bidders display correctly.
- Bulk modals (rivals.tsx, franchise/[id].tsx) already had tier hierarchy from Round 4 — unchanged here.

## Validation
- `tsc --noEmit` → 0 errors
- Metro bundler: web + native compile

## Files
- `src/game/types.ts` — IPCategory
- `src/game/data.ts` — IP_NAME_POOL streaming entry
- `src/game/sim.ts` — generateOutboundBid streaming branch + acceptOutboundBid bidder fallback
- `src/game/state.tsx` — addMovieToStreaming sync ref fix
- `app/streaming.tsx` — Bid Wars expand toggle + correct route
- `app/streaming/[id].tsx` — auto-open license modal from query param + tier hierarchy chips for quick-add
- `app/create-movie.tsx` — Day-1 (0w) hybrid option
- `app/franchise/[id].tsx` — 2 new CTA buttons + streaming bulk-add modal
- `app/external-ip.tsx` — streaming category chip + auto-open from query params + rival bidder fallback
- `app/offers.tsx` — rival bidder fallback
- `memory/PRD.md` — this summary
