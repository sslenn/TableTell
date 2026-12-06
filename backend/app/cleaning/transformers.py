"""
Modular, testable data transformation steps for TableTell.
"""

from abc import ABC, abstractmethod
from typing import Tuple, List, Dict, Any, Optional
import html as html_lib
import json
import re
import unicodedata
import pandas as pd
import numpy as np
from app.profiling.text_and_semi_structured import (
    PII_EMAIL_RE,
    PII_PHONE_RE,
    PII_IPV4_RE,
    PII_SSN_OR_CARD_RE,
)


class BaseTransformer(ABC):
    """Abstract base class for all data transformations."""
    
    @abstractmethod
    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        """
        Executes a transformation on a DataFrame.
        Returns: (transformed_df, changelog_message)
        """
        pass


class DropDuplicatesTransformer(BaseTransformer):
    """Removes exact duplicate rows or primary key collisions."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        initial_len = len(df)
        params = params or {}
        subset = params.get("subset")
        
        if subset:
            existing = [c for c in subset if c in df.columns]
            if existing:
                df = df.drop_duplicates(subset=existing, keep="first")
            else:
                df = df.drop_duplicates(keep="first")
        else:
            df = df.drop_duplicates(keep="first")

        dropped = initial_len - len(df)
        msg = f"Removed {dropped:,} duplicate records." if dropped > 0 else "No duplicate rows found."
        return df, msg


class DropMissingIdentifiersTransformer(BaseTransformer):
    """Drops rows missing critical identifier keys."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        initial_len = len(df)
        params = params or {}
        subset = params.get("subset", [])
        
        cols_lookup = {c.lower(): c for c in df.columns}
        matched = [cols_lookup[c.lower()] for c in subset if c.lower() in cols_lookup]

        if not matched:
            # Fallback to standard identifier names
            for default_k in ["transactionno", "customerno", "order_id", "account_id"]:
                if default_k in cols_lookup:
                    matched.append(cols_lookup[default_k])

        if matched:
            df = df.dropna(subset=matched)

        # Standardize customer id float artifacts like '12345.0' -> '12345'
        for col in matched:
            if "customer" in col.lower() or "id" in col.lower():
                def _clean_id(v):
                    if pd.isna(v):
                        return ""
                    s = str(v).strip()
                    if s.endswith(".0"):
                        s = s[:-2]
                    return s
                df[col] = df[col].apply(_clean_id)

        dropped = initial_len - len(df)
        msg = f"Dropped {dropped:,} rows with missing critical identifiers ({', '.join(matched)})." if dropped > 0 else "No missing identifier records to drop."
        return df, msg


class StandardizeDatesTransformer(BaseTransformer):
    """Parses mixed date strings into unified ISO datetime."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        target_col = params.get("date_col")

        if not target_col or target_col not in df.columns:
            for c in df.columns:
                if any(k in c.lower() for k in ["date", "timestamp", "time"]):
                    target_col = c
                    break

        if target_col and target_col in df.columns:
            if not pd.api.types.is_datetime64_any_dtype(df[target_col]):
                fmt1 = pd.to_datetime(df[target_col], format="%m.%d.%y", errors="coerce")
                fmt2 = pd.to_datetime(df[target_col], format="%m/%d/%Y", errors="coerce")
                fmt3 = pd.to_datetime(df[target_col], errors="coerce", format="mixed")
                df[target_col] = fmt1.fillna(fmt2).fillna(fmt3)
                return df, f"Standardized date formatting in column '{target_col}'."

        return df, "No date columns required standardization."


class CleanQuantitiesTransformer(BaseTransformer):
    """Sanitizes negative quantities, commas, and casts to float."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        target_col = params.get("qty_col")

        if not target_col or target_col not in df.columns:
            for c in df.columns:
                if any(k in c.lower() for k in ["quantity", "qty"]):
                    target_col = c
                    break

        if target_col and target_col in df.columns:
            cleaned = (
                df[target_col]
                .astype(str)
                .str.replace("-", "", regex=False)
                .str.replace(",", "", regex=False)
                .str.strip()
            )
            df[target_col] = pd.to_numeric(cleaned, errors="coerce").fillna(0.0)
            return df, f"Sanitized negative signs and non-numeric characters in '{target_col}'."

        return df, "No quantity columns required sanitization."


