"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  Layers,
  RefreshCw,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import { fetchAuditReport, fetchCleaningPlan } from "@/lib/api";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { ColumnProfileTable } from "@/components/audit/ColumnProfileTable";
import { CleaningPlanPanel } from "@/components/audit/CleaningPlanPanel";
import type { CleaningPlan, DatasetAuditReport } from "@/types/dataset";
import { cn } from "@/lib/utils";

function scoreColor(score: number) {
  if (score >= 85) return "text-[#059669]";
  if (score >= 65) return "text-[#D97706]";
  return "text-red-600";
}

function severityBadge(sev: "critical" | "warning" | "info") {
  if (sev === "critical") return "bg-red-50 text-red-700 border-red-200";
  if (sev === "warning")
    return "bg-[#FEF3C7] text-[#B45309] border-[#D97706]/25";
  return "bg-[#F8F7F4] text-[#57534E] border-[#E7E5E4]";
}

function dimensionIcon(dimension: string) {
  const lower = dimension.toLowerCase();
  if (lower.includes("complete")) return CheckCircle2;
  if (lower.includes("unique")) return Layers;
  if (lower.includes("valid") || lower.includes("consist")) return ShieldCheck;
  if (lower.includes("dist") || lower.includes("accur")) return Activity;
  return Database;
}

