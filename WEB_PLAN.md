# WEB_PLAN — TokWatt Dashboard

## Product direction
A dark-only, editorial research dashboard that turns the TokWatt notebook into a navigable evidence story. The core message is that AI inference energy is workload-, model-, boundary-, method- and grid-dependent; no single “energy per prompt” value is representative.

## Source-of-truth hierarchy
1. The 10 versioned TokWatt v0.1.0 CSV tables in `data/`.
2. The supplied “Six Orders of Magnitude” notebook for analytical framing, figure concepts and hypotheses.
3. Notebook prose / user-supplied headline targets are treated as checks to reconcile, never as replacement observations.
4. All scenario inputs are explicitly labelled SCENARIO and remain editable.

## Stack
- Static GitHub Pages deployment; no backend and no runtime third-party requests.
- React 18 + TypeScript + Vite + React Router HashRouter.
- Custom SVG charts for first-party visualizations; chart components consume generated JSON only.
- Python standard-library build pipeline (`pipeline/build_data.py`) for deterministic CSV → JSON compilation.
- Dark-only design tokens, system font stack, responsive CSS, reduced-motion support.
- Hash routing keeps deep links refresh-safe on GitHub Pages.

## Design tokens
- Background: `#0E1117`; surfaces: `#0B0F17`, `#131926`, `#1A2233`.
- Text: `#F7FAFC`; muted: `#A0AEC0`; border: `rgba(255,255,255,.08)`.
- Family accents: classic `#718096`, text `#4299E1`, image `#48BB78`, video `#ED8936`, agentic `#D53F8C`.
- Signal accents: teal `#38B2AC`, alert `#F56565`.
- Dark-only: `color-scheme: dark`; no white cards, inputs, tooltips or scrollbars.

## Routes
- `#/` Story / scrollytelling overview.
- `#/explore` Evidence Explorer with filters and estimate table.
- `#/simulator` editable daily-use scale-up simulator.
- `#/carbon` country-grid comparison and emissions calculator.
- `#/data` data dictionary, audit and methodology.

## Story chapter inventory
Prologue energy ladder; 1 distribution and family spread; 2 short-chat paradox; 3 source concentration; 4 system boundary; 5 electricity grid; 6 scale-up scenarios; 7 task/token relationships; 8 hypotheses and limitations.

## Data layers
- EMPIRICAL: individual estimate rows, source/task counts, measured boundary flags and computed distributions.
- REFERENCE: curated task defaults, grid factors, macro benchmarks, parameters and conversion equivalents.
- SCENARIO: user profiles, population multipliers and editable assumptions.
Each chart/KPI receives its layer from the generated data contract. No simulated observations may enter EMPIRICAL charts.

## Risks and mitigations
- CSV version drift: store version and SHA-256 per source file in the pipeline manifest.
- Notebook/CSV disagreement: publish a tolerance table and `DATA_NOTES.md`; never overwrite CSV-derived values.
- Sparse task/source cells: show n and independent source count; suppress misleading smooth curves where sample size is low.
- GitHub Pages base path: use Vite `base` and `import.meta.env.BASE_URL` for all JSON fetches.
- Browser compatibility: native SVG and CSS; no map tiles or runtime font/CDN calls.

## Acceptance plan
Run pipeline contracts and golden checks; Python tests; TypeScript check; production build; desktop/mobile route smoke tests; verify every chart has a layer label and sample size. Deployment and live verification require repository write access and GitHub Pages authorization.