class ImputeMissingValuesTransformer(BaseTransformer):
    """Imputes remaining non-critical missing values."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        imputed_counts = 0

        for col in df.columns:
            null_count = int(df[col].isna().sum())
            if null_count > 0:
                if pd.api.types.is_numeric_dtype(df[col]):
                    med = float(df[col].median())
                    df[col] = df[col].fillna(med)
                    imputed_counts += null_count
                else:
                    df[col] = df[col].fillna("Unknown")
                    imputed_counts += null_count

        msg = f"Imputed {imputed_counts:,} non-critical missing values with median/Unknown." if imputed_counts > 0 else "No missing values required imputation."
        return df, msg


class NormalizeHeadersTransformer(BaseTransformer):
    """Standardizes column headers to snake_case."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        old_cols = list(df.columns)
        new_cols = []
        for c in old_cols:
            cleaned = str(c).strip().lower()
            cleaned = re.sub(r"[^\w\s]", "", cleaned)
            cleaned = re.sub(r"\s+", "_", cleaned)
            new_cols.append(cleaned or "column")
        df.columns = new_cols
        return df, "Normalized column headers to snake_case."


class StandardizeCategoriesTransformer(BaseTransformer):
    """Strips leading/trailing whitespace and normalizes formatting in categorical columns."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        cols_to_clean = [col] if col and col in df.columns else [
            c for c in df.columns if df[c].dtype == "object" or pd.api.types.is_string_dtype(df[c])
        ]

        cleaned_count = 0
        for c in cols_to_clean:
            if c in df.columns:
                df[c] = df[c].astype(str).str.strip()
                cleaned_count += 1

        msg = f"Standardized whitespace across {cleaned_count} categorical columns." if cleaned_count > 0 else "No categorical columns modified."
        return df, msg


class MergeCategoriesTransformer(BaseTransformer):
    """Merges near-duplicate or typo categories into canonical values."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        mappings = params.get("mappings", {})

        if col and col in df.columns and mappings:
            df[col] = df[col].replace(mappings)
            merged_count = len(mappings)
            return df, f"Merged {merged_count} category variants/typos into canonical values in '{col}'."

        return df, "No categorical merges applied."


