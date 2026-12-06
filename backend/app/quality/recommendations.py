"""
Recommendation generator for data cleaning and transformation plans.
"""

from typing import List, Dict, Any
from app.schemas.quality import QualityIssue, DatasetAuditReport
from app.schemas.cleaning import CleaningRecommendation


def generate_recommendations(audit: DatasetAuditReport) -> List[CleaningRecommendation]:
    """
    Translates quality audit findings into explainable, actionable cleaning recommendations.
    """
    recs: List[CleaningRecommendation] = []
    rec_counter = 1

    # 1. Duplicate rows recommendation
    if audit.duplicate_rows > 0:
        dup_pct = round((audit.duplicate_rows / audit.total_rows) * 100, 2) if audit.total_rows > 0 else 0.0
        recs.append(CleaningRecommendation(
            recommendation_id=f"REC-{rec_counter:03d}",
            rule_id="RULE_UNIQUENESS_DUPLICATES",
            action_type="drop_duplicates",
            affected_columns=["*"],
            affected_rows=audit.duplicate_rows,
            affected_pct=dup_pct,
            evidence=f"{audit.duplicate_rows:,} exact duplicate records found in dataset ({dup_pct}%).",
            proposed_action="Deduplicate exact matching rows, retaining first occurrence.",
            reason="Duplicate rows artificially inflate transaction volumes and analytical metrics.",
            expected_impact=f"Reduces total row count by {audit.duplicate_rows:,} rows.",
            risk_level="low",
            approval_required=False,
            approved=True,
            parameters={"keep": "first"}
        ))
        rec_counter += 1

    # 2. Critical Identifier Nulls
    for col in audit.columns:
        if col.null_count > 0 and col.is_identifier:
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_COMPLETENESS_CRIT_NULLS",
                action_type="drop_critical_nulls",
                affected_columns=[col.column_name],
                affected_rows=col.null_count,
                affected_pct=col.null_pct,
                evidence=f"Column '{col.column_name}' has {col.null_count:,} missing values ({col.null_pct}%).",
                proposed_action=f"Drop records missing critical business key '{col.column_name}'.",
                reason="Business intelligence queries grouping or joining on missing entity keys produce invalid aggregations.",
                expected_impact=f"Drops {col.null_count:,} rows with unresolvable identity.",
                risk_level="medium",
                approval_required=True,
                approved=True,
                parameters={"subset": [col.column_name]}
            ))
            rec_counter += 1

    # 3. Date Standardization
    for col in audit.columns:
        if any(d in col.column_name.lower() for d in ["date", "timestamp", "time"]):
            has_non_iso = any(isinstance(v, str) and ("." in v or "/" in v) for v in col.sample_values)
            if has_non_iso:
                recs.append(CleaningRecommendation(
                    recommendation_id=f"REC-{rec_counter:03d}",
                    rule_id="RULE_VALIDITY_DATE_FORMAT",
                    action_type="standardize_dates",
                    affected_columns=[col.column_name],
                    affected_rows=int(audit.total_rows * 0.2),
                    affected_pct=20.0,
                    evidence=f"Column '{col.column_name}' exhibits mixed/non-standard date formatting.",
                    proposed_action=f"Parse mixed date formats in '{col.column_name}' into unified ISO-8601 timestamps.",
                    reason="Enables DuckDB temporal filters, date truncations, and chronological window aggregations.",
                    expected_impact="Transforms string date values into queryable TIMESTAMP types.",
                    risk_level="low",
                    approval_required=False,
                    approved=True,
                    parameters={"date_col": col.column_name}
                ))
                rec_counter += 1

    # 4. Negative Quantities
    for col in audit.columns:
        if any(q in col.column_name.lower() for q in ["quantity", "qty"]):
            if col.min_val is not None and col.min_val < 0:
                recs.append(CleaningRecommendation(
                    recommendation_id=f"REC-{rec_counter:03d}",
                    rule_id="RULE_VALIDITY_NEGATIVE_NUMERIC",
                    action_type="clean_quantities",
                    affected_columns=[col.column_name],
                    affected_rows=col.null_count + 1,
                    affected_pct=round((col.null_count + 1) / audit.total_rows * 100, 2) if audit.total_rows > 0 else 1.0,
                    evidence=f"Column '{col.column_name}' has negative values (min: {col.min_val}).",
                    proposed_action=f"Sanitize negative signs and cast '{col.column_name}' to clean numeric float.",
                    reason="Prevents distorted revenue and volume computations resulting from negative return codes.",
                    expected_impact="Converts negative quantity tokens to positive numeric quantities.",
                    risk_level="medium",
                    approval_required=True,
                    approved=True,
                    parameters={"qty_col": col.column_name}
                ))
                rec_counter += 1

    # 5. Non-critical missing value imputation
    for col in audit.columns:
        if col.null_count > 0 and not col.is_identifier:
            is_numeric = any(nt in col.data_type.upper() for nt in ["INT", "FLOAT", "DOUBLE", "NUMERIC"])
            action_type = "impute_numeric" if is_numeric else "impute_categorical"
            fill_strategy = "median" if is_numeric else "'Unknown'"
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_COMPLETENESS_NON_CRIT_NULLS",
                action_type=action_type,
                affected_columns=[col.column_name],
                affected_rows=col.null_count,
                affected_pct=col.null_pct,
                evidence=f"Column '{col.column_name}' has {col.null_count:,} missing values ({col.null_pct}%).",
                proposed_action=f"Impute missing values in '{col.column_name}' with {fill_strategy}.",
                reason="Preserves record rows while preventing null suppression in grouping operations.",
                expected_impact=f"Imputes {col.null_count:,} missing values.",
                risk_level="low",
                approval_required=False,
                approved=True,
                parameters={"column": col.column_name, "strategy": fill_strategy}
            ))
            rec_counter += 1

    # 6. Categorical Typos & Fuzzy Merges
    for col in audit.columns:
        cat_stats = col.categorical_stats or {}
        fuzzy_dups = cat_stats.get("fuzzy_duplicates") or []
        if fuzzy_dups:
            mappings = {f["original"]: f["suggested_canonical"] for f in fuzzy_dups}
            sample_merge = ", ".join(f"'{k}' -> '{v}'" for k, v in list(mappings.items())[:2])
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_ANOMALY_CATEGORICAL_TYPOS",
                action_type="merge_categories",
                affected_columns=[col.column_name],
                affected_rows=len(fuzzy_dups),
                affected_pct=round((len(fuzzy_dups) / max(1, col.distinct_count)) * 100, 2),
                evidence=f"Column '{col.column_name}' contains {len(fuzzy_dups)} potential typo variants ({sample_merge}).",
                proposed_action=f"Merge {len(fuzzy_dups)} typo/near-duplicate variants into canonical values in '{col.column_name}'.",
                reason="Prevents SQL GROUP BY queries and visualizations from fragmenting into duplicate categories.",
                expected_impact=f"Standardizes {len(fuzzy_dups)} category variants into unified canonical categories.",
                risk_level="medium",
                approval_required=True,
                approved=True,
                parameters={"column": col.column_name, "mappings": mappings}
            ))
            rec_counter += 1

    # 7. Categorical Whitespace & Casing Drift
    for col in audit.columns:
        cat_stats = col.categorical_stats or {}
        casing = cat_stats.get("casing_anomalies") or []
        whitespace = cat_stats.get("whitespace_anomalies") or []
        if casing or whitespace:
            cnt = len(casing) + len(whitespace)
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_ANOMALY_CATEGORICAL_CASING",
                action_type="standardize_categories",
                affected_columns=[col.column_name],
                affected_rows=cnt,
                affected_pct=round((cnt / max(1, col.distinct_count)) * 100, 2),
                evidence=f"Column '{col.column_name}' contains {cnt} values with trailing whitespace or casing inconsistencies.",
                proposed_action=f"Trim whitespace and normalize string casing in column '{col.column_name}'.",
                reason="Ensures consistent exact-match joins and string filtering in SQL queries.",
                expected_impact=f"Sanitizes whitespace across values in '{col.column_name}'.",
                risk_level="low",
                approval_required=False,
                approved=True,
                parameters={"column": col.column_name}
            ))
            rec_counter += 1

    # 8. Nested JSON Auto-Flattening
    for col in audit.columns:
        semi = col.semi_structured_stats or {}
        if semi.get("is_nested_json") and (semi.get("json_object_rows", 0) or 0) > 0:
            keys_preview = ", ".join((semi.get("keys_detected") or [])[:4])
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_SEMISTRUCTURED_NESTED_JSON",
                action_type="flatten_nested_json",
                affected_columns=[col.column_name],
                affected_rows=semi.get("json_object_rows", 0),
                affected_pct=semi.get("nested_row_pct", 0.0),
                evidence=f"Column '{col.column_name}' stores nested JSON objects (keys: {keys_preview or 'nested fields'}).",
                proposed_action=f"Flatten nested JSON keys in '{col.column_name}' into separate snake_case columns.",
                reason="Flattened columns allow direct DuckDB SQL filtering, grouping, and charting without JSON parsing.",
                expected_impact=f"Expands '{col.column_name}' into structured top-level columns.",
                risk_level="low",
                approval_required=True,
                approved=True,
                parameters={"column": col.column_name}
            ))
            rec_counter += 1

    # 9. Mixed-Type Numeric Coercion
    for col in audit.columns:
        semi = col.semi_structured_stats or {}
        if semi.get("is_mixed_type"):
            sentinel_c = semi.get("sentinel_null_count", 0)
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_VALIDITY_MIXED_TYPES",
                action_type="coerce_mixed_types",
                affected_columns=[col.column_name],
                affected_rows=max(1, sentinel_c),
                affected_pct=round((max(1, sentinel_c) / max(1, audit.total_rows)) * 100, 2),
                evidence=f"Column '{col.column_name}' has {semi.get('numeric_parse_pct', 0)}% numeric strings mixed with {sentinel_c:,} sentinel tokens ('N/A', '-', 'null').",
                proposed_action=f"Replace sentinel tokens with NaN and cast '{col.column_name}' to numeric.",
                reason="Enables SUM/AVG/correlation math and prevents string-sorting bugs on numeric fields.",
                expected_impact=f"Converts '{col.column_name}' from string to clean numeric values.",
                risk_level="low",
                approval_required=False,
                approved=True,
                parameters={"column": col.column_name}
            ))
            rec_counter += 1

    # 10. Text Noise (HTML Tags & Encoding/Control Char) Scrubbing
    for col in audit.columns:
        t_stats = col.text_stats or {}
        noise_rows = (t_stats.get("html_tag_rows", 0) or 0) + (t_stats.get("encoding_noise_rows", 0) or 0)
        if noise_rows > 0:
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_TEXT_ENCODING_HTML",
                action_type="scrub_text_noise",
                affected_columns=[col.column_name],
                affected_rows=noise_rows,
                affected_pct=round((noise_rows / max(1, audit.total_rows)) * 100, 2),
                evidence=f"Column '{col.column_name}' contains HTML markup ({t_stats.get('html_tag_rows', 0):,} rows) or encoding/control noise ({t_stats.get('encoding_noise_rows', 0):,} rows).",
                proposed_action=f"Strip HTML tags, control chars, and excess whitespace in '{col.column_name}'.",
                reason="Produces clean plain text ready for NLP/LLM training, RAG chunking, or text analysis.",
                expected_impact=f"Cleans text noise across ~{noise_rows:,} rows in '{col.column_name}'.",
                risk_level="low",
                approval_required=False,
                approved=True,
                parameters={"column": col.column_name}
            ))
            rec_counter += 1

    # 11. Normalized Text Deduplication
    for col in audit.columns:
        t_stats = col.text_stats or {}
        norm_dups = t_stats.get("normalized_duplicate_rows", 0) or 0
        if norm_dups > 0:
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_UNIQUENESS_TEXT_DUPLICATES",
                action_type="deduplicate_text",
                affected_columns=[col.column_name],
                affected_rows=norm_dups,
                affected_pct=round((norm_dups / max(1, audit.total_rows)) * 100, 2),
                evidence=f"Column '{col.column_name}' contains ~{norm_dups:,} near-duplicate text entries (ignoring case/punctuation).",
                proposed_action=f"Deduplicate normalized text entries in '{col.column_name}', keeping the first occurrence.",
                reason="Prevents data leakage in ML/NLP splits and removes repeated survey/review submissions.",
                expected_impact=f"Removes ~{norm_dups:,} near-duplicate text rows.",
                risk_level="medium",
                approval_required=True,
                approved=True,
                parameters={"column": col.column_name}
            ))
            rec_counter += 1

    # 12. Regex PII Redaction
    for col in audit.columns:
        pii = col.pii_stats or {}
        pii_rows = pii.get("total_pii_rows", 0) or 0
        if pii_rows > 0:
            types_str = ", ".join(pii.get("types_detected", []))
            recs.append(CleaningRecommendation(
                recommendation_id=f"REC-{rec_counter:03d}",
                rule_id="RULE_PRIVACY_PII_DETECTED",
                action_type="redact_pii",
                affected_columns=[col.column_name],
                affected_rows=pii_rows,
                affected_pct=round((pii_rows / max(1, audit.total_rows)) * 100, 2),
                evidence=f"Column '{col.column_name}' contains potential PII ({types_str}) across ~{pii_rows:,} rows.",
                proposed_action=f"Mask detected PII ({types_str}) in '{col.column_name}' with safe placeholders ([EMAIL], [PHONE], [IP]).",
                reason="Protects beneficiary, customer, and student privacy before sharing datasets or training models.",
                expected_impact=f"Redacts sensitive PII patterns across ~{pii_rows:,} rows.",
                risk_level="medium",
                approval_required=True,
                approved=True,
                parameters={"column": col.column_name}
            ))
            rec_counter += 1

    return recs
