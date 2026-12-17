"""Compile TokWatt CSV tables into static dashboard JSON; standard library only."""
from pathlib import Path
from collections import Counter
import csv, json, hashlib, math

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUT = ROOT / "web" / "public" / "data"
TABLES = ["estimates", "sources", "tasks", "task_defaults", "token_factors",
          "macro", "grid_carbon", "equivalents", "boundary_components", "parameters"]

def read_csv(name):
    path = DATA / f"{name}.csv"
    if not path.exists():
        raise FileNotFoundError(f"Missing {path}. Run: python pipeline/fetch_source_data.py")
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

def num(v):
    try:
        x = float(v)
        return x if math.isfinite(x) else None
    except (TypeError, ValueError):
        return None

def validate_estimates(estimates):
    """Separate scalar-energy observations from rows that cannot enter scalar summaries."""
    required = {"estimate_id", "task", "source_id", "energy_wh"}
    if not estimates:
        raise ValueError("estimates.csv is empty")
    missing_columns = required - set(estimates[0])
    if missing_columns:
        raise ValueError(f"estimates.csv missing required columns: {sorted(missing_columns)}")
    valid = [r for r in estimates if num(r.get("energy_wh")) is not None]
    missing = [r for r in estimates if num(r.get("energy_wh")) is None]
    return valid, missing

