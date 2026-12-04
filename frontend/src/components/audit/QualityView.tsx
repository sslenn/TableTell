"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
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
  if (score >= 85) return "text-verified";
  if (score >= 65) return "text-signal";
  return "text-red-600";
}

function severityBadge(sev: "critical" | "warning" | "info") {
  if (sev === "critical") return "bg-red-50 text-red-700 border-red-200";
  if (sev === "warning")
    return "bg-accent-soft/70 text-signal-strong border-signal/25";
  return "bg-subtle text-ink-secondary border-line";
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
      <div className="mx-auto max-w-4xl rounded-xl border border-line bg-canvas p-10 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-ink-muted" />
        <h1 className="mt-3 text-lg font-semibold text-ink">
          No dataset selected for quality auditing
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Upload or select a table in Data Catalog first to profile columns and
          generate a cleaning plan.
        </p>
        <Link
          href="/datasets"
          className="mt-5 inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
        >
          Go to Data Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Data Quality
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Automated profiling, health scoring, and reproducible Parquet
            cleaning for{" "}
            <span className="font-mono font-medium text-ink">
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            <span>Re-run audit</span>
          </button>
          <button
            type="button"
            disabled={planLoading || loading || !report}
            onClick={() => void handleGeneratePlan()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-60 cursor-pointer"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>
              {planLoading ? "Building plan…" : "Generate Cleaning Plan"}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Error Banner */}
      {(error || planError) && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error || planError}</span>
          </div>
          {error && (
            <button
              type="button"
              onClick={() => void loadAudit(true)}
              className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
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
          <div className="h-24 rounded-xl border border-line bg-subtle/60 animate-pulse" />
          <div className="h-40 rounded-xl border border-line bg-subtle/60 animate-pulse" />
          <div className="h-64 rounded-xl border border-line bg-subtle/60 animate-pulse" />
        </div>
      ) : report ? (
        <>
          {/* Summary Strip (single clean bordered bar, tabular numerals) */}
          <div className="grid divide-y divide-line overflow-hidden rounded-xl border border-line bg-canvas sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <div className="text-xs text-ink-muted">Health score</div>
              <div
                className={cn(
                  "mt-1 font-mono text-2xl font-bold tabular-nums",
                  scoreColor(report.data_health_score)
                )}
              >
                {Math.round(report.data_health_score)}
                <span className="text-sm font-normal text-ink-muted">/100</span>
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Rows audited</div>
              <div className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                {report.total_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Columns</div>
              <div className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                {report.total_cols}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Duplicate rows</div>
              <div className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                {report.duplicate_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Flagged issues</div>
              <div className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                {report.structured_issues?.length ?? report.issues?.length ?? 0}
              </div>
            </div>
          </div>

          {/* Quality Dimensions Breakdown */}
          {report.dimensions && report.dimensions.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-line bg-canvas">
              <div className="border-b border-line bg-subtle px-5 py-3">
                <h2 className="text-sm font-semibold text-ink">
                  Quality dimensions
                </h2>
              </div>
              <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
                {report.dimensions.map((dim) => (
                  <div key={dim.dimension} className="bg-canvas p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold capitalize text-ink">
                        {dim.dimension}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-xs font-semibold tabular-nums",
                          scoreColor(dim.score)
                        )}
                      >
                        {Math.round(dim.score)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          dim.score >= 85
                            ? "bg-verified"
                            : dim.score >= 65
                              ? "bg-signal"
                              : "bg-red-500"
                        )}
                        style={{ width: `${Math.min(100, dim.score)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                      {dim.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Structured Quality Issues */}
          {report.structured_issues && report.structured_issues.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-line bg-canvas">
              <div className="flex items-center justify-between border-b border-line bg-subtle px-5 py-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-signal" />
                  <h2 className="text-sm font-semibold text-ink">
                    Detected issues
                  </h2>
                </div>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {report.structured_issues.length} findings
                </span>
              </div>
              <div className="divide-y divide-line">
                {report.structured_issues.map((issue, idx) => (
                  <div
                    key={`${issue.rule_id}-${idx}`}
                    className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize",
                            severityBadge(issue.severity)
                          )}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-sm font-medium text-ink">
                          {issue.evidence}
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary">
                        Suggested fix: {issue.proposed_action}
                        {issue.affected_columns.length > 0 && (
                          <>
                            {" "}
                            · Columns:{" "}
                            <span className="font-mono text-ink">
                              {issue.affected_columns.join(", ")}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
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
