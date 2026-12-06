"""
Automated verification tests for Milestone 1:
- Universal semi-structured & text ingestion (JSON, JSONL, XML, LOG, TSV)
- Text health, nested JSON schema drift, mixed types & regex PII profiling
- 5 new lightweight cleaning transformers
- Deterministic Python cleaning script & Markdown Data Health Report exporters
"""

import json
import tempfile
from pathlib import Path
import pandas as pd

from app.ingestion.universal_reader import read_universal_file
from app.profiling.profiler import dataset_profiler
from app.quality.scoring import quality_scoring_engine
from app.quality.recommendations import generate_recommendations
from app.cleaning.transformers import TRANSFORMER_REGISTRY
from app.cleaning.recipe_exporter import (
    generate_python_cleaning_script,
    generate_markdown_health_report,
)


def test_universal_reader_jsonl_with_malformed_and_nested():
    raw = (
        '{"id": 1, "user": {"name": "Alice", "tier": "pro"}, "amount": "120.50", "note": "<p>Contact alice@example.com</p>"}\n'
        'NOT VALID JSON LINE\n'
        '{"id": 2, "user": {"name": "Bob"}, "amount": "N/A", "note": "Call +1 555-234-5678 from 192.168.1.10"}\n'
        '{"id": 3, "user": {"name": "Carol", "tier": "free"}, "amount": "99", "note": "contact alice@example.com!"}\n'
    ).encode("utf-8")

    df, meta = read_universal_file(raw, "events.jsonl")
    assert len(df) == 3
    assert meta["malformed_lines"] == 1
    assert "user" in meta["nested_columns"]
    assert isinstance(df["user"].iloc[0], str)


def test_universal_reader_json_envelope_xml_and_log():
    # JSON envelope
    payload = json.dumps({"data": [{"a": 1, "b": "x"}, {"a": 2, "b": "y"}]}).encode("utf-8")
    df_json, _ = read_universal_file(payload, "api.json")
    assert len(df_json) == 2 and list(df_json.columns) == ["a", "b"]

    # XML
    xml_bytes = b"<rows><item><name>NGO A</name><score>95</score></item><item><name>NGO B</name><score>88</score></item></rows>"
    df_xml, _ = read_universal_file(xml_bytes, "orgs.xml")
    assert len(df_xml) == 2 and "name" in df_xml.columns

    # Log
    log_bytes = b"2026-12-06 10:00:01 ERROR Database timeout\n2026-12-06 10:00:02 INFO Recovered\n"
    df_log, _ = read_universal_file(log_bytes, "server.log")
    assert len(df_log) == 2 and df_log["level"].iloc[0] == "ERROR"


def test_profiling_recommendations_transformers_and_recipe_export():
    df = pd.DataFrame(
        {
            "meta": [
                '{"region": "Phnom Penh", "tier": "A"}',
                '{"region": "Siem Reap"}',
                '{"region": "Phnom Penh", "tier": "B"}',
                '{"region": "Battambang", "tier": "A"}',
            ],
            "budget": ["100", "250.5", "N/A", "400"],
            "feedback": [
                "<p>Great workshop! Email me at student1@cadt.edu.kh</p>",
                "Great workshop Email me at student1@cadt.edu.kh",
                "Need more datasets\ufffd call 012-345-6789",
                "Clean entry from 10.20.30.40 with extra   spaces",
            ],
        }
    )

    with tempfile.TemporaryDirectory() as tmp:
        pq = Path(tmp) / "messy.parquet"
        df.to_parquet(pq, index=False)

        profile = dataset_profiler.profile_parquet(pq)
        audit = quality_scoring_engine.evaluate_quality(profile, "messy_ngo", version=1)
        recs = generate_recommendations(audit)
        action_types = {r.action_type for r in recs}

        assert "flatten_nested_json" in action_types
        assert "coerce_mixed_types" in action_types
        assert "scrub_text_noise" in action_types
        assert "redact_pii" in action_types

        # Apply transformers sequentially
        cleaned = df.copy()
        cleaned, _ = TRANSFORMER_REGISTRY["flatten_nested_json"].transform(cleaned, {"column": "meta"})
        assert "meta" not in cleaned.columns and "meta_region" in cleaned.columns

        cleaned, _ = TRANSFORMER_REGISTRY["coerce_mixed_types"].transform(cleaned, {"column": "budget"})
        assert pd.api.types.is_numeric_dtype(cleaned["budget"])
        assert cleaned["budget"].isna().sum() == 1

        cleaned, _ = TRANSFORMER_REGISTRY["scrub_text_noise"].transform(cleaned, {"column": "feedback"})
        assert "<p>" not in cleaned["feedback"].iloc[0]
        assert "\ufffd" not in cleaned["feedback"].iloc[2]

        cleaned, _ = TRANSFORMER_REGISTRY["redact_pii"].transform(cleaned, {"column": "feedback"})
        assert "[EMAIL]" in cleaned["feedback"].iloc[0]
        assert "student1@cadt.edu.kh" not in cleaned["feedback"].iloc[0]
        assert "[IP]" in cleaned["feedback"].iloc[3]

        cleaned, _ = TRANSFORMER_REGISTRY["deduplicate_text"].transform(cleaned, {"column": "feedback"})
        assert len(cleaned) == 3  # 1 normalized duplicate removed

        # Verify generated Python script compiles cleanly & Markdown report renders key sections
        py_script = generate_python_cleaning_script("messy_ngo", audit, source_filename="messy.jsonl")
        compile(py_script, "clean_messy_ngo.py", "exec")
        assert "redact_pii" in py_script or "[EMAIL]" in py_script

        md_report = generate_markdown_health_report("messy_ngo", audit, source_filename="messy.jsonl")
        assert "# Data Health Report: `messy_ngo`" in md_report
        assert "PII Alert" in md_report
