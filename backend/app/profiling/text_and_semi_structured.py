"""
Lightweight Semi-Structured, Text Health & Regex PII Profiling for TableTell.
Zero ML dependencies — runs fast (<50ms) on sampled rows using pure Python + regex.
"""

from __future__ import annotations

from collections import Counter
from typing import Any, Dict, List, Optional
import json
import re
import pandas as pd

_SENTINEL_NULLS = {"", "n/a", "na", "null", "none", "nan", "-", "--", "unknown", "missing", "nil"}
_HTML_TAG_RE = re.compile(r"<(?:[a-zA-Z][a-zA-Z0-9]*)(?:\s[^>]*)?>|</[a-zA-Z]+>|&(?:nbsp|amp|lt|gt|quot);")
_MOJIBAKE_OR_CTRL_RE = re.compile(r"[\ufffd\u200b\u200c\u200d\ufeff\x00-\x08\x0b\x0c\x0e-\x1f]|Ã[\x80-\xbf]|â€[™“”–—]")
_MULTI_SPACE_RE = re.compile(r"\s{2,}")
_WORD_RE = re.compile(r"[a-zA-Z]{3,}")
_STOPWORDS = {
    "the", "and", "for", "that", "with", "this", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "you", "your", "they", "their", "our",
    "can", "will", "just", "about", "into", "more", "out", "all", "one", "what",
    "when", "where", "who", "how", "why", "its", "also", "been", "being", "than",
    "then", "there", "here", "very", "some", "any", "only", "other", "such",
}

# Lightweight regex PII patterns (counts & types only; raw values are never persisted)
PII_EMAIL_RE = re.compile(r"\b[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b")
PII_PHONE_RE = re.compile(r"(?<!\d)(?:\+?\d{1,3}[\s.\-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.\-]\d{3,4}[\s.\-]\d{3,4}(?!\d)")
PII_IPV4_RE = re.compile(r"\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b")
PII_SSN_OR_CARD_RE = re.compile(r"\b(?:\d{3}-\d{2}-\d{4}|(?:\d{4}[\s\-]?){3}\d{4})\b")


def _normalize_text_for_dedup(val: str) -> str:
    lowered = val.lower().strip()
    lowered = re.sub(r"[^\w\s]", "", lowered)
    return re.sub(r"\s+", " ", lowered)


