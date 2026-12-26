# GeoAI Earth Observation Console

A dark HUD remote-sensing console for exploring Syria's agriculture, climate anomalies, and water resources across all 14 governorates. Built with Next.js App Router, Tailwind CSS, TypeScript, and hand-rolled SVG visualizations with zero heavy charting dependencies and zero live API keys.

> **SYNTHETIC DEMO DATA — simulated satellite indices, not operational.**  
> All indices (NDVI, NDWI, LST, rainfall, soil moisture, True Color reflectance), crop vigor scores, reservoir levels, river discharge rates, change-detection transitions, and Sentinel-2 / Landsat scene metadata are deterministically seeded client-side for demonstration and UI evaluation only.

## Features & Modules

1. **Overview HUD** — Compact 4-across KPI strip (max 104px tall) with tabular numerals, delta pills, and full-width gradient sparklines; hero Syria SVG map (`>= 480px` tall, `>= 60%` width on desktop); active anomaly alerts; sortable ranked governorate table.
2. **Map Explorer** — Stylized 14-governorate Syria SVG map with shared-vertex borders, Euphrates/Khabur/Orontes rivers, Lake Al-Assad polygon, 6-layer switcher (`True Color`, `NDVI`, `NDWI`, `LST`, `Rainfall`, `Soil Moisture`), continuous color ramps with units, opacity slider, graticule grid, scale bar, north arrow, live coordinate readout, hover tooltips, click-to-cross-filter, and interactive before/after swipe comparison slider.
3. **Time Series Lab** — Monthly 2020–2026 trajectories (84 months) with anomaly-vs-baseline shading, interactive brush date range slider, seasonality small multiples comparing the selected year against the 2020–2024 climatology baseline, and summary statistics (mean, linear trend slope/yr, min/max, drought months).
4. **Change Detection** — Bi-temporal difference mapping (`Before` / `After` date pickers), diverging gain/loss ramp, distribution histogram, hectares changed by land-cover class, and hand-rolled SVG Sankey-style transition ribbons.
5. **Agriculture & Water** — Crop health index by governorate (wheat, olive, cotton) with interactive filtering, Lake Al-Assad storage and Euphrates/Orontes river hydrographs, and drought risk ranking table (SPI-3, NDVI delta, irrigation stress).
6. **Scenes & Catalog** — Filterable synthetic Sentinel-2A/B and Landsat-8/9 acquisition catalog (search, sensor filter, max cloud % slider, empty state with reset) synchronized with an interactive MGRS tile footprint mini-map.
7. **Reports** — Live summary preview of the current filtered context with client-side CSV download, JSON download, and printable summary (`@media print`).

## Cross-Cutting Capabilities

- **Bilingual English / Arabic (`LTR` / `RTL`)** toggle with full directional mirroring and `IBM Plex Sans Arabic`.
- **Global Cross-Filtering** across modules by governorate, month (`2020-01`–`2026-12`), and active layer.
- **Command Palette (`⌘K` / `Ctrl+K`)** for keyboard navigation to modules, layers, governorates, and language toggle.
- **Accessibility & Motion**: AA dark-surface contrast, visible focus rings, `prefers-reduced-motion` compliance, staggered fade-up entrance, and responsive layout verified for desktop (`1280px+`) and mobile (`390px`).

## Architecture

```text
app/
  layout.tsx            # Font loading (IBM Plex Sans, Arabic, Mono) & metadata
  globals.css           # Dark HUD panel tokens, Tailwind v4, reduced-motion, print CSS
  page.tsx              # Entry mounting ConsoleApp
components/
  ConsoleApp.tsx        # App shell, amber banner, sidebar, Cmd-K, cross-filter state
  layout/               # KpiStrip, CommandPalette
  map/SyriaMap.tsx      # Hero SVG map, compare swipe, graticule, tooltips, footprints
  charts/               # Hand-rolled SVG Sparkline, TimeSeriesChart, BrushSlider,
                        # SeasonalitySmallMultiples, HistogramChart, SankeyTransitions
  modules/              # All 7 console modules
lib/
  geo/syria.ts          # Shared-vertex 14-governorate paths, rivers, lake, MGRS tiles
  data/ramps.ts         # Multi-stop scientific color ramps & interpolation
  data/seed.ts          # Deterministic Mulberry32 PRNG agro-hydrological model (2020–2026)
  i18n.ts               # English / Arabic dictionaries & date formatters
```

## Synthetic Data Model

`lib/data/seed.ts` uses a fixed-seed Mulberry32 PRNG combined with Levant agro-climatic seasonal curves (Mediterranean winter rainfall peak, spring wheat-belt NDVI peak, summer LST peak, and multi-year climate shocks reflecting 2021 and 2025 drought anomalies). Because seeding is deterministic, values remain reproducible across reloads and SSR renders.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build & Lint

```bash
npm run lint
npm run build
```
