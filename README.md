<div align="center">
  <img src="frontend/public/logo.png" alt="FloodGuard logo" width="64" height="64" />
  <h1>Assam Flood Guard</h1>
  <p>
    <strong>Your shield against rising waters — six-hour flood probability intelligence across 180 revenue circles in Assam's Brahmaputra and Barak river basins.</strong>
  </p>
  <p>
    <a href="backend/tests/"><img src="https://img.shields.io/badge/pytest-332%20passed%2C%2027%20skipped-0d9488?style=flat-square" alt="Backend pytest: 332 passed, 27 skipped" /></a>
    <a href="frontend/src/"><img src="https://img.shields.io/badge/vitest-16%20passed-0284c7?style=flat-square" alt="Frontend vitest: 16 passed" /></a>
    <a href="backend/requirements.txt"><img src="https://img.shields.io/badge/python-3.11-2563eb?style=flat-square" alt="Python 3.11" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569?style=flat-square" alt="MIT License" /></a>
  </p>
</div>

<p align="center">
  <img src="assets/readme/hero-banner.svg" alt="FloodGuard UI preview showing the frosted navbar, split hero with rolling headline, WebGL1 FlashlightTextReveal brand lockup, live status dock, and dual-color 3D cube loader emblem" width="100%" />
</p>

> [!NOTE]
> **Project Status:** Smart India Hackathon (SIH) 2026 prototype, actively developed on `ui-redesign`. The backend runs `HydrologicalBaselineModel` (`baseline-v1` / `PREDICTION_MODE=baseline`) with PostgreSQL persistence and Open-Meteo ingestion; the frontend runs a MapLibre GL + React 19 interface with strict zero-fabrication boundaries. Licensed under the [MIT License](LICENSE).

---

## Why Flood Guard

Conventional monsoon advisories in Assam typically arrive at district scale on 24–48 hour cycles. Flood Guard narrows that window and footprint without inventing missing telemetry:

