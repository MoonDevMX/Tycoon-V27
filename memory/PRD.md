# Cinema Tycoon — Round 5 (Owned Cinemas + UI Tone-Down)

## Round 5 Changes

### A. UI Color Pass (theme.ts)
- Page bg: `#3FB6D9` → `#3590AE` (muted teal — less retina burn).
- Pure white text `#FFFFFF` → soft white `#E8EEF2` everywhere via `T.text`.
- Neon accents desaturated by ~25–30%:
  - cyan `#3CCFE7` → `#2EAFC4`
  - green `#A6E22E` → `#86B72E`
  - pink `#E84A8C` → `#C24178`
  - magenta `#D952C9` → `#A847A0`
  - yellow `#F4D03F` → `#D4B638`
  - red, orange similarly toned.
- All Spanish strings I introduced in Round 4 reverted to English (marketing/index.tsx, create-movie.tsx, rivals.tsx).

### B. OWNED CINEMAS — Phase 1
**Build & operate cinemas in regions, program movies, set ticket+concession prices, sign rival film deals, weekly revenue.**

#### Types (types.ts)
- `OwnedCinema { id, studioId, name, region, tier, screens, seatsPerScreen, ticketPrice, popcornPrice, drinkPrice, reputation, scheduledMovieIds, licensedMovieIds, weeklyRevenueM, weeklyAttendance, totalRevenueM, upkeepCostPerWeekM, activeRivalDeals[] }`
- `CinemaTier = 'Boutique' | 'Multiplex' | 'IMAX'`
- `GameState.ownedCinemas?: OwnedCinema[]`

#### Data (data.ts)
- `CINEMA_TIER_CONFIGS` — fixed prefab tiers:
  - **Boutique**: $5M build, 3×80 seats, $0.04M/wk upkeep, default $14 ticket
  - **Multiplex**: $28M build, 12×160 seats, $0.28M/wk upkeep, default $12 ticket
  - **IMAX**: $95M build, 6×280 seats, $0.65M/wk upkeep, default $22 ticket
- `CINEMA_REGION_DEMAND` — per-region multiplier and price-sensitivity (Asia +20% demand, LatAm/Africa more price-sensitive).

#### Sim (sim.ts)
- `buildOwnedCinema({ name, region, tier })` — deducts cost, adds cinema, news log entry.
- `setCinemaPrices(id, { ticketPrice, popcornPrice, drinkPrice })` — pricing controls.
- `programOwnedCinemaMovies(id, scheduledIds[])` — schedule own/licensed films onto screens.
- `signRivalMovieDeal({ cinemaId, movieId, weeks })` — pay flat per-week fee to license a rival's released film for screening.
- `simulateOwnedCinemasWeek(state)` runs every `tickWeek`:
  - Iterates each owned cinema → for each scheduled film: compute attendance from (popularity × recency × price-sensitivity × region-demand × reputation), revenue = attendance × (ticket + 0.5×popcorn + 0.4×drink), subtract upkeep + per-week rival deal fees → add net to player.cash.
  - Reputation drift: high attendance bumps rep; idle/empty drops rep.
  - Rival deals expire when term passes; news log entry.

#### UI Screens
- `/my-cinemas` — list all owned cinemas with summary stats (count, last-week revenue, lifetime). Empty-state CTA. FAB "BUILD NEW CINEMA".
- `/my-cinemas/build` — choose tier card (Boutique/Multiplex/IMAX with descriptions, costs, seats, upkeep) + region chip + name input. Shows cash check.
- `/my-cinemas/[id]` — 3-tab detail:
  - **PROGRAM**: tap films to add/remove from schedule (own films + licensed rivals).
  - **PRICING**: edit ticket/popcorn/drink with current rates shown; tip about region price-sensitivity.
  - **RIVAL DEALS**: list active deals + browse rival films to license, modal with week selector + per-week fee quote.

#### State (state.tsx)
- New context functions: `buildOwnedCinema`, `setCinemaPrices`, `programOwnedCinemaMovies`, `signRivalMovieDeal`.

#### Dashboard
- New "My Cinemas" GreyButton → `/my-cinemas` with sublabel showing count + last-week revenue.

## Phase 2 (deferred, per user agreement)
- Ad / event campaigns per cinema (premieres, midnight shows, special showings).
- Discounts & combos (popcorn + drink bundles).
- Merch shop with SKUs (T-shirts, posters, collectibles).
- Regional demand curves (more granular: city level, holiday spikes).
- Special events (festival nights, anniversary screenings).

## Validation
- `tsc --noEmit` → 0 errors.
- Metro bundler compiles web + native.
