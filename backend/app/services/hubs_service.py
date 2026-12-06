"""
Open Data Hub Connectors for TableTell:
1. Hugging Face Hub (zero-auth search, 2-second Quick Health Peek, smart-capped Parquet streaming)
2. Kaggle Hub (per-user BYOK headers, upfront size check, 250 MB Zip-Bomb guard)
3. Direct URL / GitHub Raw (per-hop HTTPS + global-IP SSRF guard, 100 MB byte cap)
4. 7-day automatic cache eviction for unpinned hub imports
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, AsyncGenerator, Dict, List, Optional, Tuple
from urllib.parse import urljoin, urlparse
import io
import ipaddress
import re
import socket
import tempfile
import uuid
import zipfile

import httpx
import pandas as pd

from app.core.config import settings
from app.ingestion.csv_reader import ingest_file_to_storage
from app.ingestion.schema_inference import normalize_column_name
from app.ingestion.universal_reader import SUPPORTED_UNIVERSAL_EXTENSIONS, _serialize_nested_values
from app.profiling.profiler import dataset_profiler
from app.quality.scoring import quality_scoring_engine
from app.services.dataset_service import dataset_service
from app.storage.metadata_repo import metadata_repo
from app.storage.parquet_store import parquet_store

MAX_HUB_DOWNLOAD_BYTES = 100 * 1024 * 1024  # 100 MB download cap
MAX_ZIP_UNCOMPRESSED_BYTES = 250 * 1024 * 1024  # 250 MB Zip-Bomb cap
MAX_HUB_ROWS = 100_000
MAX_REDIRECT_HOPS = 3
HUB_TTL_DAYS = 7

_GITHUB_BLOB_RE = re.compile(
    r"^https://github\.com/([^/]+)/([^/]+)/blob/([^/]+)/(.+)$",
    re.IGNORECASE,
)


def normalize_direct_url(raw_url: str) -> str:
    """Converts GitHub blob URLs to raw.githubusercontent.com URLs."""
    url = (raw_url or "").strip()
    m = _GITHUB_BLOB_RE.match(url)
    if m:
        org, repo, branch, path = m.groups()
        return f"https://raw.githubusercontent.com/{org}/{repo}/{branch}/{path}"
    return url


def validate_safe_https_url(url: str) -> str:
    """
    Strictly validates that `url` uses https:// and resolves ONLY to globally routable
    public IP addresses (blocking loopback, RFC1918 private, link-local / cloud metadata).
    """
    parsed = urlparse(url)
    if parsed.scheme.lower() != "https":
        raise ValueError("Only HTTPS URLs are permitted for remote dataset imports.")
    host = (parsed.hostname or "").strip()
    if not host:
        raise ValueError("URL must contain a valid hostname.")
    if host.lower() in ("localhost", "localhost.localdomain"):
        raise ValueError("Private or local hostnames are blocked.")

    try:
        addr_info = socket.getaddrinfo(host, parsed.port or 443, type=socket.SOCK_STREAM)
    except socket.gaierror as e:
        raise ValueError(f"Could not resolve hostname '{host}': {e}")

    if not addr_info:
        raise ValueError(f"No IP addresses resolved for '{host}'.")

    for entry in addr_info:
        ip_str = entry[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if not ip_obj.is_global:
            raise ValueError(f"Blocked non-public IP address ({ip_str}) for SSRF protection.")

    return url


async def fetch_safe_https_bytes(
    url: str,
    max_bytes: int = MAX_HUB_DOWNLOAD_BYTES,
    headers: Optional[Dict[str, str]] = None,
    auth: Optional[Tuple[str, str]] = None,
    timeout: float = 30.0,
) -> Tuple[bytes, str]:
    """
    Streams an HTTPS resource with:
    - Per-hop SSRF validation (follow_redirects=False, max 3 hops)
    - Strict Content-Length + streamed byte cap (`max_bytes`)
    Returns (content_bytes, final_url).
    """
    current_url = validate_safe_https_url(normalize_direct_url(url))

    async with httpx.AsyncClient(follow_redirects=False, timeout=timeout) as client:
        for _hop in range(MAX_REDIRECT_HOPS + 1):
            async with client.stream("GET", current_url, headers=headers, auth=auth) as resp:
                if resp.status_code in (301, 302, 303, 307, 308):
                    loc = resp.headers.get("location")
                    if not loc:
                        raise ValueError("Redirect response missing Location header.")
                    next_url = urljoin(current_url, loc)
                    current_url = validate_safe_https_url(next_url)
                    continue

                if resp.status_code >= 400:
                    raise ValueError(f"Remote server returned HTTP {resp.status_code} for {current_url}")

                content_len = resp.headers.get("content-length")
                if content_len and content_len.isdigit() and int(content_len) > max_bytes:
                    mb = round(int(content_len) / (1024 * 1024), 1)
                    raise ValueError(f"Remote file ({mb} MB) exceeds the {max_bytes // (1024 * 1024)} MB safety limit.")

                chunks: List[bytes] = []
                total = 0
                async for chunk in resp.aiter_bytes(chunk_size=65536):
                    total += len(chunk)
                    if total > max_bytes:
                        raise ValueError(
                            f"Download aborted: exceeded {max_bytes // (1024 * 1024)} MB safety limit."
                        )
                    chunks.append(chunk)
                return b"".join(chunks), current_url

    raise ValueError(f"Exceeded maximum redirect hops ({MAX_REDIRECT_HOPS}).")


def extract_primary_file_from_zip(
    zip_bytes: bytes,
    max_uncompressed_bytes: int = MAX_ZIP_UNCOMPRESSED_BYTES,
) -> Tuple[str, bytes]:
    """
    Safely inspects a zip archive with a Zip-Bomb guard (max 250 MB uncompressed)
    and extracts the largest supported dataset file.
    """
    try:
        zf = zipfile.ZipFile(io.BytesIO(zip_bytes))
    except zipfile.BadZipFile as e:
        raise ValueError(f"Invalid zip archive: {e}")

    with zf:
        total_uncompressed = 0
        candidates: List[zipfile.ZipInfo] = []
        for info in zf.infolist():
            if info.is_dir():
                continue
            total_uncompressed += info.file_size
            if total_uncompressed > max_uncompressed_bytes:
                raise ValueError(
                    f"Zip archive rejected (Zip-Bomb guard): uncompressed size exceeds "
                    f"{max_uncompressed_bytes // (1024 * 1024)} MB."
                )
            ext = Path(info.filename).suffix.lower()
            if ext in SUPPORTED_UNIVERSAL_EXTENSIONS and not info.filename.startswith("__MACOSX"):
                candidates.append(info)

        if not candidates:
            raise ValueError(
                "No supported data files (.csv, .parquet, .json, .jsonl, .xlsx, .xml, .tsv) found inside archive."
            )

        # Pick the largest supported dataset file
        target = max(candidates, key=lambda i: i.file_size)
        raw_bytes = zf.read(target.filename)
        if len(raw_bytes) > max_uncompressed_bytes:
            raise ValueError("Extracted file exceeded uncompressed safety limit.")
        return Path(target.filename).name, raw_bytes


def evict_expired_hub_datasets() -> int:
    """Removes unpinned hub-imported datasets older than 7 days to keep VPS disk clean."""
    expired = metadata_repo.list_expired_hub_datasets()
    evicted = 0
    for item in expired:
        try:
            dataset_service.delete_dataset(item["id"], owner_id=item.get("owner_id"))
            evicted += 1
        except Exception:
            continue
    return evicted


def _slugify_dataset_id(prefix: str, raw_name: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9_]", "_", raw_name.lower())
    clean = re.sub(r"_+", "_", clean).strip("_")[:40] or "dataset"
    return f"{prefix}_{clean}_{uuid.uuid4().hex[:6]}"


def _register_dataframe_as_hub_dataset(
    df: pd.DataFrame,
    dataset_id: str,
    display_name: str,
    original_filename: str,
    source_format: str,
    source_type: str,
    source_uri: str,
    owner_id: str,
    is_sampled: bool,
    description: str,
) -> Dict[str, Any]:
    """Normalizes headers, saves Parquet, profiles, scores, and registers a hub dataset with 7-day TTL."""
    df, _ = _serialize_nested_values(df)

    # Deduplicate & normalize column headers
    seen: Dict[str, int] = {}
    clean_cols = []
    for c in df.columns:
        base = normalize_column_name(str(c))
        if base in seen:
            seen[base] += 1
            clean_cols.append(f"{base}_{seen[base]}")
        else:
            seen[base] = 0
            clean_cols.append(base)
    df.columns = clean_cols

    v1_path = parquet_store.get_version_parquet_path(dataset_id, version=1)
    df.to_parquet(v1_path, engine="pyarrow", index=False)
    legacy_path = parquet_store.get_legacy_parquet_path(dataset_id)
    df.to_parquet(legacy_path, engine="pyarrow", index=False)

    profile = dataset_profiler.profile_parquet(v1_path)
    audit = quality_scoring_engine.evaluate_quality(profile, dataset_id, version=1)
    expires_at = (datetime.now(timezone.utc) + timedelta(days=HUB_TTL_DAYS)).isoformat()

    metadata_repo.create_dataset(
        dataset_id=dataset_id,
        name=display_name,
        original_filename=original_filename,
        source_format=source_format,
        raw_storage_path=str(v1_path),
        description=description,
        owner_id=owner_id or "public",
        source_type=source_type,
        source_uri=source_uri,
        is_sampled=is_sampled,
        is_pinned=False,
        expires_at=expires_at,
    )
    metadata_repo.create_version(
        dataset_id=dataset_id,
        version=1,
        storage_path=str(v1_path),
        row_count=profile["total_rows"],
        col_count=profile["total_cols"],
        size_bytes=v1_path.stat().st_size,
        schema={"columns": profile["column_names"], "dtypes": profile["dtypes"]},
        profiling=profile,
        quality_score=audit.data_health_score,
        quality_report=audit.model_dump(),
        changelog=[f"Imported from {source_type}: {source_uri}" + (" (sampled to 100k rows)" if is_sampled else "")],
    )
    return {
        "dataset_id": dataset_id,
        "total_rows": profile["total_rows"],
        "total_cols": profile["total_cols"],
        "data_health_score": audit.data_health_score,
        "is_sampled": is_sampled,
        "expires_at": expires_at,
    }


class HubsService:
    async def search_huggingface(self, query: str = "", limit: int = 18) -> List[Dict[str, Any]]:
        params: Dict[str, Any] = {
            "limit": min(max(limit, 1), 30),
            "sort": "downloads",
            "direction": "-1",
            "full": "false",
        }
        if query.strip():
            params["search"] = query.strip()

        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get("https://huggingface.co/api/datasets", params=params)
            resp.raise_for_status()
            items = resp.json()

        results: List[Dict[str, Any]] = []
        for item in items:
            repo_id = item.get("id") or item.get("_id") or ""
            if not repo_id:
                continue
            tags = item.get("tags") or []
            results.append(
                {
                    "provider": "huggingface",
                    "id": repo_id,
                    "title": repo_id.split("/")[-1].replace("-", " ").replace("_", " ").title(),
                    "author": item.get("author") or (repo_id.split("/")[0] if "/" in repo_id else "community"),
                    "description": (item.get("description") or "").strip()[:220],
                    "downloads": int(item.get("downloads") or 0),
                    "likes": int(item.get("likes") or 0),
                    "tags": [t for t in tags if not t.startswith("region:")][:6],
                    "gated": bool(item.get("gated")),
                    "source_url": f"https://huggingface.co/datasets/{repo_id}",
                }
            )
        return results

    async def inspect_huggingface(self, repo_id: str) -> Dict[str, Any]:
        async with httpx.AsyncClient(timeout=12.0) as client:
            splits_resp = await client.get(
                "https://datasets-server.huggingface.co/splits",
                params={"dataset": repo_id},
            )
            parquet_resp = await client.get(
                "https://datasets-server.huggingface.co/parquet",
                params={"dataset": repo_id},
            )

        splits = splits_resp.json().get("splits", []) if splits_resp.status_code == 200 else []
        parquet_files = parquet_resp.json().get("parquet_files", []) if parquet_resp.status_code == 200 else []

        return {
            "repo_id": repo_id,
            "splits": splits[:12],
            "parquet_files": [
                {
                    "config": pf.get("config"),
                    "split": pf.get("split"),
                    "url": pf.get("url"),
                    "size_bytes": pf.get("size", 0),
                }
                for pf in parquet_files[:12]
            ],
        }

    async def peek_huggingface_health(
        self,
        repo_id: str,
        config: Optional[str] = None,
        split: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        2-Second Quick Health Peek: fetches 100 sample rows via HF Dataset Viewer Rows API,
        runs TableTell's profiler + quality rules in-memory, and returns instant health badges
        before the user downloads anything.
        """
        async with httpx.AsyncClient(timeout=12.0) as client:
            if not config or not split:
                sp_resp = await client.get(
                    "https://datasets-server.huggingface.co/splits",
                    params={"dataset": repo_id},
                )
                if sp_resp.status_code != 200:
                    raise ValueError("This Hugging Face dataset does not have Dataset Viewer preview enabled.")
                splits = sp_resp.json().get("splits") or []
                if not splits:
                    raise ValueError("No readable splits found for this dataset.")
                config = config or splits[0].get("config", "default")
                split = split or splits[0].get("split", "train")

            rows_resp = await client.get(
                "https://datasets-server.huggingface.co/rows",
                params={
                    "dataset": repo_id,
                    "config": config,
                    "split": split,
                    "offset": 0,
                    "length": 100,
                },
            )
            if rows_resp.status_code != 200:
                raise ValueError(f"Could not peek rows from Hugging Face (HTTP {rows_resp.status_code}).")

            payload = rows_resp.json()
            raw_rows = [r.get("row", {}) for r in (payload.get("rows") or []) if isinstance(r, dict)]
            num_rows_total = int(payload.get("num_rows_total") or len(raw_rows))

        if not raw_rows:
            raise ValueError("Preview returned 0 rows.")

        df = pd.DataFrame(raw_rows)
        df, nested_cols = _serialize_nested_values(df)

        with tempfile.TemporaryDirectory() as tmp:
            tmp_pq = Path(tmp) / "peek.parquet"
            df.to_parquet(tmp_pq, engine="pyarrow", index=False)
            profile = dataset_profiler.profile_parquet(tmp_pq)
            audit = quality_scoring_engine.evaluate_quality(profile, repo_id, version=1)

        pii_hits = sum((c.pii_stats or {}).get("total_pii_rows", 0) for c in audit.columns)
        html_hits = sum((c.text_stats or {}).get("html_tag_rows", 0) for c in audit.columns)
        dup_text_hits = sum((c.text_stats or {}).get("normalized_duplicate_rows", 0) for c in audit.columns)
        avg_null_pct = round(
            sum(c.null_pct for c in audit.columns) / max(1, len(audit.columns)), 1
        )
        warnings = [iss.evidence for iss in audit.structured_issues[:4]]

        return {
            "repo_id": repo_id,
            "config": config,
            "split": split,
            "num_rows_total": num_rows_total,
            "sample_rows_analyzed": len(df),
            "col_count": len(df.columns),
            "will_sample_on_import": num_rows_total > MAX_HUB_ROWS,
            "estimated_health_score": audit.data_health_score,
            "avg_null_pct": avg_null_pct,
            "pii_hits": pii_hits,
            "html_noise_hits": html_hits,
            "duplicate_text_hits": dup_text_hits,
            "nested_json_cols": nested_cols,
            "top_warnings": warnings,
        }

    async def import_huggingface_stream(
        self,
        repo_id: str,
        owner_id: str,
        config: Optional[str] = None,
        split: Optional[str] = None,
        max_rows: int = MAX_HUB_ROWS,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        evict_expired_hub_datasets()
        cap = min(max(max_rows, 100), MAX_HUB_ROWS)

        yield {"stage": "fetching", "progress_pct": 10, "message": f"Inspecting Hugging Face dataset '{repo_id}'…"}
        info = await self.inspect_huggingface(repo_id)
        parquet_files = info.get("parquet_files") or []

        target_pf = None
        if parquet_files:
            for pf in parquet_files:
                if (not config or pf["config"] == config) and (not split or pf["split"] == split):
                    target_pf = pf
                    break
            target_pf = target_pf or parquet_files[0]

        df: Optional[pd.DataFrame] = None
        is_sampled = False

        if target_pf and target_pf.get("url") and (target_pf.get("size_bytes", 0) <= MAX_HUB_DOWNLOAD_BYTES):
            yield {
                "stage": "fetching",
                "progress_pct": 35,
                "message": f"Downloading Parquet shard ({target_pf['config']}/{target_pf['split']})…",
            }
            raw_bytes, _ = await fetch_safe_https_bytes(target_pf["url"], max_bytes=MAX_HUB_DOWNLOAD_BYTES)
            yield {"stage": "parsing", "progress_pct": 60, "message": "Reading Parquet & applying smart row cap…"}
            df = pd.read_parquet(io.BytesIO(raw_bytes))
            if len(df) > cap:
                df = df.head(cap)
                is_sampled = True
        else:
            # Smart-sampled fallback via HF Rows API (up to 500 rows fast when shard > 100 MB)
            sp_list = info.get("splits") or []
            cfg = config or (sp_list[0].get("config", "default") if sp_list else "default")
            spl = split or (sp_list[0].get("split", "train") if sp_list else "train")
            yield {
                "stage": "fetching",
                "progress_pct": 35,
                "message": f"Large dataset detected — smart-sampling rows from {cfg}/{spl}…",
            }
            collected: List[Dict[str, Any]] = []
            async with httpx.AsyncClient(timeout=15.0) as client:
                for offset in range(0, min(cap, 1000), 100):
                    r = await client.get(
                        "https://datasets-server.huggingface.co/rows",
                        params={"dataset": repo_id, "config": cfg, "split": spl, "offset": offset, "length": 100},
                    )
                    if r.status_code != 200:
                        break
                    batch = [row.get("row", {}) for row in (r.json().get("rows") or [])]
                    if not batch:
                        break
                    collected.extend(batch)
                    if len(batch) < 100:
                        break
            if not collected:
                raise ValueError(f"Could not stream rows for Hugging Face dataset '{repo_id}'.")
            df = pd.DataFrame(collected)
            is_sampled = True

        yield {"stage": "profiling", "progress_pct": 80, "message": "Profiling columns, text health & PII…"}
        ds_id = _slugify_dataset_id("hf", repo_id)
        summary = _register_dataframe_as_hub_dataset(
            df=df,
            dataset_id=ds_id,
            display_name=f"{repo_id} (HF)",
            original_filename=f"{ds_id}.parquet",
            source_format="parquet",
            source_type="huggingface",
            source_uri=f"https://huggingface.co/datasets/{repo_id}",
            owner_id=owner_id,
            is_sampled=is_sampled,
            description=f"Imported from Hugging Face Hub: {repo_id}",
        )
        yield {"stage": "ready", "progress_pct": 100, "message": "Dataset imported and audited!", **summary}

    async def search_kaggle(
        self,
        query: str,
        username: str,
        api_key: str,
        limit: int = 18,
    ) -> List[Dict[str, Any]]:
        if not username or not api_key:
            raise ValueError("Kaggle BYOK credentials (X-Kaggle-Username and X-Kaggle-Key) are required.")

        params: Dict[str, Any] = {"pageSize": min(max(limit, 1), 25), "sortBy": "hottest"}
        if query.strip():
            params["search"] = query.strip()

        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(
                "https://www.kaggle.com/api/v1/datasets/list",
                params=params,
                auth=(username.strip(), api_key.strip()),
            )
            if resp.status_code == 401:
                raise ValueError("Invalid Kaggle credentials. Please check your Kaggle Username and API Key.")
            resp.raise_for_status()
            items = resp.json()

        results: List[Dict[str, Any]] = []
        for item in items:
            ref = item.get("ref") or ""
            total_bytes = int(item.get("totalBytes") or 0)
            results.append(
                {
                    "provider": "kaggle",
                    "id": ref,
                    "title": item.get("title") or ref,
                    "author": item.get("creatorName") or (ref.split("/")[0] if "/" in ref else "kaggle"),
                    "description": (item.get("subtitle") or "").strip()[:220],
                    "downloads": int(item.get("downloadCount") or 0),
                    "likes": int(item.get("voteCount") or 0),
                    "size_bytes": total_bytes,
                    "over_limit": total_bytes > MAX_HUB_DOWNLOAD_BYTES,
                    "tags": [t.get("name", "") for t in (item.get("tags") or []) if isinstance(t, dict)][:5],
                    "source_url": f"https://www.kaggle.com/datasets/{ref}",
                }
            )
        return results

    async def import_kaggle_stream(
        self,
        dataset_ref: str,
        username: str,
        api_key: str,
        owner_id: str,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        if not username or not api_key:
            raise ValueError("Kaggle BYOK credentials are required.")
        if "/" not in dataset_ref:
            raise ValueError("Kaggle dataset reference must be in 'owner/dataset-slug' format.")

        evict_expired_hub_datasets()
        yield {"stage": "fetching", "progress_pct": 15, "message": f"Checking Kaggle archive '{dataset_ref}'…"}
        download_url = f"https://www.kaggle.com/api/v1/datasets/download/{dataset_ref}"

        yield {"stage": "fetching", "progress_pct": 35, "message": "Streaming Kaggle archive (100 MB cap)…"}
        zip_bytes, _ = await fetch_safe_https_bytes(
            download_url,
            max_bytes=MAX_HUB_DOWNLOAD_BYTES,
            auth=(username.strip(), api_key.strip()),
            timeout=45.0,
        )

        yield {"stage": "parsing", "progress_pct": 60, "message": "Validating archive (Zip-Bomb guard) & extracting…"}
        filename, extracted_bytes = extract_primary_file_from_zip(zip_bytes)

        ds_id = _slugify_dataset_id("kg", dataset_ref)
        _, v1_path, df = ingest_file_to_storage(extracted_bytes, filename, ds_id)
        is_sampled = False
        if len(df) > MAX_HUB_ROWS:
            df = df.head(MAX_HUB_ROWS)
            is_sampled = True

        yield {"stage": "profiling", "progress_pct": 82, "message": "Profiling columns, text health & PII…"}
        summary = _register_dataframe_as_hub_dataset(
            df=df,
            dataset_id=ds_id,
            display_name=f"{dataset_ref} (Kaggle)",
            original_filename=filename,
            source_format=Path(filename).suffix.lstrip(".") or "csv",
            source_type="kaggle",
            source_uri=f"https://www.kaggle.com/datasets/{dataset_ref}",
            owner_id=owner_id,
            is_sampled=is_sampled,
            description=f"Imported from Kaggle: {dataset_ref}",
        )
        yield {"stage": "ready", "progress_pct": 100, "message": "Kaggle dataset imported and audited!", **summary}

    async def import_direct_url_stream(
        self,
        url: str,
        owner_id: str,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        evict_expired_hub_datasets()
        normalized = normalize_direct_url(url)
        yield {"stage": "fetching", "progress_pct": 15, "message": "Validating HTTPS & SSRF safety…"}
        validate_safe_https_url(normalized)

        yield {"stage": "fetching", "progress_pct": 40, "message": "Downloading remote dataset (100 MB cap)…"}
        raw_bytes, final_url = await fetch_safe_https_bytes(normalized, max_bytes=MAX_HUB_DOWNLOAD_BYTES, timeout=40.0)

        url_path = Path(urlparse(final_url).path)
        filename = url_path.name or "remote_dataset.csv"
        if Path(filename).suffix.lower() not in SUPPORTED_UNIVERSAL_EXTENSIONS:
            filename = f"{filename}.csv"

        yield {"stage": "parsing", "progress_pct": 65, "message": f"Parsing {filename} into Parquet…"}
        ds_id = _slugify_dataset_id("url", Path(filename).stem)
        _, _, df = ingest_file_to_storage(raw_bytes, filename, ds_id)
        is_sampled = False
        if len(df) > MAX_HUB_ROWS:
            df = df.head(MAX_HUB_ROWS)
            is_sampled = True

        yield {"stage": "profiling", "progress_pct": 85, "message": "Profiling columns, text health & PII…"}
        summary = _register_dataframe_as_hub_dataset(
            df=df,
            dataset_id=ds_id,
            display_name=f"{Path(filename).stem} (URL)",
            original_filename=filename,
            source_format=Path(filename).suffix.lstrip(".") or "csv",
            source_type="url",
            source_uri=final_url,
            owner_id=owner_id,
            is_sampled=is_sampled,
            description=f"Imported from URL: {final_url}",
        )
        yield {"stage": "ready", "progress_pct": 100, "message": "Remote dataset imported and audited!", **summary}


hubs_service = HubsService()