- **Revenue-circle granularity:** Tracks **180 canonical micro-regions** across 35 Assam districts rather than coarse district-wide averages.
- **Zero browser-side risk fabrication:** Only the FastAPI backend classifies `risk_level` and computes `flood_probability`. Circles lacking a persisted forecast render as neutral `NO_DATA` (never coerced to `LOW`), and stale predictions mark `EXPIRED` against server `Date` headers.
- **Interactive geospatial map:** Uses MapLibre GL with **OpenStreetMap raster tiles** (no API key required), tier-distinct marker shapes (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`, `NO_DATA`, `EXPIRED`), a bottom severity legend, and an accessible list fallback—requiring no Mapbox or Leaflet setup.
- **Graceful degradation:** The backend boots even without `DATABASE_URL` (`/api/v1/health` stays `200 OK`), isolates per-region provider failures, and the frontend retains the last valid snapshot if a background refresh fails.

---

## Quickstart

### Prerequisites

- **Python:** `3.11.x`
- **Node.js:** `18+`
- **Database (optional for liveness; required for persisted regions/predictions):** PostgreSQL (e.g., Supabase)

### 1. Start the Backend (`http://127.0.0.1:8000`)

```powershell
git clone https://github.com/Dhruv2541/v2-sih_2026_flood_guard.git
cd v2-sih_2026_flood_guard

py -3.11 -m venv backend/.venv
.\backend\.venv\Scripts\Activate.ps1      # Linux/macOS: source backend/.venv/bin/activate
pip install --upgrade pip
pip install -r backend/requirements.txt

copy backend\.env.example backend\.env    # Linux/macOS: cp backend/.env.example backend/.env
uvicorn app.main:app --app-dir backend --reload --port 8000
```

Verify the API is live (works independently of database configuration):

```bash
curl http://127.0.0.1:8000/api/v1/health
# {"status":"ok"}
```

When `DATABASE_URL` is configured, initialize the schema and inspect a region prediction:

```powershell
python -m app.database.init_db            # Run inside backend/ with .venv active
curl http://127.0.0.1:8000/api/v1/predictions/18-300-00101
```

```json
{
  "region_id": "18-300-00101",
  "generated_at": "2026-10-06T10:00:00Z",
  "forecast_valid_until": "2026-10-06T16:00:00Z",
  "flood_probability": 0.684,
  "risk_level": "HIGH",
  "model_version": "baseline-v1"
}
```

Interactive API docs are available at `http://127.0.0.1:8000/docs` and `http://127.0.0.1:8000/redoc`.

### 2. Start the Frontend (`http://localhost:3000`)

In a second terminal:

```powershell
cd frontend
npm install
copy .env.example .env                    # Linux/macOS: cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:8000 (or your deployed Render API URL)
npm run dev
```

- `npm run dev` binds to `localhost` on port `3000`. Use `npm run dev:lan` only on trusted networks for device testing.
- In development (`npm run dev`), append `?state=all` to preview labelled UI state fixtures (`StatePreview.tsx`); this debug route is compiled out of production builds.

---

## Latest UI & Platform Architecture

<p align="center">
  <img src="assets/readme/feature-grid.svg" alt="Overview of the latest FloodGuard UI/UX capabilities: wordmark splash and frosted navbar, split hero with FlashlightTextReveal, MapLibre GL risk map with OpenStreetMap tiles, and dual-color 3D cube MapLoader" width="100%" />
</p>

### Frontend (`frontend/`)

Built with **React 19**, **Vite 6**, **Tailwind CSS v4**, **MapLibre GL 6.23**, **Motion** (`LazyMotion` with `domMax`), and self-hosted `@fontsource-variable` fonts (`Inter`, `Space Grotesk`, `JetBrains Mono`) using OKLCH Oceanic Blue & Glacier Slate tokens:

- **Wordmark splash & frosted navigation (`FloodGuardSplash.tsx`, `Navbar.tsx`):** Skippable entry splash displaying `FloodGuard.` and *"Your shield against rising waters."* that lands inside the navbar logo (reduced-motion safe, plays on all screen sizes), paired with a transparent-to-frosted sticky bar, underline-sweep links, sheen CTAs, and mobile bottom navigation.
- **Split hero & spotlight reveal (`PublicRiskHero.tsx`, `FlashlightTextReveal.tsx`):** Pairs a CSS-only diagonal window-light beam, eyebrow hairline rule, and 3-line display headline with instant circle search (`Ctrl K` / geolocation), a theme-aware WebGL1 `FlashlightTextReveal` stage illuminating **`FloodGuard.`** + **`Assam Flood Intelligence`** (with a non-WebGL gradient fallback and subtle `Move cursor to illuminate` cue), and a bottom live status dock.
- **MapLibre GL risk map (`AssamMap.tsx`):** Renders **OpenStreetMap raster tiles** (zero API key required, worker emitted via Vite `?url` + `maplibregl.setWorkerUrl`) with 180 circle centroids, distinct geometric marker shapes (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`, `EXPIRED`, `NO_DATA`), `Live telemetry` bar, search/location/reset/list toolbar, bottom `Risk severity` legend, pitched camera entrance, nearest-marker tap selection (`pickNearestFeature`), hover tooltips, and a searchable list fallback.
- **Dual-color 3D isometric map loader (`MapLoader.tsx`):** Replaces plain loading text with an accessible 8-cube 3D isometric loader pairing **Oceanic Blue** (`--accent`) and **Warm Amber/Coral** (`--risk-high`), displayed during both `Suspense` chunk loading and backend prediction sync (`dataState === 'LOADING'`) with an 8-second cold-start caption (`Waking server, please wait…`).
- **Progressive scroll reveals & spring motion (`BasinOverviewSections.tsx`, `ActionCards.tsx`):** Reuses `useProgressiveReveal` (visible by default until `IntersectionObserver` confirms off-screen, with a `2000ms` failsafe and reduced-motion override) with subtle `0.96 → 1.0` scale reveals and spring hover lifts via `motion/react-m`.
- **Freshness, polling & theme resilience:** Derives forecast `current` vs `expired` state and the validity progress ring from server `Date` headers (`deriveFreshness`, `estimateServerNow`), refreshes visible tabs every 5 minutes with exponential backoff (up to 30 min) on failures, surfaces database health status (`GET /api/v1/health/db`), and supports system light/dark themes with zero-flash bootstrap and View Transitions.

### Current Module Availability

| Surface | Status | Source / Behavior |
| :--- | :--- | :--- |
| **Overview & Search** (`/`) | Live | Joined `/api/v1/regions` + `/api/v1/predictions` |
| **Risk Map** (`/map`) | Live | MapLibre GL centroid map + searchable list fallback |
| **Prediction Briefing** (`/predictions`) | Live | Persisted probability, validity window, elevation & district peers |
| **How It Works** (`/methodology`) | Live | Pipeline documentation and data contracts |
| **Safety Guide** (Modal) | Live | Multilingual offline preparedness guidance & emergency contacts (`1070`) |
| **History, Impact, Simulation** | Pending backend | Explicitly rendered via `CanonicalUnavailableView` (no fabricated data) |
| **Alerts** (`/alerts`) | Dev-only preview | Guarded behind `import.meta.env.DEV` until a broadcast API exists |

### Backend (`backend/`)

5-tier decoupled FastAPI service (`backend/app/main.py`):

1. **Sensor Ingestion (`app/data/providers/`):** Queries Open-Meteo rainfall, temperature, and humidity telemetry via `open_meteo.py`.
2. **Orchestration (`app/jobs/` & `app/services/live_cycle.py`):** Runs scheduled `APScheduler` cycles (`SCHEDULER_ENABLED`), isolating single-region provider failures.
3. **Persistence (`app/database/`):** PostgreSQL (Supabase) via SQLAlchemy 2.0 + `psycopg` (v3) with atomic `UPSERT`s on `regions`, `observations`, and `predictions`.
4. **Inference Core (`app/ml/`):** Serves `HydrologicalBaselineModel` (`baseline-v1`) behind the `FloodPredictionModel` dependency-injection contract (`PREDICTION_MODE=baseline|ml`), ready for trained ML artifacts (`models/`).
5. **REST API (`app/api/router.py`):** Canonical `/api/v1` endpoints with strict Pydantic v2 validation.

---

## Risk Classification & States

The backend classifies `flood_probability` deterministically (`app/services/risk.py`, currently using prototype placeholder cutoffs rather than official IMD/ASDMA thresholds), while the frontend adds explicit `NO_DATA` and `EXPIRED` presentation states without altering risk logic:

| State | Backend Threshold / Condition | Operational Meaning |
| :--- | :--- | :--- |
| **LOW** | `0.00 <= P < 0.25` | Routine baseline telemetry; within normal limits. |
| **MODERATE** | `0.25 <= P < 0.50` | Elevated rainfall/runoff watch; monitor local updates. |
| **HIGH** | `0.50 <= P < 0.75` | Elevated flood risk; prepare to move early and follow guidance. |
| **CRITICAL** | `0.75 <= P <= 1.00` | Severe flood probability; prioritize evacuation readiness and SEOC `1070`. |
| **NO DATA** | Region lacks a persisted prediction | Neutral marker; never coerced to `LOW`. |
| **EXPIRED** | `forecast_valid_until <= server_now` | Forecast out of date based on server `Date` header. |

---

## API Reference (`/api/v1`)

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Liveness probe (independent of DB or upstream APIs) | `200` |
| `GET` | `/health/db` | PostgreSQL / Supabase connectivity check | `200`, `503` |
| `GET` | `/predict/model/info` | Active `prediction_mode`, `model_type`, `model_version`, `status` | `200`, `503` |
| `GET` | `/regions` | Canonical list of monitored Assam revenue circles | `200`, `503` |
| `GET` | `/predictions` | Latest persisted predictions plus `unavailable_regions` details | `200`, `503` |
| `GET` | `/predictions/{region_id}` | Latest persisted prediction for a single region | `200`, `404`, `503` |
| `GET` | `/regions/{region_id}/observations` | Chronological weather & water-level observations | `200`, `404`, `503` |

---

## Environment Configuration

| Side | Variable | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| Backend | `DATABASE_URL` | `""` | PostgreSQL connection string (`psycopg` v3) |
| Backend | `ENVIRONMENT` | `development` | `development` or `production` |
| Backend | `API_PREFIX` | `/api/v1` | FastAPI route prefix |
| Backend | `PREDICTION_MODE` | `baseline` | `baseline` (`HydrologicalBaselineModel`) or `ml` |
| Backend | `SCHEDULER_ENABLED` | `false` | Enables background APScheduler cycle |
| Backend | `INGESTION_INTERVAL_MINUTES` | `60` | Cycle interval (> 0) |
| Backend | `CORS_ORIGINS` | `["http://localhost:3000", ...]` | Allowed frontend origins |
| Backend | `OPEN_METEO_BASE_URL` | `https://api.open-meteo.com/v1/forecast` | Weather provider endpoint |
| Backend | `OPEN_METEO_TIMEOUT_SECONDS` | `10.0` | HTTP timeout for Open-Meteo |
| Frontend | `VITE_API_BASE_URL` | `http://localhost:8000` | Primary FastAPI base URL (`VITE_API_URL` supported as fallback) |

---

## Testing & Verification

### Backend (`pytest`)

```powershell
pytest backend/tests/ -v
```

Verified suite across `backend/tests/` (`332 passed, 27 skipped` covering health, regions, predictions, observations, risk classification, scheduler, live cycle, ML contracts, and database resilience).

### Frontend (`Vitest`, TypeScript & Production Guards)

```powershell
cd frontend
npm run check
```

`npm run check` runs all verification steps in sequence:
1. `npm run lint` — verifies zero legacy mock imports in production entry points (`scripts/check-production-map-imports.mjs`) and runs `tsc --noEmit`.
2. `npm run check:copy` — enforces clean public-facing copy rules (`scripts/check-user-facing-copy.mjs`).
3. `npm run test` — runs **16 Vitest tests** (`src/api/canonical.test.ts` and `src/components/AssamMap.test.ts`).
4. `npm run build` — builds the production bundle into `frontend/dist/`.
5. `npm run check:mock-bundle` — confirms mock-data sentinels are absent from `dist/assets/*.js`.

---

## Repository Structure

```text
v2-sih_2026_flood_guard/
├── backend/
│   ├── app/
│   │   ├── api/endpoints/      # health, predictions, regions, observations
│   │   ├── database/           # SQLAlchemy 2.0 engine, init_db, seed scripts
│   │   ├── data/providers/     # Open-Meteo and weather provider adapters
│   │   ├── jobs/               # APScheduler ingestion & live cycle workers
│   │   ├── ml/                 # HydrologicalBaselineModel & FloodPredictionModel interface
│   │   ├── models/             # Region, Observation, Prediction ORM models
│   │   ├── schemas/            # Pydantic v2 response schemas
│   │   └── services/           # Prediction, ingestion, derived features, risk
│   ├── tests/                  # Pytest suite (332 passed, 27 skipped)
│   └── requirements.txt
├── frontend/
│   ├── scripts/                # Production mock-import & copy guards
│   ├── src/
│   │   ├── api/                # Canonical /api/v1 client, freshness & clock skew helpers
│   │   ├── components/         # FloodGuardSplash, FlashlightTextReveal, MapLoader, AssamMap, views
│   │   ├── copy/               # Single source of truth for public copy & helplines
│   │   ├── hooks/              # Device capability, reduced motion, scroll reveal hooks
│   │   └── lib/                # Centralized risk-tier tokens & region adapters
│   └── package.json
├── data/                       # Assam spatial coordinates and reference datasets
├── docs/                       # Architecture and ML contract notes
├── models/                     # Model artifacts & metadata
├── assets/readme/              # README vector graphics
└── render.yaml                 # Render deployment blueprint for backend API
```

---

## Roadmap & Contributors

- **Completed:** FastAPI canonical `/api/v1` surface, 180-circle Assam geography, Open-Meteo ingestion + APScheduler cycle, MapLibre GL dashboard with server-time freshness and explicit `NO_DATA`/`EXPIRED` states.
- **In Progress:** Integrating trained ML model artifacts (`models/`) behind `PREDICTION_MODE=ml`, plus verified longitudinal observation, impact/shelter GIS, and official alert broadcast contracts.

👩‍💻 Built for **Smart India Hackathon 2026** by 
- Archana Leua
- Dhruti Solanki
- Dhruv Padiya 
- Digpalsinh Solanki 
- Divy Kachhiya 
- Himay Dave