def analyze_text_and_semi_structured(
    series: pd.Series,
    col_name: str,
    total_rows: int,
    max_sample: int = 2000,
) -> Dict[str, Optional[Dict[str, Any]]]:
    """
    Analyzes a string/object column for:
    1. Nested JSON objects/arrays & schema drift across keys
    2. Mixed-type numeric strings with sentinel nulls ('N/A', '-', 'null')
    3. Text health (HTML tags, mojibake/control chars, whitespace, normalized text duplicates, top keywords)
    4. Regex PII hits (emails, phones, IPv4, SSN/cards)
    """
    non_null = series.dropna()
    if non_null.empty:
        return {"semi_structured_stats": None, "text_stats": None, "pii_stats": None}

    sample = non_null.head(max_sample).astype(str)
    n = len(sample)
    scale_factor = (len(non_null) / n) if n > 0 else 1.0

    # --- 1. Nested JSON & Schema Drift ---
    json_obj_count = 0
    json_arr_count = 0
    key_presence: Counter = Counter()
    for val in sample:
        s = val.strip()
        if (s.startswith("{") and s.endswith("}")) or (s.startswith("[") and s.endswith("]")):
            try:
                parsed = json.loads(s)
                if isinstance(parsed, dict):
                    json_obj_count += 1
                    for k in parsed.keys():
                        key_presence[str(k)] += 1
                elif isinstance(parsed, list):
                    json_arr_count += 1
            except Exception:
                pass

    nested_total = json_obj_count + json_arr_count
    nested_pct = round((nested_total / n) * 100, 1) if n > 0 else 0.0
    is_nested_json = nested_total >= max(2, int(n * 0.25))

    drift_keys: List[Dict[str, Any]] = []
    if json_obj_count >= 2 and key_presence:
        for k, cnt in key_presence.most_common(12):
            present_pct = round((cnt / json_obj_count) * 100, 1)
            if present_pct < 98.0:
                drift_keys.append({"key": k, "present_pct": present_pct})

    # --- 2. Mixed-Type Numeric Strings + Sentinel Nulls ---
    sentinel_count = 0
    numeric_parseable = 0
    non_sentinel = 0
    if not is_nested_json:
        for val in sample:
            s = val.strip()
            if s.lower() in _SENTINEL_NULLS:
                sentinel_count += 1
                continue
            non_sentinel += 1
            cleaned_num = s.replace(",", "").replace("$", "").replace("%", "").strip()
            try:
                float(cleaned_num)
                numeric_parseable += 1
            except ValueError:
                pass

    numeric_parse_pct = round((numeric_parseable / non_sentinel) * 100, 1) if non_sentinel > 0 else 0.0
    is_mixed_type = (
        not is_nested_json
        and non_sentinel >= 3
        and numeric_parse_pct >= 70.0
        and (sentinel_count > 0 or numeric_parse_pct < 100.0)
    )

    semi_structured_stats: Optional[Dict[str, Any]] = None
    if is_nested_json or is_mixed_type or sentinel_count > 0:
        semi_structured_stats = {
            "is_nested_json": is_nested_json,
            "nested_row_pct": nested_pct,
            "json_object_rows": int(round(json_obj_count * scale_factor)),
            "json_array_rows": int(round(json_arr_count * scale_factor)),
            "keys_detected": [k for k, _ in key_presence.most_common(15)],
            "schema_drift_keys": drift_keys[:8],
            "is_mixed_type": is_mixed_type,
            "numeric_parse_pct": numeric_parse_pct,
            "sentinel_null_count": int(round(sentinel_count * scale_factor)),
        }

    # --- 3. Text Health Analysis ---
    lengths = [len(v) for v in sample]
    avg_len = round(sum(lengths) / n, 1) if n > 0 else 0.0
    sorted_lens = sorted(lengths)
    p95_len = sorted_lens[min(n - 1, int(n * 0.95))] if n > 0 else 0

    html_rows = 0
    encoding_rows = 0
    whitespace_rows = 0
    empty_rows = 0
    norm_seen: Dict[str, int] = {}
    norm_dup_rows = 0
    word_counts: Counter = Counter()

    is_text_col = (not is_nested_json) and (avg_len >= 20.0 or p95_len >= 45)

    for val in sample:
        if not val.strip():
            empty_rows += 1
            continue
        if _HTML_TAG_RE.search(val):
            html_rows += 1
        if _MOJIBAKE_OR_CTRL_RE.search(val):
            encoding_rows += 1
        if val != val.strip() or _MULTI_SPACE_RE.search(val):
            whitespace_rows += 1
        if is_text_col:
            norm = _normalize_text_for_dedup(val)
            if len(norm) >= 12:
                if norm in norm_seen:
                    norm_dup_rows += 1
                else:
                    norm_seen[norm] = 1
            for w in _WORD_RE.findall(val.lower()):
                if w not in _STOPWORDS:
                    word_counts[w] += 1

    text_stats: Optional[Dict[str, Any]] = None
    if is_text_col or html_rows > 0 or encoding_rows > 0 or empty_rows > 0:
        text_stats = {
            "is_text_column": is_text_col,
            "avg_length": avg_len,
            "p95_length": p95_len,
            "html_tag_rows": int(round(html_rows * scale_factor)),
            "encoding_noise_rows": int(round(encoding_rows * scale_factor)),
            "whitespace_noise_rows": int(round(whitespace_rows * scale_factor)),
            "empty_string_rows": int(round(empty_rows * scale_factor)),
            "normalized_duplicate_rows": int(round(norm_dup_rows * scale_factor)),
            "top_keywords": [w for w, _ in word_counts.most_common(8)],
        }

    # --- 4. Regex PII Scan (counts & types only) ---
    email_hits = 0
    phone_hits = 0
    ip_hits = 0
    id_hits = 0
    pii_rows = 0

    for val in sample:
        row_has_pii = False
        if PII_EMAIL_RE.search(val):
            email_hits += 1
            row_has_pii = True
        if PII_PHONE_RE.search(val):
            phone_hits += 1
            row_has_pii = True
        if PII_IPV4_RE.search(val):
            ip_hits += 1
            row_has_pii = True
        if PII_SSN_OR_CARD_RE.search(val):
            id_hits += 1
            row_has_pii = True
        if row_has_pii:
            pii_rows += 1

    pii_stats: Optional[Dict[str, Any]] = None
    if pii_rows > 0:
        types_detected = []
        if email_hits:
            types_detected.append("email")
        if phone_hits:
            types_detected.append("phone")
        if ip_hits:
            types_detected.append("ip_address")
        if id_hits:
            types_detected.append("ssn_or_card")
        pii_stats = {
            "total_pii_rows": int(round(pii_rows * scale_factor)),
            "email_count": int(round(email_hits * scale_factor)),
            "phone_count": int(round(phone_hits * scale_factor)),
            "ip_count": int(round(ip_hits * scale_factor)),
            "id_pattern_count": int(round(id_hits * scale_factor)),
            "types_detected": types_detected,
        }

    return {
        "semi_structured_stats": semi_structured_stats,
        "text_stats": text_stats,
        "pii_stats": pii_stats,
    }
