# TokWatt — Six Orders of Magnitude

A premium dark-only research dashboard for a boundary-aware exploration of AI inference energy, operational carbon and electricity-grid impacts.

## Start locally (Windows)
- Install Python 3.10+ and Node.js 20.19+.
- Double-click `START_LOCAL.bat`, or run:

```bash
python pipeline/fetch_source_data.py
python pipeline/build_data.py
cd web
npm install
npm run typecheck
npm run build
npm run dev
```

The fetch step retrieves the ten public TokWatt CSV tables into `data/`. The build step produces `web/public/data/dashboard.json`, `findings.json` and `manifest.json`. If internet access is unavailable, place the official CSV files in `data/` before running the build.

## Data honesty
Every metric belongs to one of three layers: EMPIRICAL, REFERENCE or SCENARIO. EMPIRICAL views use the CSV estimate records only; no generated sample stands in for published observations. The two rows without scalar `energy_wh` are retained in the audit but excluded from scalar-energy summaries. The pipeline checks the expected v0.1.0 row counts and notebook targets, and reports discrepancies instead of silently changing data.

## Architecture
```mermaid
flowchart LR
  A[10 TokWatt CSV tables] --> B[Python build pipeline]
  B --> C[Versioned JSON + SHA-256 manifest]
  C --> D[Static React / TypeScript app]
  D --> E[GitHub Pages]
```

## Routes
See `ROUTES.md` for the complete route map.
- `#/` — Story and logarithmic reference-range plot.
- `#/explore` — Search/filter published estimates, inspect source metadata and export filtered CSV.
- `#/charts` / `#/studio` — 24 schema-driven interactive charts with shared filters, controls, cross-filtering and exports.
- `#/stats` — Descriptive statistics recomputed from the shared filter state.
- `#/simulator` — Population-scale energy, power and annual electricity scenarios with reference ranges.
- `#/carbon` — Operational emissions comparison across electricity grids.
- `#/data` — Data layers, source tables and audit information.

## Interactive controls
- Global filters are shared across routes and encoded into the URL hash; localStorage keeps the last state.
- `Ctrl+K` / `Cmd+K` opens the command palette.
- Each chart panel has a Controls drawer, explain box, layer/n badges, warnings, cross-filter clicks and CSV/PNG/SVG/JSON export.
- Undo/redo, reset and share-link actions are available in the global filter bar.

## Testing
```bash
python -m pytest -q tests/test_contracts.py
cd web
npm test
npm run typecheck
npm run build
cd ..
python -m playwright install chromium
python -m pytest -q tests/test_ui_smoke.py
```
On Windows without Playwright's bundled Chromium, set `TOKWATT_CHROMIUM_EXECUTABLE` to an installed Edge/Chrome executable before running the UI smoke tests.

## Deployment
The GitHub Actions workflow fetches the upstream tables, runs Python contract tests, installs frontend dependencies, runs Vitest, typechecks, builds, installs Chromium, runs Playwright UI smoke tests, then deploys to GitHub Pages. Configure the repository's Pages source as **GitHub Actions**. See `PUSH_TO_GITHUB.md` for the exact repository commands.

## Credits and attribution
TokWatt dataset v0.1.0 by Abderaouf Bahi, released under CC BY 4.0. Grid-carbon data is attributed to Our World in Data / Ember as identified in the upstream dataset. Dashboard code is MIT-licensed. Third-party benchmark values retain their original source terms and should be cited at point of use.

Upstream data repository: https://github.com/AraoufBh/tokwatt
Dashboard repository target: https://github.com/chihab-gheraibia/tokwatt-dashboard
