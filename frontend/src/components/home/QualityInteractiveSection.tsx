"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const RAW_HISTOGRAM = [
  { bucket: "<$0", pct: 22, outlier: true },
  { bucket: "$25", pct: 48, outlier: false },
  { bucket: "$50", pct: 76, outlier: false },
  { bucket: "$100", pct: 94, outlier: false },
  { bucket: "$150", pct: 68, outlier: false },
  { bucket: "$250", pct: 36, outlier: false },
  { bucket: "$500", pct: 16, outlier: false },
  { bucket: "$9k+", pct: 30, outlier: true },
] as const;

const CLEAN_HISTOGRAM = [
  { bucket: "<$0", pct: 2, outlier: false },
  { bucket: "$25", pct: 52, outlier: false },
  { bucket: "$50", pct: 80, outlier: false },
  { bucket: "$100", pct: 96, outlier: false },
  { bucket: "$150", pct: 72, outlier: false },
  { bucket: "$250", pct: 40, outlier: false },
  { bucket: "$500", pct: 18, outlier: false },
  { bucket: "$9k+", pct: 4, outlier: false },
] as const;

const QUALITY_ISSUES = [
  {
    id: "nulls",
    rawLabel: "312 missing tenure_months",
    rawSeverity: "Warning",
    cleanLabel: "312 nulls imputed (group median)",
    column: "tenure_months",
  },
  {
    id: "dups",
    rawLabel: "48 duplicate customer_id rows",
    rawSeverity: "Critical",
    cleanLabel: "48 exact duplicates removed",
    column: "customer_id",
  },
  {
    id: "outliers",
    rawLabel: "19 extreme order_value_usd outliers",
    rawSeverity: "Warning",
    cleanLabel: "Outliers capped & flagged deterministically",
    column: "order_value_usd",
  },
] as const;

