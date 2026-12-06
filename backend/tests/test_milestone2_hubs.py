"""
Automated verification tests for Milestone 2:
- Per-hop SSRF URL validation (blocks http, localhost, loopback, RFC1918, cloud metadata)
- GitHub blob -> raw URL normalization
- Zip-Bomb guard (rejects oversized uncompressed payloads, extracts valid CSV/JSONL)
- 7-day hub cache eviction respects pinned flag
- FastAPI router registration check for /api/hubs/* and /api/datasets/{id}/export-recipe
"""

from datetime import datetime, timedelta, timezone
import io
import tempfile
import zipfile
from pathlib import Path

from app.services.hubs_service import (
    normalize_direct_url,
    validate_safe_https_url,
    extract_primary_file_from_zip,
)
from app.storage.metadata_repo import MetadataRepository


def test_ssrf_url_guard_and_github_normalization():
    # GitHub blob -> raw conversion
    raw = normalize_direct_url("https://github.com/org/repo/blob/main/data/survey.jsonl")
    assert raw == "https://raw.githubusercontent.com/org/repo/main/data/survey.jsonl"

    # Must block non-HTTPS, localhost, loopback, private, and metadata IPs
    blocked_urls = [
        "http://example.com/data.csv",
        "https://localhost/data.csv",
        "https://127.0.0.1/data.csv",
        "https://169.254.169.254/latest/meta-data/",
        "https://10.0.0.1/internal.csv",
        "https://192.168.1.5/secret.json",
    ]
    for bad in blocked_urls:
        try:
            validate_safe_https_url(bad)
            raise AssertionError(f"Expected SSRF guard to block {bad}")
        except ValueError:
            pass


def test_zip_bomb_guard_and_extraction():
    # Valid zip extraction
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("README.txt", "ignore me")
        zf.writestr("students.csv", "id,score\n1,95\n2,88\n")
    fname, content = extract_primary_file_from_zip(buf.getvalue())
    assert fname == "students.csv"
    assert b"95" in content

    # Oversized uncompressed zip triggers Zip-Bomb guard (using small threshold for fast test)
    big_buf = io.BytesIO()
    with zipfile.ZipFile(big_buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("bomb.csv", "a" * 50_000)
    try:
        extract_primary_file_from_zip(big_buf.getvalue(), max_uncompressed_bytes=10_000)
        raise AssertionError("Expected Zip-Bomb guard to reject archive")
    except ValueError as e:
        assert "Zip-Bomb" in str(e)


def test_hub_7day_eviction_and_pinning():
    with tempfile.TemporaryDirectory() as tmp:
        repo = MetadataRepository(db_path=Path(tmp) / "test_meta.db")
        past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        future = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()

        repo.create_dataset(
            dataset_id="hf_expired_unpinned",
            name="Expired HF",
            original_filename="a.parquet",
            source_format="parquet",
            source_type="huggingface",
            source_uri="https://huggingface.co/datasets/a",
            is_pinned=False,
            expires_at=past,
        )
        repo.create_dataset(
            dataset_id="hf_expired_pinned",
            name="Pinned HF",
            original_filename="b.parquet",
            source_format="parquet",
            source_type="huggingface",
            source_uri="https://huggingface.co/datasets/b",
            is_pinned=False,
            expires_at=past,
        )
        repo.set_dataset_pinned("hf_expired_pinned", True)

        repo.create_dataset(
            dataset_id="hf_fresh",
            name="Fresh HF",
            original_filename="c.parquet",
            source_format="parquet",
            source_type="huggingface",
            source_uri="https://huggingface.co/datasets/c",
            is_pinned=False,
            expires_at=future,
        )

        expired_ids = [d["id"] for d in repo.list_expired_hub_datasets()]
        assert expired_ids == ["hf_expired_unpinned"]


def test_router_endpoints_registered():
    from app.api.hubs import router as hubs_router
    from app.api.datasets import router as datasets_router

    hub_paths = {getattr(r, "path", "") for r in hubs_router.routes}
    ds_paths = {getattr(r, "path", "") for r in datasets_router.routes}
    assert "/hubs/search" in hub_paths
    assert "/hubs/import/stream" in hub_paths
    assert "/datasets/{dataset_id}/export-recipe" in ds_paths
    assert "/datasets/{dataset_id}/pin" in ds_paths
