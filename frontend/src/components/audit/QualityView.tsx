"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Database,
  Download,
  FileText,
  Layers,
  RefreshCw,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import {
  downloadCleaningRecipe,
  downloadDatasetExport,
  fetchAuditReport,
  fetchCleaningPlan,
} from "@/lib/api";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { ColumnProfileTable } from "@/components/audit/ColumnProfileTable";
import { CleaningPlanPanel } from "@/components/audit/CleaningPlanPanel";
import type { CleaningPlan, DatasetAuditReport } from "@/types/dataset";
import { cn } from "@/lib/utils";

function scoreColor(score: number) {
  if (score >= 85) return "text-[#047857]";
  if (score >= 65) return "text-[#B45309]";
  return "text-[#B91C1C]";
}

function severityBadge(sev: "critical" | "warning" | "info") {
  if (sev === "critical") return "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]";
  if (sev === "warning") return "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
  return "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]";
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
  const [exportingType, setExportingType] = useState<string | null>(null);

  const handleQuickExport = async (kind: "python" | "markdown" | "jsonl") => {
    if (!activeDatasetId) return;
    setExportingType(kind);
    try {
      if (kind === "jsonl") {
        await downloadDatasetExport(activeDatasetId, "jsonl");
      } else {
        await downloadCleaningRecipe(activeDatasetId, kind);
      }
    } catch (err) {
      setPlanState({
        datasetId: activeDatasetId,
        plan: null,
        error: err instanceof Error ? err.message : "Export failed.",
      });
    } finally {
      setExportingType(null);
    }
  };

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
      <div className="mx-auto max-w-4xl rounded-xl border border-[#CBD5E1] bg-white p-10 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#0F172A] text-[#60A5FA]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#0F172A]">
          No dataset selected for quality auditing
        </h1>
        <p className="mt-1.5 text-sm text-[#475569]">
          Upload a file or import from Open Data Hubs in Data Catalog first to
          profile columns and generate a deterministic cleaning plan.
        </p>
        <Link
          href="/datasets"
          className="mt-5 inline-flex items-center rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          Go to Data Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Crisp Operate-Mode Header & Single-Row Action Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0F172A]">
            Data Quality
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Deterministic profiling, health scoring, and versioned cleaning for{" "}
            <span className="rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#0F172A]">
              {activeDatasetId}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Grouped Reproducible Export Controls */}
          <div className="inline-flex items-center divide-x divide-[#CBD5E1] overflow-hidden rounded-lg border border-[#CBD5E1] bg-white">
            <button
              type="button"
              disabled={loading || !report || exportingType !== null}
              onClick={() => void handleQuickExport("python")}
              title="Download standalone reproducible Python cleaning script for Jupyter/Colab"
              className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] disabled:opacity-50"
            >
              <Code2 className="h-3.5 w-3.5 text-[#D97706]" />
              <span>{exportingType === "python" ? "…" : ".py"}</span>
            </button>
            <button
              type="button"
              disabled={loading || !report || exportingType !== null}
              onClick={() => void handleQuickExport("markdown")}
              title="Download shareable Markdown Data Health Report"
              className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5 text-[#475569]" />
              <span>{exportingType === "markdown" ? "…" : ".md"}</span>
            </button>
            <button
              type="button"
              disabled={loading || !report || exportingType !== null}
              onClick={() => void handleQuickExport("jsonl")}
              title="Export dataset as newline-delimited JSONL for ML/LLM workflows"
              className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-[#475569]" />
              <span>{exportingType === "jsonl" ? "…" : "JSONL"}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAudit(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            <span>Re-run</span>
          </button>

          <button
            type="button"
            disabled={planLoading || loading || !report}
            onClick={() => void handleGeneratePlan()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:opacity-60"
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
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error || planError}</span>
          </div>
          {error && (
            <button
              type="button"
              onClick={() => void loadAudit(true)}
              className="cursor-pointer rounded-md border border-[#FECACA] bg-white px-3 py-1 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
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
          <div className="h-24 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
          <div className="h-36 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
          <div className="h-64 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
        </div>
      ) : report ? (
        <>
          {/* Summary Strip */}
          <div className="grid divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#CBD5E1] bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            <div className="p-4.5">
              <div className="text-xs font-medium text-[#475569]">
                Health Score
              </div>
              <div
                className={cn(
                  "mt-1.5 font-mono text-[26px] font-semibold leading-none tabular-nums",
                  scoreColor(report.data_health_score)
                )}
              >
                {Math.round(report.data_health_score)}
                <span className="text-sm font-normal text-[#64748B]">/100</span>
              </div>
            </div>
            <div className="p-4.5">
              <div className="text-xs font-medium text-[#475569]">
                Rows Audited
              </div>
              <div className="mt-1.5 font-mono text-[24px] font-semibold leading-none text-[#0F172A] tabular-nums">
                {report.total_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-4.5">
              <div className="text-xs font-medium text-[#475569]">Columns</div>
              <div className="mt-1.5 font-mono text-[24px] font-semibold leading-none text-[#0F172A] tabular-nums">
                {report.total_cols}
              </div>
            </div>
            <div className="p-4.5">
              <div className="text-xs font-medium text-[#475569]">
                Duplicate Rows
              </div>
              <div className="mt-1.5 font-mono text-[24px] font-semibold leading-none text-[#0F172A] tabular-nums">
                {report.duplicate_rows.toLocaleString()}
              </div>
            </div>
            <div className="p-4.5">
              <div className="text-xs font-medium text-[#475569]">
                Flagged Issues
              </div>
              <div className="mt-1.5 font-mono text-[24px] font-semibold leading-none text-[#0F172A] tabular-nums">
                {report.structured_issues?.length ?? report.issues?.length ?? 0}
              </div>
            </div>
          </div>

          {/* Quality Dimensions — Unified 5-Column Strip (No Orphan Card) */}
          {report.dimensions && report.dimensions.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Quality Dimensions
                </h2>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {report.dimensions.length} dimensions evaluated
                </span>
              </div>
              <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#CBD5E1] bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-5">
                {report.dimensions.map((dim) => {
                  const Icon = dimensionIcon(dim.dimension);
                  return (
                    <div
                      key={dim.dimension}
                      className="flex flex-col p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className="h-4 w-4 shrink-0 text-[#D97706]" />
                          <span className="truncate text-xs font-semibold text-[#0F172A]">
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

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-200",
                            dim.score >= 85
                              ? "bg-[#10B981]"
                              : dim.score >= 65
                                ? "bg-[#F59E0B]"
                                : "bg-[#EF4444]"
                          )}
                          style={{ width: `${Math.min(100, dim.score)}%` }}
                        />
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                        {dim.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Detected Issues Panel */}
          {report.structured_issues && report.structured_issues.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    Detected Issues
                  </h2>
                </div>
                <span className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
                  {report.structured_issues.length} findings
                </span>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {report.structured_issues.map((issue, idx) => (
                  <div
                    key={`${issue.rule_id}-${idx}`}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold capitalize",
                            severityBadge(issue.severity)
                          )}
                        >
                          {issue.severity}
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {issue.rule_id}
                        </span>
                      </div>

                      <p className="break-words text-sm font-medium leading-relaxed text-[#0F172A]">
                        {issue.evidence}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                        <span>
                          <strong className="font-semibold text-[#334155]">
                            Suggested fix:
                          </strong>{" "}
                          {issue.proposed_action}
                        </span>
                        {issue.affected_columns?.map((col) => (
                          <span
                            key={col}
                            className="rounded border border-[#CBD5E1] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[11px] text-[#0F172A]"
                          >
                            {col}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="shrink-0 font-mono text-xs font-medium text-[#475569] tabular-nums">
                      {issue.affected_rows.toLocaleString()} rows (
                      {issue.affected_pct}%)
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Column Schema & Statistical Classification Table */}
          <ColumnProfileTable columns={report.columns} />
        </>
      ) : null}
    </div>
  );
}