class FlattenNestedJsonTransformer(BaseTransformer):
    """Flattens stringified JSON object columns into clean snake_case columns (max depth 2)."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        if not col or col not in df.columns:
            return df, "No nested JSON column found to flatten."

        parsed_rows = []
        valid_count = 0
        for val in df[col]:
            if isinstance(val, dict):
                parsed_rows.append(val)
                valid_count += 1
            elif isinstance(val, str) and val.strip().startswith("{"):
                try:
                    obj = json.loads(val)
                    if isinstance(obj, dict):
                        parsed_rows.append(obj)
                        valid_count += 1
                    else:
                        parsed_rows.append({})
                except Exception:
                    parsed_rows.append({})
            else:
                parsed_rows.append({})

        if valid_count == 0:
            return df, f"No valid JSON objects found in '{col}' to flatten."

        flat = pd.json_normalize(parsed_rows, sep="_", max_level=2)
        if flat.empty:
            return df, f"Nested JSON in '{col}' produced no flat columns."

        new_cols = []
        for c in flat.columns:
            clean_key = re.sub(r"[^a-zA-Z0-9_]", "_", str(c).strip().lower())
            clean_key = re.sub(r"_+", "_", clean_key).strip("_") or "field"
            target_name = f"{col}_{clean_key}"
            # Ensure nested lists/dicts inside flattened leaf remain JSON strings
            series = flat[c].apply(
                lambda v: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v
            )
            df[target_name] = series.values
            new_cols.append(target_name)

        df = df.drop(columns=[col])
        return df, f"Flattened nested JSON column '{col}' into {len(new_cols)} columns ({', '.join(new_cols[:4])})."


class CoerceMixedTypesTransformer(BaseTransformer):
    """Replaces sentinel null tokens ('N/A', 'null', '-', '') with NaN and coerces numeric strings."""

    _SENTINELS = {"", "n/a", "na", "null", "none", "nan", "-", "--", "unknown", "missing", "nil"}

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        if not col or col not in df.columns:
            return df, "No mixed-type column specified."

        def _clean_val(v):
            if pd.isna(v):
                return np.nan
            s = str(v).strip()
            if s.lower() in self._SENTINELS:
                return np.nan
            return s.replace(",", "").replace("$", "").replace("%", "").strip()

        cleaned = df[col].apply(_clean_val)
        df[col] = pd.to_numeric(cleaned, errors="coerce")
        return df, f"Replaced sentinel nulls and coerced mixed-type column '{col}' to numeric."


class ScrubTextNoiseTransformer(BaseTransformer):
    """Strips HTML tags/entities, control & zero-width chars, normalizes Unicode, and collapses whitespace."""

    _HTML_RE = re.compile(r"<[^>]+>")
    _CTRL_RE = re.compile(r"[\ufffd\u200b\u200c\u200d\ufeff\x00-\x08\x0b\x0c\x0e-\x1f]")
    _WS_RE = re.compile(r"\s+")

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        if not col or col not in df.columns:
            return df, "No text column specified for scrubbing."

        def _scrub(v):
            if pd.isna(v):
                return v
            s = html_lib.unescape(str(v))
            s = self._HTML_RE.sub(" ", s)
            s = self._CTRL_RE.sub("", s)
            s = unicodedata.normalize("NFKC", s)
            s = self._WS_RE.sub(" ", s).strip()
            return s if s else np.nan

        df[col] = df[col].apply(_scrub)
        return df, f"Scrubbed HTML tags, control characters, and excess whitespace in '{col}'."


class DeduplicateNormalizedTextTransformer(BaseTransformer):
    """Removes rows with duplicate normalized text (case/punctuation/whitespace-insensitive)."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        if not col or col not in df.columns:
            return df, "No text column specified for deduplication."

        initial_len = len(df)
        norm_key = (
            df[col]
            .fillna("")
            .astype(str)
            .str.lower()
            .str.replace(r"[^\w\s]", "", regex=True)
            .str.replace(r"\s+", " ", regex=True)
            .str.strip()
        )
        # Keep rows with empty text untouched; dedup non-empty normalized texts
        mask_dup = (norm_key != "") & norm_key.duplicated(keep="first")
        df = df.loc[~mask_dup].reset_index(drop=True)
        dropped = initial_len - len(df)
        return df, f"Removed {dropped:,} normalized near-duplicate text rows in '{col}'."


class RedactPiiTransformer(BaseTransformer):
    """Masks emails, phone numbers, IPv4 addresses, and SSN/card patterns with safe placeholders."""

    def transform(self, df: pd.DataFrame, params: Optional[Dict[str, Any]] = None) -> Tuple[pd.DataFrame, str]:
        df = df.copy()
        params = params or {}
        col = params.get("column")
        if not col or col not in df.columns:
            return df, "No column specified for PII redaction."

        def _redact(v):
            if pd.isna(v):
                return v
            s = str(v)
            s = PII_EMAIL_RE.sub("[EMAIL]", s)
            s = PII_SSN_OR_CARD_RE.sub("[REDACTED_ID]", s)
            s = PII_IPV4_RE.sub("[IP]", s)
            s = PII_PHONE_RE.sub("[PHONE]", s)
            return s

        df[col] = df[col].apply(_redact)
        return df, f"Redacted detected PII (emails, phones, IPs, IDs) in '{col}'."


TRANSFORMER_REGISTRY: Dict[str, BaseTransformer] = {
    "drop_duplicates": DropDuplicatesTransformer(),
    "drop_critical_nulls": DropMissingIdentifiersTransformer(),
    "standardize_dates": StandardizeDatesTransformer(),
    "clean_quantities": CleanQuantitiesTransformer(),
    "impute_numeric": ImputeMissingValuesTransformer(),
    "impute_categorical": ImputeMissingValuesTransformer(),
    "normalize_headers": NormalizeHeadersTransformer(),
    "standardize_categories": StandardizeCategoriesTransformer(),
    "merge_categories": MergeCategoriesTransformer(),
    "flatten_nested_json": FlattenNestedJsonTransformer(),
    "coerce_mixed_types": CoerceMixedTypesTransformer(),
    "scrub_text_noise": ScrubTextNoiseTransformer(),
    "deduplicate_text": DeduplicateNormalizedTextTransformer(),
    "redact_pii": RedactPiiTransformer(),
}
