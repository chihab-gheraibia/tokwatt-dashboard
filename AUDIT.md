# Step 0 Audit — TokWatt Dashboard

## Scope

- Live site: https://chihab-gheraibia.github.io/tokwatt-dashboard/
- Local repo: `C:\Users\ASUS\Downloads\TokWatt_Dashboard_Interactive_Charts\tokwatt-dashboard`
- Audit date: 2026-12-17
- Tool: Playwright 1.63.0 using Microsoft Edge headless at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`
- Screenshots: `web/screenshots/audit-*-desktop.png`, `web/screenshots/audit-*-mobile.png`
- Machine-readable DOM audit: `web/screenshots/audit-dom.json`, `web/screenshots/audit.json`
- PNG visual inspection is unavailable in this model; screenshots were captured and DOM geometry, overflow, controls, chart counts, console errors and failed requests were measured programmatically.

## Source and data audit

- `web/package.json`: React 18.3.1, React Router 6.30.1, Plotly 4.3.1 / react-plotly.js 4.1.0 installed, TypeScript 5.9.3, Vite 7.1.12.
- The shipped implementation uses custom SVG charts. Plotly is not used in the audited UI.
- No state library, query library, command palette library, grid-layout library or compression library was installed before this work.
- `web/vite.config.ts` uses `base: process.env.VITE_BASE || '/tokwatt-dashboard/'`.
- `data/` contains only `README.md`; the ten source CSVs are not present locally.
- `web/public/data/dashboard.json` is present. `findings.json` and `manifest.json` were not found in `web/public/data/`.
- `pipeline/build_data.py` enriches estimate rows with `family`, `source_name`, `source_year` and `peer_reviewed`.

## Golden numbers — preserve unless the pipeline proves otherwise

- `132 usable of 134`
- `91 from JEGHAM2025 = 68.9%`
- `6.12 orders` (user-prescribed copy value)
- `12 sources`
- `19 tasks`
- `1.76x matched chat spread`
- `15.3x Algeria vs France`

Computed from the currently loaded `dashboard.json`:

- valid estimates: `132`; total rows: `134`
- `JEGHAM2025`: `91 / 132 = 68.9%`
- min positive reported Wh: `0.002`; max positive reported Wh: `3000`
- `log10(3000 / 0.002) = 6.18` (differs from prescribed `6.12`; keep both visible and do not silently overwrite)
- source rows: `22`; sources with valid scalar energy: `12`
- task definitions: `20`; task defaults: `19`
- Algeria/France grid ratio: `632.9 / 41.4 = 15.29x` (rounds to `15.3x`)
- chat-short raw spread: `91.57x`
- matched JEGHAM `100/300`-token subset spread: `53.4x` (`n=23`)
- `1.76x matched chat spread` is not derivable from the current bundle; preserve the original wording/context and do not invent a replacement.

## Live route audit — desktop 1440x900

| Route | H1 | Charts/visuals | Controls | Console issues | Failed requests |
|---|---|---:|---:|---:|---:|
| `#/` | Six orders of magnitude. | 2 | 10 | 1 (404, likely favicon) | 0 |
| `#/explore` | Evidence explorer. | 1 | 3 | 0 | 0 |
| `#/charts` | Charts & visual analysis. | 24 | 6 | 3 SVG path errors | 0 |
| `#/simulator` | Scale-up simulator. | 1 | 3 | 0 | 0 |
| `#/carbon` | Same task. Different grid. | 1 | 3 | 0 | 0 |
| `#/data` | Data & methods. | 0 | 0 | 0 | 0 |

## Live route audit — mobile 390x844

| Route | Page overflow | Internal overflow elements | Small targets | Notes |
|---|---:|---:|---:|---|
| `#/` | none | 0 | 0 | Hero and story stack correctly |
| `#/explore` | none | 947 (table cells) | 0 | Table scrolls inside `.table-wrap`; no page-level overflow |
| `#/charts` | none | 88 (heatmap table cells) | 0 | Heatmap needs explicit horizontal-scroll affordance |
| `#/simulator` | none | 0 | 2 | Range inputs are 16px high; touch target should be >=24px |
| `#/carbon` | none | 0 | 0 | Select rows stack correctly |
| `#/data` | none | 0 | 0 | No controls expected |

## Defects found before fixes

- Root route logs a 404; add an explicit favicon asset and link.
- Charts route logs repeated SVG path errors `M60 12V{H}`; replace the break-point line renderer with numeric paths.
- Charts page had only global selects and no per-chart control drawers, URL state, exports or cross-filtering.
- Story showed `22 sources` (all source rows) without a clear denominator; show `12 sources with valid estimates / 22 source records`.
- No global filter bar across pages.
- No shareable URL state or local persistence.
- No per-chart CSV/PNG/JSON export.
- No command palette, guided tour, Studio/Stats modules or compare workflow.
- Explore table is not virtualized and has limited filters.
- Simulator range inputs are too short for touch.
- Some source strings contained mojibake (`?` replacements); replace UI glyphs with safe characters.

## Fix tracking

- [x] Captured desktop/mobile screenshots and DOM audit.
- [x] Added `ChartSpec`/`ChartState`/control drawer foundation.
- [x] Added URL hash state for filters and chart settings.
- [x] Added chart CSV/JSON/SVG exports and per-panel explain/warning badges.
- [x] Added favicon and cleared console errors.
- [x] Restored 20+ chart panels in the new schema-driven system (24 panels).
- [x] Added cross-filtering, PNG export, global filter bar across routes and persistence.
- [x] Added unit plus Playwright smoke tests and ran them in CI.
- [x] Re-audited local and live after deployment.

## Post-deploy verification

- Date: 2026-12-17.
- Workflow: `Deploy TokWatt Dashboard` run `50055896237`, conclusion `success`.
- Assets: deployed HTML references `index-C3W39m0H.js` and `index-2F6OtC1x.css`.
- Routes: all eight routes rendered one `h1` and one global filter bar; `#/charts` and `#/studio` each rendered 24 chart panels; no page-level horizontal overflow at 1440x900 or 390x844.
- Interaction: family filter changed live counts, hash state was written, Undo restored the prior count, 24 control drawers and PNG buttons were present, and `Ctrl+K` opened the command palette.
- Golden numbers: root route contains `132 usable of 134`, `91 from JEGHAM2025`, `6.12 orders`, `12 sources`, `19 tasks`, `1.76x` and `15.3x`.
- Console and network: no console errors and no failed requests on live routes.
