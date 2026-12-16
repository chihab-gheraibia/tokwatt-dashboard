import json
from pathlib import Path
import sys
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
from build_data import TABLES, num, validate_estimates


def test_numeric_parser_rejects_missing_and_nonfinite_values():
    assert num("0.25") == 0.25
    assert num("") is None
    assert num("not reported") is None
    assert num("NaN") is None
    assert num("inf") is None


def test_estimate_contract_separates_missing_scalar_energy():
    rows = [
        {"estimate_id": "E1", "task": "chat_short", "source_id": "S1", "energy_wh": "0.34"},
        {"estimate_id": "E2", "task": "image", "source_id": "S2", "energy_wh": ""},
        {"estimate_id": "E3", "task": "chat_short", "source_id": "S3", "energy_wh": "0.41"},
    ]
    valid, missing = validate_estimates(rows)
    assert [r["estimate_id"] for r in valid] == ["E1", "E3"]
    assert [r["estimate_id"] for r in missing] == ["E2"]


def test_estimate_contract_rejects_missing_columns():
    try:
        validate_estimates([{"estimate_id": "E1", "energy_wh": "1"}])
    except ValueError as exc:
        assert "missing required columns" in str(exc)
    else:
        raise AssertionError("Expected a schema error")


def test_pipeline_tracks_all_ten_source_tables():
    assert len(TABLES) == 10
    assert len(set(TABLES)) == 10


def test_findings_have_layers_when_built():
    p = ROOT / "web" / "public" / "data" / "findings.json"
    if not p.exists():
        pytest.skip("generated findings are unavailable until the ten source CSVs are fetched")
    findings = json.loads(p.read_text())
    assert findings
    assert all(x["layer"] in {"EMPIRICAL", "REFERENCE", "SCENARIO"} for x in findings)
