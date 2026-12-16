# DATA_NOTES

## Initial status
The TokWatt v0.1.0 dataset is the authoritative source. The pipeline is designed to read all ten CSVs from `data/` and produce `web/public/data/dashboard.json` plus `findings.json`.

## Important integrity rules
- Never use simulated or synthetic observations to represent empirical estimate-level data.
- Use `energy_wh` / `energy_wh_harmonized` from the estimate records and calculate counts from the actual rows.
- The two records without scalar energy remain excluded from scalar-energy analyses but retained in the audit.
- Source concentration is calculated from `source_id` on valid estimate rows.
- Task-family counts are calculated by joining `estimates.task` to `tasks.task_id`.
- Task defaults, macro values and grid carbon are REFERENCE data; user adoption profiles are SCENARIO data.

## Reconciliation log
The notebook's stated targets are stored as explicit golden checks in the pipeline. Any mismatch is written here during the build, with the CSV-derived value retained as authoritative. No discrepancy is silently rounded away.

## Current blocker
The ten source CSV files are not yet present in this workspace. Put the official v0.1.0 files in `data/` (the included `pipeline/fetch_source_data.py` can download the public upstream release), then run `python pipeline/build_data.py`.

## Build validation added
- `estimates.csv` must contain `estimate_id`, `task`, `source_id` and `energy_wh`.
- `tasks.csv`, `sources.csv`, `task_defaults.csv` and `grid_carbon.csv` are checked for the columns used by the dashboard.
- Four local tests cover numeric parsing, rows without scalar energy, schema rejection and findings layer labels.
- The fetch script retries transient failures and stages the full ten-file download before updating the local data directory.