export function QualityView() {
  const { activeDatasetId, datasets, refreshDatasets } = useWorkspace();

  const [auditState, setAuditState] = useState<{
    datasetId: string;
    report: DatasetAuditReport | null;
    error: string | null;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [planState, setPlanState] = useState<{
    datasetId: string;
    plan: CleaningPlan | null;
    error: string | null;
  } | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  const loadAudit = useCallback(
    async (refresh = false) => {
      if (!activeDatasetId) return;
      setRefreshing(true);
      try {
        const data = await fetchAuditReport(activeDatasetId, refresh);
        setAuditState({ datasetId: activeDatasetId, report: data, error: null });
      } catch (err) {
        setAuditState({
          datasetId: activeDatasetId,
          report: null,
          error:
            err instanceof Error
              ? err.message
              : "Could not load the data quality audit.",
        });
      } finally {
        setRefreshing(false);
      }
    },
    [activeDatasetId]
  );

  useEffect(() => {
    if (!activeDatasetId) return;

    let cancelled = false;
    fetchAuditReport(activeDatasetId, false)
      .then((data) => {
        if (cancelled) return;
        setAuditState({ datasetId: activeDatasetId, report: data, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setAuditState({
          datasetId: activeDatasetId,
          report: null,
          error:
            err instanceof Error
              ? err.message
              : "Could not load the data quality audit.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeDatasetId]);

  const hasCurrentAudit =
    activeDatasetId !== null && auditState?.datasetId === activeDatasetId;
  const report = hasCurrentAudit ? auditState.report : null;
  const error = hasCurrentAudit ? auditState.error : null;
  const loading = refreshing || (Boolean(activeDatasetId) && !hasCurrentAudit);

  const hasCurrentPlan =
    activeDatasetId !== null && planState?.datasetId === activeDatasetId;
  const plan = hasCurrentPlan ? planState.plan : null;
  const planError = hasCurrentPlan ? planState.error : null;

  const handleGeneratePlan = async () => {
    if (!activeDatasetId) return;
    setPlanLoading(true);
    setPlanState({ datasetId: activeDatasetId, plan: null, error: null });
    try {
      const generated = await fetchCleaningPlan(activeDatasetId);
      setPlanState({ datasetId: activeDatasetId, plan: generated, error: null });
    } catch (err) {
      setPlanState({
        datasetId: activeDatasetId,
        plan: null,
        error:
          err instanceof Error
            ? err.message
            : "Could not generate a cleaning plan.",
      });
    } finally {
      setPlanLoading(false);
    }
  };

  if (!activeDatasetId && datasets.length === 0) {
    return (
      <div className="mx-auto max-w-4xl rounded-[20px] border border-[#E7E5E4] bg-white p-10 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#141210]">
          No dataset selected for quality auditing
        </h1>
        <p className="mt-1.5 text-sm text-[#57534E]">
          Upload or select a table in Data Catalog first to profile columns and
          generate a deterministic cleaning plan.
        </p>
        <Link
          href="/datasets"
          className="mt-5 inline-flex items-center rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
        >
          Go to Data Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
            AUTOMATED PROFILING &amp; REPAIR
          </p>
          <h1 className="mt-1 text-[26px] font-normal tracking-[-0.02em] text-[#141210]">
            Data Quality
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Deterministic column profiling, health scoring, and versioned
            Parquet cleaning for{" "}
            <span className="font-mono font-semibold text-[#141210]">
              {activeDatasetId}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAudit(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6D3D1] bg-white px-4 py-2 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#F8F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            <span>Re-run Audit</span>
          </button>
          <button
            type="button"
            disabled={planLoading || loading || !report}
            onClick={() => void handleGeneratePlan()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-60"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>
              {planLoading ? "Building Plan…" : "Generate Cleaning Plan"}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Error Banner */}
      {(error || planError) && (
        <div className="flex items-center justify-between gap-4 rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error || planError}</span>
          </div>
          {error && (
            <button
              type="button"
              onClick={() => void loadAudit(true)}
              className="cursor-pointer rounded-full border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Inline Cleaning Plan Drawer */}
      {plan && activeDatasetId && (
        <CleaningPlanPanel
          datasetId={activeDatasetId}
          plan={plan}
          onClose={() => setPlanState(null)}
          onApplied={async () => {
            await refreshDatasets(activeDatasetId);
            await loadAudit(true);
          }}
        />
      )}

      {/* Skeleton Loading State */}
      {loading && !report ? (
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/70" />
          <div className="h-40 animate-pulse rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/70" />
          <div className="h-64 animate-pulse rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/70" />
        </div>
      ) : report ? (
        <>
          {/* Summary Strip */}
          <div className="grid divide-y divide-[#E7E5E4] overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                Health Score
              </div>
              <div
                className={cn(
                  "mt-2 font-mono text-[28px] font-normal leading-none tabular-nums",
                  scoreColor(report.data_health_score)
                )}
              >
                {Math.round(report.data_health_score)}
                <span className="text-sm text-[#78716C]">/100</span>
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                Rows Audited
              </div>
              <div className="mt-2 font-mono text-[24px] font-normal leading-none text-[#141210] tabular-nums">
                {report.total_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                Columns
              </div>
              <div className="mt-2 font-mono text-[24px] font-normal leading-none text-[#141210] tabular-nums">
                {report.total_cols}
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                Duplicate Rows
              </div>
              <div className="mt-2 font-mono text-[24px] font-normal leading-none text-[#141210] tabular-nums">
                {report.duplicate_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                Flagged Issues
              </div>
              <div className="mt-2 font-mono text-[24px] font-normal leading-none text-[#141210] tabular-nums">
                {report.structured_issues?.length ?? report.issues?.length ?? 0}
              </div>
            </div>
          </div>

          {/* Quality Dimensions Grid */}
          {report.dimensions && report.dimensions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#78716C]">
                  Quality Dimensions
                </h2>
                <span className="font-mono text-[11px] text-[#78716C] tabular-nums">
                  {report.dimensions.length} dimensions evaluated
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {report.dimensions.map((dim) => {
                  const Icon = dimensionIcon(dim.dimension);
                  return (
                    <div
                      key={dim.dimension}
                      className="flex flex-col rounded-[20px] border border-[#E7E5E4] bg-white p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-white/10 bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-xs font-bold capitalize text-[#141210]">
                            {dim.dimension}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "font-mono text-xs font-bold tabular-nums",
                            scoreColor(dim.score)
                          )}
                        >
                          {Math.round(dim.score)}%
                        </span>
                      </div>

                      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F8F7F4]">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-200",
                            dim.score >= 85
                              ? "bg-[#059669]"
                              : dim.score >= 65
                                ? "bg-[#D97706]"
                                : "bg-red-500"
                          )}
                          style={{ width: `${Math.min(100, dim.score)}%` }}
                        />
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-[#57534E]">
                        {dim.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Detected Issues Card */}
          {report.structured_issues && report.structured_issues.length > 0 && (
            <section className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white">
              <div className="flex items-center justify-between border-b border-[#E7E5E4] bg-[#F8F7F4]/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
                    Detected Issues
                  </h2>
                </div>
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
                  {report.structured_issues.length} findings
                </span>
              </div>

              <div className="divide-y divide-[#E7E5E4]">
                {report.structured_issues.map((issue, idx) => (
                  <div
                    key={`${issue.rule_id}-${idx}`}
                    className="flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize",
                            severityBadge(issue.severity)
                          )}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-sm font-semibold text-[#141210]">
                          {issue.evidence}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#57534E]">
                        <span>Suggested fix: {issue.proposed_action}</span>
                        {issue.affected_columns.length > 0 && (
                          <span className="inline-flex flex-wrap items-center gap-1">
                            {issue.affected_columns.map((col) => (
                              <span
                                key={col}
                                className="rounded-md border border-[#E7E5E4] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[11px] text-[#141210]"
                              >
                                {col}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-2.5 py-1 font-mono text-[11px] font-medium text-[#57534E] tabular-nums">
                      {issue.affected_rows.toLocaleString()} rows (
                      {issue.affected_pct.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Column Profiler & Distributions */}
          <ColumnProfileTable columns={report.columns} />
        </>
      ) : null}
    </div>
  );
}
