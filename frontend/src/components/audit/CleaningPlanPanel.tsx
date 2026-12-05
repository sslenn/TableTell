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
  if (risk === "low") return "bg-[#ECFDF5] text-[#059669]";
  if (risk === "medium") return "bg-[#FEF3C7] text-[#B45309]";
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
    <section className="overflow-hidden rounded-[20px] border border-[#D97706]/35 bg-white shadow-[0_8px_30px_rgba(217,119,6,0.08)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] bg-[#F8F7F4]/80 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141210]">
            Deterministic Cleaning Plan
          </h2>
          <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309]">
            from v{plan.source_version} · {plan.recommendations.length} actions
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close cleaning plan"
          className="cursor-pointer rounded-full p-1.5 text-[#78716C] transition-colors hover:bg-white hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {result ? (
        <div className="p-5">
          <div className="flex items-start gap-3 rounded-[16px] border border-emerald-200 bg-[#ECFDF5] p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#059669]" />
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
                      <strong>
                        {Math.round(result.health_score_after)}/100
                      </strong>
                    </>
                  )}
              </p>
            </div>
          </div>
        </div>
      ) : plan.recommendations.length === 0 ? (
        <div className="p-5 text-sm text-[#57534E]">
          No automated cleaning actions are needed for this dataset right now.
        </div>
      ) : (
        <div className="divide-y divide-[#E7E5E4]">
          {plan.recommendations.map((rec) => {
            const checked = selectedIds.includes(rec.recommendation_id);
            return (
              <label
                key={rec.recommendation_id}
                className="flex cursor-pointer items-start gap-3.5 px-5 py-3.5 transition-colors hover:bg-[#F8F7F4]/70"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(rec.recommendation_id)}
                  className="mt-1 h-4 w-4 rounded border-[#D6D3D1] accent-[#1C1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#141210]">
                      {rec.proposed_action}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        riskPill(rec.risk_level)
                      )}
                    >
                      {rec.risk_level} risk
                    </span>
                    {rec.affected_columns.length > 0 && (
                      <span className="rounded-md border border-[#E7E5E4] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[11px] text-[#57534E]">
                        {rec.affected_columns.join(", ")}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {rec.reason} · {rec.affected_rows.toLocaleString()} rows (
                    {rec.affected_pct.toFixed(1)}%)
                  </p>
                </div>
              </label>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8F7F4]/70 px-5 py-3.5">
            {error ? (
              <span className="text-xs font-medium text-red-700">{error}</span>
            ) : (
              <span className="text-xs text-[#78716C]">
                {selectedIds.length} of {plan.recommendations.length} selected ·
                Raw Parquet version stays untouched
              </span>
            )}
            <button
              type="button"
              disabled={running || selectedIds.length === 0}
              onClick={() => void handleApply()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current text-[#F59E0B]" />
              <span>
                {running ? "Applying fixes…" : "Apply Selected Fixes"}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