def main():
    tables = {name: read_csv(name) for name in TABLES}
    est, tasks, sources = tables["estimates"], tables["tasks"], tables["sources"]
    for table_name, required in {
        "tasks": {"task_id", "family"},
        "sources": {"source_id", "short_name"},
        "task_defaults": {"task_id", "label", "low_wh", "central_wh", "high_wh"},
        "grid_carbon": {"region", "iso_code", "carbon_intensity_gco2e_per_kwh"},
    }.items():
        if not tables[table_name]:
            raise ValueError(f"{table_name}.csv is empty")
        missing_columns = required - set(tables[table_name][0])
        if missing_columns:
            raise ValueError(f"{table_name}.csv missing required columns: {sorted(missing_columns)}")
    task_map = {r["task_id"]: r for r in tasks}
    source_map = {r["source_id"]: r for r in sources}
    valid, missing = validate_estimates(est)
    source_counts = Counter(r["source_id"] for r in valid)
    chat_rows = [r for r in valid if r["task"] == "chat_short"]
    discrepancies = []
    expected = {
        "valid_estimates": (len(valid), 132),
        "total_rows": (len(est), 134),
        "dominant_source_rows": (source_counts.get("JEGHAM2025", 0), 91),
        "chat_short_n": (len(chat_rows), 33),
        "missing_scalar_energy": (len(missing), 2),
    }
    for key, (actual, target) in expected.items():
        if actual != target:
            discrepancies.append(f"{key}: CSV-derived={actual}; notebook target={target}")
    unknown_tasks = sorted({r["task"] for r in valid} - set(task_map))
    unknown_sources = sorted({r["source_id"] for r in valid} - set(source_map))
    if unknown_tasks:
        discrepancies.append(f"estimate task IDs without tasks.csv match: {unknown_tasks}")
    if unknown_sources:
        discrepancies.append(f"estimate source IDs without sources.csv match: {unknown_sources}")
    if discrepancies:
        notes = ROOT / "DATA_NOTES.md"
        with notes.open("a", encoding="utf-8") as f:
            f.write("\n## Automated reconciliation — build failure\n" + "\n".join(f"- {x}" for x in discrepancies) + "\n")
        raise AssertionError("Golden checks failed; CSV values retained and discrepancies written to DATA_NOTES.md: " + "; ".join(discrepancies))
    for row in tables["task_defaults"]:
        low, central, high = num(row.get("low_wh")), num(row.get("central_wh")), num(row.get("high_wh"))
        if low is None or central is None or high is None or not (0 < low <= central <= high):
            raise ValueError(f"Invalid task-default reference interval for {row.get('task_id')}: expected 0 < low_wh <= central_wh <= high_wh")
    family_counts = Counter(task_map.get(r["task"], {}).get("family", "unknown") for r in valid)
    task_counts = Counter(r["task"] for r in valid)
    chat = [num(r["energy_wh"]) for r in valid if r["task"] == "chat_short"]
    if not chat:
        raise AssertionError("No chat_short records")
    values = [num(r["energy_wh"]) for r in valid]
    min_e, max_e = min(values), max(values)
    boundary_fields = ["incl_accelerator", "incl_host", "incl_idle", "incl_overhead_pue", "incl_embodied"]
    boundary = {}
    for field in boundary_fields:
        counts = Counter((r.get(field) or "unknown").lower() for r in valid)
        boundary[field] = dict(counts)
    estimate_rows = []
    for r in est:
        row = dict(r)
        src = source_map.get(r["source_id"], {})
        row["family"] = task_map.get(r["task"], {}).get("family", "unknown")
        row["source_name"] = src.get("short_name", r["source_id"])
        row["source_year"] = src.get("year")
        row["peer_reviewed"] = src.get("peer_reviewed")
        row["energy_wh_numeric"] = num(r.get("energy_wh"))
        row["energy_wh_harmonized_numeric"] = num(r.get("energy_wh_harmonized"))
        estimate_rows.append(row)
    findings = [
        {"id":"valid_estimates","label":"Valid scalar-energy estimates","value":len(valid),"unit":"estimates","formula":"count(energy_wh != null)","layer":"EMPIRICAL"},
        {"id":"total_rows","label":"Estimate records","value":len(est),"unit":"rows","formula":"count(estimates.csv)","layer":"EMPIRICAL"},
        {"id":"dominant_source_count","label":"Largest source contribution","value":max(source_counts.values()),"unit":"estimates","formula":"max(count by source_id)","layer":"EMPIRICAL"},
        {"id":"dominant_source_share","label":"Largest source share","value":round(max(source_counts.values())/len(valid)*100,1),"unit":"%","formula":"max(source count) / valid estimates × 100","layer":"EMPIRICAL"},
        {"id":"energy_min","label":"Minimum observed task energy","value":min_e,"unit":"Wh","formula":"min(energy_wh)","layer":"EMPIRICAL"},
        {"id":"energy_max","label":"Maximum observed task energy","value":max_e,"unit":"Wh","formula":"max(energy_wh)","layer":"EMPIRICAL"},
        {"id":"energy_span_orders","label":"Observed energy span","value":round(math.log10(max_e/min_e),2),"unit":"orders of magnitude","formula":"log10(max(energy_wh) / min(energy_wh))","layer":"EMPIRICAL"},
        {"id":"chat_short_n","label":"Short-chat sample size","value":len(chat),"unit":"estimates","formula":"count(task == chat_short and energy_wh != null)","layer":"EMPIRICAL"},
        {"id":"chat_short_min","label":"Short-chat minimum","value":min(chat),"unit":"Wh","formula":"min(energy_wh | task == chat_short)","layer":"EMPIRICAL"},
        {"id":"chat_short_max","label":"Short-chat maximum","value":max(chat),"unit":"Wh","formula":"max(energy_wh | task == chat_short)","layer":"EMPIRICAL"},
    ]
    dashboard = {
        "dataset_version":"TokWatt v0.1.0",
        "generated_from":"data/*.csv",
        "layers":{"empirical":"Published estimate records and derived summaries","reference":"Curated task defaults, grid factors, macro benchmarks and parameters","scenario":"Editable user assumptions and conditional projections"},
        "provenance":{"upstream_repository":"https://github.com/AraoufBh/tokwatt","license":"CC BY 4.0","source_tables":TABLES},
        "summary":{"total_rows":len(est),"valid_estimates":len(valid),"missing_scalar_energy":[r["estimate_id"] for r in missing],
                   "source_counts":dict(source_counts),"family_counts":dict(family_counts),"task_counts":dict(task_counts),
                   "boundary_counts":boundary,"min_wh":min_e,"max_wh":max_e},
        "estimates":estimate_rows,
        "tasks":tables["tasks"],"task_defaults":tables["task_defaults"],"sources":sources,
        "grid_carbon":tables["grid_carbon"],"macro":tables["macro"],"parameters":tables["parameters"],
        "token_factors":tables["token_factors"],"equivalents":tables["equivalents"],
        "boundary_components":tables["boundary_components"]
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT/"dashboard.json").write_text(json.dumps(dashboard, ensure_ascii=False), encoding="utf-8")
    (OUT/"findings.json").write_text(json.dumps(findings, indent=2), encoding="utf-8")
    manifest = {}
    for name in TABLES:
        raw=(DATA/f"{name}.csv").read_bytes()
        manifest[f"{name}.csv"]=hashlib.sha256(raw).hexdigest()
    (OUT/"manifest.json").write_text(json.dumps({"dataset_version":"0.1.0","sha256":manifest},indent=2),encoding="utf-8")
    print(f"Built dashboard data: {len(valid)} valid estimates / {len(est)} rows")
    print(f"Energy span: {min_e:g}–{max_e:g} Wh ({math.log10(max_e/min_e):.2f} orders)")
    print(f"Largest source: {max(source_counts, key=source_counts.get)} = {max(source_counts.values())}/{len(valid)}")

if __name__ == "__main__":
    main()