export function QualityInteractiveSection() {
  const [qualityCleaned, setQualityCleaned] = useState<boolean>(false);
  const [isApplyingClean, setIsApplyingClean] = useState<boolean>(false);
  const [displayScore, setDisplayScore] = useState<number>(68);
  const animTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearInterval(animTimerRef.current);
      }
    };
  }, []);

  function handleApplyCleaningPlan() {
    if (qualityCleaned || isApplyingClean) return;
    setIsApplyingClean(true);

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setDisplayScore(97);
      setQualityCleaned(true);
      setIsApplyingClean(false);
      return;
    }

    let current = 68;
    animTimerRef.current = window.setInterval(() => {
      current += 3;
      if (current >= 97) {
        setDisplayScore(97);
        setQualityCleaned(true);
        setIsApplyingClean(false);
        if (animTimerRef.current !== null) {
          window.clearInterval(animTimerRef.current);
          animTimerRef.current = null;
        }
      } else {
        setDisplayScore(current);
      }
    }, 32);
  }

  function handleResetQuality() {
    if (animTimerRef.current !== null) {
      window.clearInterval(animTimerRef.current);
      animTimerRef.current = null;
    }
    setIsApplyingClean(false);
    setQualityCleaned(false);
    setDisplayScore(68);
  }

  const histogramData = qualityCleaned ? CLEAN_HISTOGRAM : RAW_HISTOGRAM;

  return (
    <section className="w-full bg-white py-20 px-6 sm:py-24 sm:px-8">
      <div className="mx-auto max-w-[1100px]">
        {/* Clean Editorial Split Header */}
        <div className="mb-12">
          <div className="flex items-center gap-2.5 font-mono text-xs text-[#78716C]">
            <span className="text-[#D97706]">02</span>
            <span className="h-px w-6 bg-[#D6D3D1]" />
            <span>Data Quality</span>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-12 md:items-end">
            <h2 className="text-[clamp(30px,4vw,44px)] font-normal leading-[1.1] tracking-[-0.025em] text-[#141210] md:col-span-7">
              Audit &amp; clean in{" "}
              <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                one click.
              </span>
            </h2>
            <p className="text-[15px] leading-[1.65] text-[#57534E] md:col-span-5">
              Click <strong className="font-semibold text-[#141210]">Apply Cleaning Plan</strong>{" "}
              below to watch column anomalies clear, the health score climb from
              68 to 97, and the dataset publish a verified{" "}
              <code className="font-mono text-[13px] text-[#141210]">v2</code>{" "}
              Parquet snapshot.
            </p>
          </div>
        </div>

        {/* Interactive Audit & Clean Card */}
        <div className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/60">
          {/* Top Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E4] bg-white px-5 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#141210]">
                    ecommerce_customer_churn.parquet
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors",
                      qualityCleaned
                        ? "bg-[#ECFDF5] text-[#059669]"
                        : "bg-[#FEF3C7] text-[#B45309]"
                    )}
                  >
                    <GitBranch className="h-3 w-3" />
                    {qualityCleaned ? "v2 cleaned" : "v1 raw"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#78716C]">
                  Column profile:{" "}
                  <code className="font-mono">order_value_usd</code> · 50,420
                  rows audited locally
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {qualityCleaned && (
                <button
                  type="button"
                  onClick={handleResetQuality}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6D3D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] transition-colors hover:border-[#141210] hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleApplyCleaningPlan}
                disabled={qualityCleaned || isApplyingClean}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                  qualityCleaned
                    ? "bg-[#ECFDF5] text-[#059669]"
                    : "cursor-pointer bg-[#1C1917] text-white hover:bg-[#D97706] active:scale-[0.98]"
                )}
              >
                {qualityCleaned ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Cleaning Plan Applied</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>
                      {isApplyingClean
                        ? "Applying Clean..."
                        : "Apply Cleaning Plan"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Content Grid: Score + Histogram on Left, Issues on Right */}
          <div className="grid gap-6 p-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E7E5E4] bg-white p-5 lg:col-span-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-xs font-medium text-[#78716C]">
                    Dataset Health Score
                  </div>
                  <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
                    <span
                      className={cn(
                        "text-4xl font-bold tracking-tight transition-colors duration-300",
                        qualityCleaned ? "text-[#059669]" : "text-[#B45309]"
                      )}
                    >
                      {displayScore}
                    </span>
                    <span className="text-sm text-[#78716C]">/100</span>
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    qualityCleaned
                      ? "bg-[#ECFDF5] text-[#059669]"
                      : "bg-[#FEF3C7] text-[#B45309]"
                  )}
                >
                  {qualityCleaned ? "Ready for DuckDB" : "3 issues flagged"}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#F8F7F4]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    qualityCleaned ? "bg-[#059669]" : "bg-[#D97706]"
                  )}
                  style={{ width: `${displayScore}%` }}
                />
              </div>

              {/* Column Histogram */}
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold text-[#141210]">
                    order_value_usd distribution
                  </span>
                  <span className="text-[#78716C]">
                    {qualityCleaned
                      ? "Outliers capped · smooth bell curve"
                      : "Red bars = negative & extreme outliers"}
                  </span>
                </div>
                <div className="flex h-32 items-end gap-2 rounded-xl border border-[#E7E5E4] bg-[#F8F7F4]/70 px-3 pt-4 pb-2">
                  {histogramData.map((bar) => (
                    <div
                      key={bar.bucket}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <div className="flex h-20 w-full items-end">
                        <div
                          className={cn(
                            "w-full rounded-t-md transition-all duration-500 motion-reduce:transition-none",
                            bar.outlier
                              ? "bg-red-500/80"
                              : qualityCleaned
                                ? "bg-[#059669]"
                                : "bg-[#D97706]"
                          )}
                          style={{ height: `${bar.pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[9.5px] text-[#78716C]">
                        {bar.bucket}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Issue Badges that flip to Passed */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E7E5E4] bg-white p-5 lg:col-span-6">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-medium text-[#78716C]">
                    Deterministic Audit Checks
                  </span>
                  <span className="font-mono text-[11px] text-[#78716C]">
                    0 LLM calls
                  </span>
                </div>

                <div className="space-y-2.5">
                  {QUALITY_ISSUES.map((issue) => (
                    <div
                      key={issue.id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-3 transition-colors duration-300",
                        qualityCleaned
                          ? "border-[#059669]/25 bg-[#ECFDF5]/40"
                          : "border-[#E7E5E4] bg-[#F8F7F4]/60"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#141210]">
                          {qualityCleaned ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                          ) : (
                            <AlertTriangle
                              className={cn(
                                "h-4 w-4 shrink-0",
                                issue.rawSeverity === "Critical"
                                  ? "text-red-600"
                                  : "text-[#D97706]"
                              )}
                            />
                          )}
                          <span>
                            {qualityCleaned ? issue.cleanLabel : issue.rawLabel}
                          </span>
                        </div>
                        <div className="mt-1 pl-6 font-mono text-[11px] text-[#78716C]">
                          col: {issue.column}
                        </div>
                      </div>

                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                          qualityCleaned
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : issue.rawSeverity === "Critical"
                              ? "bg-red-50 text-red-700"
                              : "bg-[#FEF3C7] text-[#B45309]"
                        )}
                      >
                        {qualityCleaned ? "Passed" : issue.rawSeverity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4] pt-3 text-xs text-[#57534E]">
                <span>
                  {qualityCleaned
                    ? "Immutable v1 raw preserved · v2 active in DuckDB"
                    : "Deterministic Python + DuckDB repair plan ready"}
                </span>
                <Link
                  href="/audit"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#B45309] transition-colors hover:text-[#141210]"
                >
                  <span>Open Audit</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
