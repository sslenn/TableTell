"""
Universal file ingestion pipeline for TableTell.
Preserves immutable raw dataset and converts tabular, semi-structured,
and text-rich files into analytical Parquet format.
"""

from pathlib import Path
from typing import Dict, Any, Tuple
import pandas as pd
from app.ingestion.schema_inference import normalize_column_name
from app.ingestion.universal_reader import read_universal_file
from app.storage.parquet_store import parquet_store


def read_tabular_file(file_content: bytes, filename: str) -> pd.DataFrame:
    """
    Safely reads tabular, semi-structured, or text-rich file content with
    multi-encoding fallback and malformed line tolerance.
    """
    df, _ = read_universal_file(file_content, filename)
    return df


def ingest_file_to_storage(
    file_content: bytes,
    filename: str,
    dataset_id: str,
) -> Tuple[Path, Path, pd.DataFrame]:
    """
    1. Preserves raw file immutably in data_lake/raw/
    2. Parses CSV, TSV, Excel, Parquet, JSON, JSONL/NDJSON, XML, or Log files
    3. Standardizes column headers to snake_case
    4. Writes version 1 Parquet file in data_lake/processed/
    5. Also writes legacy alias in data_lake/ for backward compatibility
    Returns: (raw_path, parquet_path, df)
    """
    ext = Path(filename).suffix.lstrip(".") or "csv"
    raw_path = parquet_store.get_raw_path(dataset_id, extension=ext)

    # Save raw file content immutably
    with open(raw_path, "wb") as f:
        f.write(file_content)

    # Parse dataframe safely using universal reader
    df, _meta = read_universal_file(file_content, filename)

    # Standardize column headers (ensure uniqueness after normalization)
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

    # Save initial Version 1 Parquet
    v1_parquet_path = parquet_store.get_version_parquet_path(dataset_id, version=1)
    df.to_parquet(v1_parquet_path, engine="pyarrow", index=False)

    # Save legacy alias in base data_lake for full backward compatibility
    legacy_path = parquet_store.get_legacy_parquet_path(dataset_id)
    df.to_parquet(legacy_path, engine="pyarrow", index=False)

    return raw_path, v1_parquet_path, df
