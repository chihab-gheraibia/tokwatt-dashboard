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
- `#/` — Story and logarithmic reference-range plot.
- `#/explore` — Search/filter published estimates, inspect source metadata and export filtered CSV.
- `#/simulator` — Population-scale energy, power and annual electricity scenarios with reference ranges.
- `#/carbon` — Operational emissions comparison across electricity grids.
- `#/data` — Data layers, source tables and audit information.

## Deployment
The GitHub Actions workflow fetches the upstream tables, runs Python tests, installs frontend dependencies, builds the static site and deploys to GitHub Pages. Configure the repository's Pages source as **GitHub Actions**. See `PUSH_TO_GITHUB.md` for the exact repository commands.

## Credits and attribution
TokWatt dataset v0.1.0 by Abderaouf Bahi, released under CC BY 4.0. Grid-carbon data is attributed to Our World in Data / Ember as identified in the upstream dataset. Dashboard code is MIT-licensed. Third-party benchmark values retain their original source terms and should be cited at point of use.

Upstream data repository: https://github.com/AraoufBh/tokwatt
Dashboard repository target: https://github.com/chihab-gheraibia/tokwatt-dashboard
