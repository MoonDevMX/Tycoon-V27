# Moon Cinema Tycoon — Play Store Build Guide

This is a unified version that **merges every feature of V30 and V32** plus new mass-operations on owned cinemas and streaming catalogs.

## What's included (V30 + V32 unified)

- **All V32 improvements**: redesigned `Cinemas` tab with **Owned Cinemas** (Boutique → Mega), premium amenities (IMAX, Recliners, Premium Concessions), Cinema Manager (AI proposals), Cinema Calendar, expanded Talent flow, Marketing Manager auto-allocation, license-IP spin-offs (book / game / toy / comic / music / streaming series).
- **All V30 buttons restored**:
  - Streaming detail: `TIER HIERARCHY (where to add)` chips (All / Tier+ ladder / individual) for catalog adds.
  - Streaming detail: dedicated magenta **Edit Tiers** button on every licensed-in title.
  - Streaming hub: `▼ Show all hot titles` toggle and `Negotiate →` jumps directly into license modal via `?licenseMovieId=`.
  - Franchise detail (owned): `Streaming Plays` row with `Add Franchise to My Streaming` (full tier-hierarchy modal) and `Offer to License (Streaming)`.
  - Franchise detail (rival): bulk-license modal now includes `TIER HIERARCHY` selectors.
  - Rivals → Bulk License: includes `TIER HIERARCHY (which tiers stream these films)` chips.
  - Movie detail: tier add modal uses `HIERARCHY PRESETS` (All Tiers + every Tier+ ladder) instead of just top-tier preset.
  - Studio (player): `My Studio Operations` panel with deep-links to `My Cinemas` and `Marketing Plans`.
  - Marketing index page (lists all in-prod movies).

## NEW — Mass operations

### Owned Cinemas (Cinemas → My Cinemas tab)
- **MASS OPERATIONS** button toggles selection mode (checkboxes appear on every cinema row).
- **Mass Rename**: pick a prefix and start number; selected cinemas become `Prefix #N, #N+1, …` in build order per region.
- **Mass Upgrade**: toggle which premium amenities to apply (IMAX / Recliners / Premium Concessions). Cinemas that already have an amenity are skipped (no double-charge).

### Streaming Catalog (Streaming → service detail)
- **Bulk Select Tiers** button enters multi-select mode on the Catalog list.
- Tap any owned/licensed movie row to select it (checkbox + magenta border).
- **Change Tiers (N)** button opens the bulk tier editor → pick tier hierarchy (All / Tier+ ladder / custom) → apply to every selected title (works on both owned and licensed-in films).

### Tier Hierarchy in Bulk Licensing Pipeline (V30)
- `proposeBulkCatalogLicense` now accepts a `tierIds` parameter that flows through to `acceptBulkCatalogOffer` / `counterBulkCatalogOffer` and is stored on the `BulkCatalogOffer` so when a deal closes (with a rival or franchise bulk), every auto-added film is licensed-in on exactly those tiers.

## Run locally

```bash
cd /app/frontend
yarn install
yarn dev          # http://localhost:3000 (web preview)
yarn android      # native dev build on a connected device (requires Android SDK)
```

## Build for Google Play

You'll publish via **EAS Build** (Expo Application Services). It compiles a signed Android App Bundle (.aab) in the cloud, ready for Play Console upload.

### One-time setup

1. Install EAS CLI:
   ```bash
   yarn global add eas-cli
   eas login         # uses your Expo account (free tier covers AAB builds)
   ```

2. Bind this project to your Expo account (run once inside `/app/frontend`):
   ```bash
   eas init
   ```
   This writes `extra.eas.projectId` into `app.json`.

3. Update the unique app identifier if you want your own (defaults are already set):
   - `app.json` → `expo.android.package` (currently `com.moondevmx.mooncinematycoon`).
   - Bump `expo.android.versionCode` for every Play upload (`eas.json`'s `production.autoIncrement` does this automatically).

### Build a signed Android App Bundle (.aab)

```bash
cd /app/frontend
eas build --platform android --profile production
```

EAS will:
- generate / reuse an upload keystore (managed credentials);
- produce a `.aab` file you can download from the Expo dashboard or via `eas build:list`.

### Internal testing build (.apk for sideloading)

```bash
eas build --platform android --profile preview
```

### Submit to Play Console

1. Download a Service Account JSON from Play Console (Settings → API access → Create new service account, grant *Release manager* role) and save it at `/app/frontend/play-service-account.json` (already referenced from `eas.json`).
2. Run:
   ```bash
   eas submit --platform android --latest --profile production
   ```
   or upload the `.aab` manually in Play Console → *Internal testing* → Create new release.

### Local AAB build (no EAS, advanced)

If you prefer to build locally:
```bash
cd /app/frontend
npx expo prebuild --platform android --clean
cd android
./gradlew bundleRelease
# Output: android/app/build/outputs/bundle/release/app-release.aab
```
You'll need to manage your own keystore; the EAS path is strongly recommended.

## Branding to-do before submission

- Replace `assets/images/icon.png`, `adaptive-icon.png`, `splash-icon.png`, `favicon.png` with the final Moon Cinema artwork (1024×1024 master).
- Fill out the Play Console listing (title, short / long description, screenshots, content rating, privacy policy URL).
