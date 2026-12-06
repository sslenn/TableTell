"""
Universal Semi-Structured, Text-Rich & Tabular Ingestion Reader for TableTell.
Supports CSV, TSV, Excel, Parquet, JSON, JSONL/NDJSON, XML, and Log files,
normalizing all records safely into PyArrow/Parquet-compatible DataFrames.
"""

from __future__ import annotations

from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Tuple
import io
import json
import re
import xml.etree.ElementTree as ET
import pandas as pd

from app.core.exceptions import InvalidFileError

SUPPORTED_UNIVERSAL_EXTENSIONS = {
    ".csv",
    ".tsv",
    ".parquet",
    ".xlsx",
    ".xls",
    ".json",
    ".jsonl",
    ".ndjson",
    ".xml",
    ".log",
}

_ENVELOPE_KEYS = ("data", "items", "records", "results", "rows", "entries", "events")
_LOG_LINE_RE = re.compile(
    r"^(?P<timestamp>\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?\s*"
    r"(?:\[?(?P<level>TRACE|DEBUG|INFO|WARN|WARNING|ERROR|CRITICAL|FATAL)\]?)?\s*"
    r"(?P<message>.*)$",
    re.IGNORECASE,
)


def _decode_text_bytes(file_content: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "latin-1", "cp1252"):
        try:
            return file_content.decode(enc)
        except UnicodeDecodeError:
            continue
    return file_content.decode("utf-8", errors="replace")


def _serialize_nested_values(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[str]]:
    """
    Converts any cell containing Python dict/list into compact JSON strings so
    PyArrow Parquet writing never crashes on heterogeneous nested structures.
    Returns (safe_df, list_of_nested_column_names).
    """
    nested_cols: List[str] = []
    if df.empty:
        return df, nested_cols

    for col in df.columns:
        if df[col].dtype == "object":
            sample = df[col].dropna().head(50)
            has_nested = any(isinstance(v, (dict, list)) for v in sample)
            if has_nested:
                nested_cols.append(str(col))
                df[col] = df[col].apply(
                    lambda v: json.dumps(v, ensure_ascii=False)
                    if isinstance(v, (dict, list))
                    else v
                )
    return df, nested_cols


def _read_delimited(file_content: bytes, sep: str = ",") -> pd.DataFrame:
    encodings = ["utf-8", "utf-8-sig", "latin-1", "cp1252"]
    last_error = None
    for enc in encodings:
        try:
            return pd.read_csv(
                io.BytesIO(file_content),
                encoding=enc,
                sep=sep,
                on_bad_lines="skip",
            )
        except Exception as e:
            last_error = e
            continue
    raise InvalidFileError(f"Failed to parse delimited file with supported encodings: {last_error}")


def _read_jsonl(file_content: bytes, max_rows: int) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    text = _decode_text_bytes(file_content)
    records: List[Dict[str, Any]] = []
    malformed_lines = 0
    truncated = False

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if len(records) >= max_rows:
            truncated = True
            break
        try:
            parsed = json.loads(line)
            if isinstance(parsed, dict):
                records.append(parsed)
            else:
                records.append({"value": parsed})
        except json.JSONDecodeError:
            malformed_lines += 1

    if not records:
        raise InvalidFileError(
            f"No valid JSON objects found in JSONL file ({malformed_lines} malformed lines)."
        )

    df = pd.DataFrame(records)
    df, nested_cols = _serialize_nested_values(df)
    return df, {
        "source_modality": "semi_structured",
        "malformed_lines": malformed_lines,
        "nested_columns": nested_cols,
        "truncated": truncated,
    }


def _read_json(file_content: bytes, max_rows: int) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    text = _decode_text_bytes(file_content).strip()
    if not text:
        raise InvalidFileError("Uploaded JSON file is empty.")

    try:
        payload = json.loads(text)
    except json.JSONDecodeError:
        # Fallback: some users save newline-delimited JSON with a .json extension
        return _read_jsonl(file_content, max_rows=max_rows)

    records: List[Any]
    if isinstance(payload, list):
        records = payload
    elif isinstance(payload, dict):
        unwrapped = None
        for key in _ENVELOPE_KEYS:
            if isinstance(payload.get(key), list):
                unwrapped = payload[key]
                break
        if unwrapped is not None:
            records = unwrapped
        else:
            # Check if any top-level value is a list of dicts
            list_candidates = [v for v in payload.values() if isinstance(v, list) and v and isinstance(v[0], dict)]
            records = list_candidates[0] if list_candidates else [payload]
    else:
        records = [{"value": payload}]

    truncated = len(records) > max_rows
    records = records[:max_rows]
    normalized_records = [r if isinstance(r, dict) else {"value": r} for r in records]
    if not normalized_records:
        raise InvalidFileError("JSON file contains 0 records.")

    df = pd.DataFrame(normalized_records)
    df, nested_cols = _serialize_nested_values(df)
    return df, {
        "source_modality": "semi_structured",
        "malformed_lines": 0,
        "nested_columns": nested_cols,
        "truncated": truncated,
    }


