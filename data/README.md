# Source CSV directory

The ten upstream TokWatt v0.1.0 CSV files are intentionally not replaced with fabricated sample data. Run `python pipeline/fetch_source_data.py` to download the official files from `https://github.com/AraoufBh/tokwatt`, or place those exact source CSVs in this folder. Then run `python pipeline/build_data.py`.

The fetch script creates `source_manifest.json` with the upstream URL, file size and SHA-256 hash for each CSV.
