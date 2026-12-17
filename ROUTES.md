# Routes

Base URL: `https://chihab-gheraibia.github.io/tokwatt-dashboard/`

All routes use URL hashes because the site is deployed as static GitHub Pages. Shared filter and chart state is appended as `?s=<encoded state>` inside the hash, for example `#/charts?s=...`.

| Route | Page | Purpose |
|---|---|---|
| `#/` | Story | Guided narrative, preserved headline numbers, task reference ranges and layer explanations. |
| `#/explore` | Evidence explorer | Search and filter the published estimates, inspect source metadata and export the visible rows. |
| `#/charts` | Charts | 24 schema-driven interactive charts with per-panel controls, cross-filtering and exports. |
| `#/studio` | Chart Studio | Studio entry point using the same chart system and shared state. |
| `#/stats` | Statistics Lab | Descriptive statistics recomputed from the global filter state and selected energy metric. |
| `#/simulator` | Scenario Workbench | Conditional population-scale energy and power scenarios with reference ranges. |
| `#/carbon` | Carbon & Grid | Operational emissions comparison between electricity grids, including the preserved 15.3x Algeria/France comparison. |
| `#/data` | Data & Methods | Data layers, source tables, contract status and provenance notes. |

Keyboard shortcuts:

- `Ctrl+K` / `Cmd+K`: command palette
- `Esc`: close command palette or tour

Every route renders the shared global filter bar: search, family, task, source, method, access, peer review, year, harmonized metric toggle, live counts, undo/redo, CSV export, share link and reset.
