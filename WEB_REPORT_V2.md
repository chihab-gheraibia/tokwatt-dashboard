# TokWatt Dashboard V2 Report

## What changed

- Added a shared `DashboardProvider` with URL hash state, localStorage persistence, undo/redo, cross-filter selections and one data fetch for all routes.
- Added a global filter bar to every route: search, family, task, source, method, access, peer review, source year, harmonized/reported metric, live counts and reset/share/export actions.
- Replaced the ad-hoc chart page with a `ChartSpec`/`ChartState` system and 24 panels: bars, horizontal bars, scatter, histogram, heatmap, line and tables.
- Added per-chart control drawers: chart type, metric, group by, color by, aggregation, scale, sorting, bins, top N, labels and normalize.
- Added cross-filtering by clicking bars or scatter points, with removable selection chips.
- Added CSV, PNG, SVG and JSON export per chart plus filtered CSV export globally.
- Added `Ctrl+K` command palette, a first-visit guided tour and a Statistics Lab.
- Added Studio route as a second entry point into the chart system and expanded the scenario/carbon views with explicit layer labels and preserved report numbers.
- Added an explicit favicon and fixed the earlier SVG path console error.

## Data honesty

- EMPIRICAL charts use real estimate rows only.
- REFERENCE charts use curated task, grid, equivalence, macro, parameter, boundary and token-factor tables.
- SCENARIO outputs remain conditional calculations and are labeled as such.
- Preserved report copy remains visible: 132 usable of 134, 91 from JEGHAM2025 (68.9%), 6.12 orders, 12 sources, 19 tasks, 1.76x matched chat spread and 15.3x Algeria vs France.
- Current computed values are shown alongside preserved copy without silently replacing it.

## Key files

- `web/src/state/DashboardContext.tsx`: shared state, data loading, persistence, history and selection.
- `web/src/components/FilterBar.tsx`: global filters and live counts.
- `web/src/components/ChartPanel.tsx`: chart renderer, controls, warnings and exports.
- `web/src/Charts.tsx`: 24 chart specifications.
- `web/src/components/CommandPalette.tsx`: keyboard navigation.
- `web/src/components/Guide.tsx`: first-visit tour.
- `AUDIT.md`: Step 0 audit and fix tracking.
- `ROUTES.md`: final route map.

## Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- Playwright local smoke audit: all routes render with no console errors; charts/studio render 24 panels; filters change live counts; URL state is written; undo restores the prior view; control drawers open; cross-filter chips appear; command palette opens.
- Mobile 390x844 and desktop 1440x900 audits show no page-level horizontal overflow.