def _xml_element_to_dict(elem: ET.Element) -> Dict[str, Any]:
    row: Dict[str, Any] = {}
    for k, v in elem.attrib.items():
        row[f"attr_{k}"] = v
    children = list(elem)
    if not children:
        text_val = (elem.text or "").strip()
        if text_val:
            row["value"] = text_val
        return row

    for child in children:
        tag = child.tag.split("}")[-1]  # strip XML namespace if present
        sub_children = list(child)
        if sub_children:
            val: Any = _xml_element_to_dict(child)
        else:
            val = (child.text or "").strip() or None
        if tag in row:
            if not isinstance(row[tag], list):
                row[tag] = [row[tag]]
            row[tag].append(val)
        else:
            row[tag] = val
    return row


def _read_xml(file_content: bytes, max_rows: int) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    text = _decode_text_bytes(file_content)
    try:
        root = ET.fromstring(text)
    except ET.ParseError as e:
        raise InvalidFileError(f"Failed to parse XML file: {e}")

    children = list(root)
    if not children:
        raise InvalidFileError("XML file has no child record elements.")

    # Pick the most frequent direct child tag as the record element
    tag_counts = Counter(c.tag for c in children)
    record_tag = tag_counts.most_common(1)[0][0]
    elements = [c for c in children if c.tag == record_tag]

    truncated = len(elements) > max_rows
    records = [_xml_element_to_dict(el) for el in elements[:max_rows]]
    df = pd.DataFrame(records)
    df, nested_cols = _serialize_nested_values(df)
    return df, {
        "source_modality": "semi_structured",
        "malformed_lines": 0,
        "nested_columns": nested_cols,
        "truncated": truncated,
    }


def _read_log(file_content: bytes, max_rows: int) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    text = _decode_text_bytes(file_content)
    non_empty = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if not non_empty:
        raise InvalidFileError("Log file is empty.")

    # Auto-detect JSON-lines logs
    if non_empty[0].startswith("{") and non_empty[0].endswith("}"):
        try:
            json.loads(non_empty[0])
            return _read_jsonl(file_content, max_rows=max_rows)
        except json.JSONDecodeError:
            pass

    truncated = len(non_empty) > max_rows
    rows: List[Dict[str, Any]] = []
    for idx, line in enumerate(non_empty[:max_rows], start=1):
        m = _LOG_LINE_RE.match(line)
        if m:
            rows.append(
                {
                    "line_number": idx,
                    "timestamp": m.group("timestamp") or None,
                    "level": (m.group("level") or "INFO").upper(),
                    "message": (m.group("message") or line).strip(),
                    "raw_line": line,
                }
            )
        else:
            rows.append(
                {
                    "line_number": idx,
                    "timestamp": None,
                    "level": "UNKNOWN",
                    "message": line,
                    "raw_line": line,
                }
            )

    df = pd.DataFrame(rows)
    return df, {
        "source_modality": "semi_structured",
        "malformed_lines": 0,
        "nested_columns": [],
        "truncated": truncated,
    }


def read_universal_file(
    file_content: bytes,
    filename: str,
    max_rows: int = 100_000,
) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Universal parser for tabular, semi-structured, and text-rich files.
    Returns (DataFrame, ingestion_metadata).
    """
    ext = Path(filename).suffix.lower()

    if ext == ".csv":
        df = _read_delimited(file_content, sep=",")
        df, nested_cols = _serialize_nested_values(df)
        return df, {"source_modality": "tabular", "malformed_lines": 0, "nested_columns": nested_cols, "truncated": False}

    if ext == ".tsv":
        df = _read_delimited(file_content, sep="\t")
        df, nested_cols = _serialize_nested_values(df)
        return df, {"source_modality": "tabular", "malformed_lines": 0, "nested_columns": nested_cols, "truncated": False}

    if ext in (".xlsx", ".xls"):
        try:
            df = pd.read_excel(io.BytesIO(file_content))
            df, nested_cols = _serialize_nested_values(df)
            return df, {"source_modality": "tabular", "malformed_lines": 0, "nested_columns": nested_cols, "truncated": False}
        except Exception as e:
            raise InvalidFileError(f"Failed to parse Excel file: {e}")

    if ext == ".parquet":
        try:
            df = pd.read_parquet(io.BytesIO(file_content))
            df, nested_cols = _serialize_nested_values(df)
            return df, {"source_modality": "tabular", "malformed_lines": 0, "nested_columns": nested_cols, "truncated": False}
        except Exception as e:
            raise InvalidFileError(f"Failed to parse Parquet file: {e}")

    if ext in (".jsonl", ".ndjson"):
        return _read_jsonl(file_content, max_rows=max_rows)

    if ext == ".json":
        return _read_json(file_content, max_rows=max_rows)

    if ext == ".xml":
        return _read_xml(file_content, max_rows=max_rows)

    if ext == ".log":
        return _read_log(file_content, max_rows=max_rows)

    raise InvalidFileError(f"Unsupported file format for: '{filename}'")
