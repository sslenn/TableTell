"use client";

import { useState } from "react";
import { CheckCircle2, Play, Sparkles, X } from "lucide-react";
import { executeApprovedCleaning } from "@/lib/api";
import type { CleaningPlan, CleaningResult } from "@/types/dataset";
import { cn } from "@/lib/utils";

interface CleaningPlanPanelProps {
  datasetId: string;
  plan: CleaningPlan;
  onClose: () => void;
  onApplied: (result: CleaningResult) => Promise<void>;
}

function riskPill(risk: "low" | "medium" | "high") {
  if (risk === "low") return "bg-verified-soft text-verified";
  if (risk === "medium") return "bg-amber-50 text-amber-700";
  return "bg-red-50 text-red-700";
}

export function CleaningPlanPanel({
  datasetId,
  plan,
  onClose,
  onApplied,
}: CleaningPlanPanelProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    plan.recommendations
      .filter((r) => r.approved || r.risk_level === "low")
      .map((r) => r.recommendation_id)
  );
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CleaningResult | null>(null);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApply = async () => {
    if (selectedIds.length === 0) return;
    setRunning(true);
    setError(null);
    try {
      const res = await executeApprovedCleaning(
        datasetId,
        selectedIds,
        `Applied ${selectedIds.length} approved quality fixes`
      );
      setResult(res);
      await onApplied(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not apply cleaning plan."
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-accent/30 bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-accent-soft/50 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-ink">
            Deterministic Cleaning Plan
          </h2>
          <span className="font-mono text-xs text-ink-muted">
            from v{plan.source_version} · {plan.recommendations.length} actions
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close cleaning plan"
          className="rounded p-1 text-ink-muted hover:bg-canvas hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {result ? (
        <div className="p-5">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-verified-soft p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-verified" />
            <div className="space-y-1 text-sm">
              <div className="font-semibold text-emerald-950">
                Published clean snapshot v{result.new_version ?? 2}
              </div>
              <p className="text-xs text-emerald-900">
                Rows: {result.original_rows.toLocaleString()} →{" "}
                {result.cleaned_rows.toLocaleString()} · Duplicates removed:{" "}
                {result.removed_duplicates.toLocaleString()} · Nulls imputed:{" "}
                {result.imputed_nulls.toLocaleString()}
                {result.health_score_before !== undefined &&
                  result.health_score_after !== undefined && (
                    <>
                      {" "}
                      · Health: {Math.round(result.health_score_before)} →{" "}
                      <strong>{Math.round(result.health_score_after)}/100</strong>
                    </>
                  )}
              </p>
            </div>
          </div>
        </div>
      ) : plan.recommendations.length === 0 ? (
        <div className="p-5 text-sm text-ink-secondary">
          No automated cleaning actions are needed for this dataset right now.
        </div>
      ) : (
        <div className="divide-y divide-line">
          {plan.recommendations.map((rec) => {
            const checked = selectedIds.includes(rec.recommendation_id);
            return (
              <label
                key={rec.recommendation_id}
                className="flex cursor-pointer items-start gap-3.5 px-5 py-3.5 transition-colors hover:bg-subtle/60"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(rec.recommendation_id)}
                  className="mt-1 h-4 w-4 rounded border-line-strong accent-accent"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-ink">
                      {rec.proposed_action}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        riskPill(rec.risk_level)
                      )}
                    >
                      {rec.risk_level} risk
                    </span>
                    {rec.affected_columns.length > 0 && (
                      <span className="font-mono text-xs text-ink-muted">
                        {rec.affected_columns.join(", ")}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {rec.reason} · {rec.affected_rows.toLocaleString()} rows (
                    {rec.affected_pct.toFixed(1)}%)
                  </p>
                </div>
              </label>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 bg-subtle px-5 py-3.5">
            {error ? (
              <span className="text-xs font-medium text-red-700">{error}</span>
            ) : (
              <span className="text-xs text-ink-muted">
                {selectedIds.length} of {plan.recommendations.length} selected ·
                Raw version stays untouched
              </span>
            )}
            <button
              type="button"
              disabled={running || selectedIds.length === 0}
              onClick={() => void handleApply()}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                {running ? "Applying fixes…" : "Apply selected fixes"}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
