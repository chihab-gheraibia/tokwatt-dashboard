# WEB_REPORT — TokWatt Dashboard

## Included in this package
- React 18 + TypeScript + Vite single-page research dashboard, with HashRouter routes for Story, Evidence Explorer, Scale-up Simulator, Carbon comparison and Methods.
- Dark-only responsive interface with eight editorial story chapters and a logarithmic reference-range plot that overlays published estimate points when the dataset is built.
- Evidence Explorer search and family filtering, selectable record metadata, and filtered CSV export.
- Scale-up scenario calculator with central values and low/high reference ranges.
- Grid-carbon calculator comparing the operational emissions of the same task across two electricity systems.
- Python standard-library CSV-to-JSON pipeline, source-file SHA-256 manifest, schema checks and explicit golden checks against notebook targets.
- Retry-capable source-data fetcher that stages all ten downloads before replacing the local CSVs.
- GitHub Actions workflow for fetching data, running Python tests, building the frontend and deploying to GitHub Pages.
- Windows quick-start script, GitHub push guide, data notes, MIT code license and the available visual-exploration notebook.

## Verification completed here
- Python syntax compilation: passed.
- Pytest: **4 passed, 1 skipped** (the generated-findings test is skipped until source CSVs are available) (numeric parsing, missing-energy separation, required-column validation and generated-findings layer contract).
- TypeScript/JSX transpilation syntax check: passed with zero syntax diagnostics.
- Vite production build and full TypeScript typecheck: **not run**; npm registry access timed out while attempting dependency installation.
- Data pipeline end-to-end: **blocked**; the ten upstream CSV files could not be downloaded in this environment because outbound network access is unavailable. No empirical values have been fabricated or inserted.
- Browser/mobile visual QA and Lighthouse: not run.

## Important source-file note
The package includes the available `TokWatt Visual Exploration.ipynb`, renamed `Six_Orders_of_Magnitude_Visual_Exploration.ipynb`. The separate notebook filename `6-orders-of-ai-energy*.ipynb` mentioned in the project brief was not present in the accessible files, so this package does not claim to include it.

## Deployment status
Not pushed and not deployed. The repository target is `https://github.com/chihab-gheraibia/tokwatt-dashboard`; the GitHub Pages target is `https://chihab-gheraibia.github.io/tokwatt-dashboard/`. Follow `PUSH_TO_GITHUB.md` after downloading and extracting the ZIP.

## Local build on Windows
1. Install Python 3.10+ and Node.js 20.19+ (or a current Node 20 LTS release).
2. Double-click `START_LOCAL.bat`.
3. The script fetches the ten upstream CSVs, builds the JSON bundle, installs frontend packages and starts Vite.
4. Open the local address printed by Vite.

If the data fetch is blocked, keep the CSV files in `data/` and rerun `python pipeline/build_data.py` after restoring network access.
