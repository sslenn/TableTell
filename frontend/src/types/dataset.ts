export interface DatasetSummary {
  dataset_id: string;
  filename: string;
  total_rows: number;
  total_cols: number;
  data_health_score: number;
  size_kb: number;
  current_version?: number;
  source_format?: string;
  owner_id?: string;
  is_sample?: boolean;
  source_type?: "upload" | "benchmark" | "huggingface" | "kaggle" | "url" | string;
  source_uri?: string;
  is_sampled?: boolean;
  is_pinned?: boolean;
  expires_at?: string | null;
}

export interface HubDatasetItem {
  provider: "huggingface" | "kaggle";
  id: string;
  title: string;
  author: string;
  description: string;
  downloads: number;
  likes: number;
  tags: string[];
  source_url: string;
  gated?: boolean;
  size_bytes?: number;
  over_limit?: boolean;
}

export interface HubHealthPeek {
  repo_id: string;
  config: string;
  split: string;
  num_rows_total: number;
  sample_rows_analyzed: number;
  col_count: number;
  will_sample_on_import: boolean;
  estimated_health_score: number;
  avg_null_pct: number;
  pii_hits: number;
  html_noise_hits: number;
  duplicate_text_hits: number;
  nested_json_cols: string[];
  top_warnings: string[];
}

export interface HubImportProgressEvent {
  stage: "fetching" | "parsing" | "profiling" | "ready" | "error";
  progress_pct?: number;
  message: string;
  dataset_id?: string;
  total_rows?: number;
  total_cols?: number;
  data_health_score?: number;
  is_sampled?: boolean;
}

export interface HistogramBin {
  bin_start: number;
  bin_end: number;
  bin_label: string;
  count: number;
  pct: number;
}

export interface BoxPlotStats {
  min?: number | null;
  q25?: number | null;
  median?: number | null;
  q75?: number | null;
  max?: number | null;
  lower_bound?: number | null;
  upper_bound?: number | null;
  outliers?: number[];
}

export interface DistributionProfile {
  distribution_type: string;
  confidence: number;
  skewness?: number | null;
  kurtosis?: number | null;
  mean_median_ratio?: number | null;
  modality: string;
  is_symmetric: boolean;
  summary: string;
  business_recommendation: string;
  bins: HistogramBin[];
  box_plot?: BoxPlotStats | null;
  density_curve?: { x: number; y: number }[];
  sample_observations?: number[];
}

export interface DatasetDistributionTopology {
  total_analyzed: number;
  normal_count: number;
  skewed_count: number;
  uniform_count: number;
  multimodal_count: number;
  categorical_count: number;
  key_findings: string[];
}

export interface ColumnStat {
  column_name: string;
  data_type: string;
  semantic_type?: string;
  variable_type?: string;
  statistical_type?: string;
  classification_reason?: string | null;
  null_count: number;
  null_pct: number;
  distinct_count: number;
  sample_values: (string | number | boolean | null)[];
  min_val?: number | null;
  max_val?: number | null;
  mean_val?: number | null;
  is_identifier?: boolean;
  has_outliers?: boolean;
  outlier_count?: number;
  outlier_pct?: number;
  distribution?: DistributionProfile | null;
  categorical_stats?: {
    top_values?: { value: string; count: number; pct: number }[];
    rare_categories?: { value: string; count: number; pct: number }[];
    rare_count?: number;
    casing_anomalies?: { variant: string; canonical: string }[];
    whitespace_anomalies?: string[];
    fuzzy_duplicates?: {
      original: string;
      suggested_canonical: string;
      similarity: number;
    }[];
    cardinality_ratio?: number;
    is_high_cardinality?: boolean;
  } | null;
}

export interface DimensionAuditRule {
  rule_name: string;
  passed: boolean;
  description: string;
}

export interface QualityDimensionScore {
  dimension: string;
  weight: number;
  score: number;
  checks_passed: number;
  checks_failed: number;
  explanation: string;
  rules_checked?: DimensionAuditRule[];
}

export interface QualityIssue {
  rule_id: string;
  dimension: string;
  severity: "critical" | "warning" | "info";
  affected_columns: string[];
  affected_rows: number;
  affected_pct: number;
  evidence: string;
  proposed_action: string;
  approval_required: boolean;
}

export interface DatasetAuditReport {
  dataset_id: string;
  version?: number;
  total_rows: number;
  total_cols: number;
  data_health_score: number;
  columns: ColumnStat[];
  column_names?: string[];
  duplicate_rows: number;
  cleaning_recommendations?: string[];
  issues?: string[];
  dimensions?: QualityDimensionScore[];
  structured_issues?: QualityIssue[];
  topology?: DatasetDistributionTopology | null;
}

export interface CleaningRecommendation {
  recommendation_id: string;
  rule_id: string;
  action_type: string;
  affected_columns: string[];
  affected_rows: number;
  affected_pct: number;
  evidence: string;
  proposed_action: string;
  reason: string;
  expected_impact: string;
  risk_level: "low" | "medium" | "high";
  approval_required: boolean;
  approved: boolean;
}

export interface CleaningPlan {
  plan_id: string;
  dataset_id: string;
  source_version: number;
  created_at: string;
  recommendations: CleaningRecommendation[];
}

export interface CleaningResult {
  dataset_id: string;
  cleaned_dataset_id?: string;
  original_rows: number;
  cleaned_rows: number;
  removed_duplicates: number;
  imputed_nulls: number;
  clean_parquet_file: string;
  source_version?: number;
  new_version?: number;
  health_score_before?: number;
  health_score_after?: number;
  changelog?: string[];
}

export interface DatasetPreview {
  columns: string[];
  rows: Record<string, unknown>[];
  total_rows?: number;
}

export interface DatasetVersion {
  version: number;
  created_at?: string;
  description?: string;
  row_count?: number;
  health_score?: number;
  parquet_path?: string;
}
