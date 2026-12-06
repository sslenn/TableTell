"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Database,
  GitBranch,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wand2,
} from "lucide-react";
import {
  TableTellMark,
  TableTellWordmark,
} from "@/components/brand/TableTellMark";
import { cn } from "@/lib/utils";

const JUMP_LINKS = [
  { id: "p1", num: "01", label: "Backdrop" },
  { id: "p2", num: "02", label: "Raw ↔ Clean" },
  { id: "p3", num: "03", label: "Navbar" },
  { id: "p4", num: "04", label: "Quality Clean" },
  { id: "p5", num: "05", label: "Sample Datasets" },
  { id: "p6", num: "06", label: "Headings" },
] as const;

const RAW_PREVIEW_ROWS = [
  {
    id: "CUS-4012",
    channel: "Paid Social",
    tenure: "NULL",
    signup: "2026-01-14",
    orderVal: "$142.00",
    flag: "null",
  },
  {
    id: "CUS-4012",
    channel: "Paid Social",
    tenure: "4 mo",
    signup: "01/14/26",
    orderVal: "$142.00",
    flag: "dup",
  },
  {
    id: "CUS-4019",
    channel: "Organic",
    tenure: "NULL",
    signup: "2026-02-03",
    orderVal: "-$19.00",
    flag: "outlier",
  },
] as const;

const CLEAN_BARS = [
  { label: "Paid Social", value: "28.4%", pct: 92 },
  { label: "Affiliate", value: "21.7%", pct: 70 },
  { label: "Email Campaign", value: "14.2%", pct: 46 },
  { label: "Organic Search", value: "12.1%", pct: 39 },
] as const;

const RAW_BARS = [
  { label: "Paid Social", value: "34.9% (?)", pct: 96 },
  { label: "Affiliate", value: "25.1% (?)", pct: 74 },
  { label: "NULL / Unknown", value: "18.6% (?)", pct: 56 },
  { label: "Organic Search", value: "9.8% (?)", pct: 32 },
] as const;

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

const SAMPLE_DATASETS = [
  {
    name: "ecommerce_customer_churn",
    file: "ecommerce_customer_churn.parquet",
    rows: "50,420 rows",
    cols: "14 cols",
    version: "v2 cleaned",
    score: 97,
    summary:
      "Customer lifecycle events, acquisition channels, and 90-day churn flags.",
    samplePrompt: "Which acquisition channels drive the highest 90-day churn?",
  },
  {
    name: "saas_subscription_financials",
    file: "saas_subscription_financials.parquet",
    rows: "18,900 rows",
    cols: "11 cols",
    version: "v1 verified",
    score: 99,
    summary:
      "Monthly recurring revenue, expansion, contraction, and plan tier cohorts.",
    samplePrompt: "Compare net MRR expansion across plan tiers this quarter.",
  },
  {
    name: "retail_superstore_sales",
    file: "retail_superstore_sales.parquet",
    rows: "9,994 rows",
    cols: "16 cols",
    version: "v2 cleaned",
    score: 95,
    summary:
      "Order-level regional sales, sub-category discounts, shipping, and margin.",
    samplePrompt: "Where are heavy discounts eroding profit margin most?",
  },
] as const;

const MINI_BEAM_ACTIVE = new Set([2, 4, 6, 9, 11]);

export default function PreviewTableTellPage() {
  // #p2 state: Raw CSV vs Cleaned Parquet v2
  const [heroDataMode, setHeroDataMode] = useState<"raw" | "clean">("raw");

  // #p4 state: Interactive Data Quality cleaning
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
    <div className="min-h-screen bg-[#F8F7F4] text-[#141210]">
      {/* Sticky Top Preview Navigation Bar */}
      <header className="sticky top-0 z-50 border-b border-[#E7E5E4] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-3 py-1.5 text-xs font-semibold text-[#141210] transition-colors hover:border-[#D97706] hover:text-[#B45309] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <span className="hidden h-4 w-px bg-[#E7E5E4] sm:inline-block" />
            <div className="hidden items-center gap-2 sm:flex">
              <TableTellMark size={20} />
              <span className="text-xs font-semibold text-[#57534E]">
                Differentiation Preview
              </span>
            </div>
          </div>

          <nav
            aria-label="Preview proposal sections"
            className="flex items-center gap-1 overflow-x-auto py-1"
          >
            {JUMP_LINKS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#57534E] transition-colors hover:bg-[#FEF3C7]/70 hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
              >
                <span className="font-mono text-[10px] text-[#D97706]">
                  {item.num}
                </span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* Page Intro */}
      <main className="mx-auto max-w-[1160px] space-y-10 px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E5E4] bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#B45309]">
            <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
            <span>Interactive Sandbox · Zero Existing Files Modified</span>
          </div>
          <h1 className="mt-4 text-[clamp(28px,4vw,42px)] font-normal leading-[1.12] tracking-[-0.03em] text-[#141210]">
            6 TableTell Differentiation Upgrades
          </h1>
          <p className="mt-3 text-[15px] leading-[1.65] text-[#57534E]">
            Compare each proposed upgrade side-by-side and click through the
            live controls below—strictly styled in TableTell&apos;s Charcoal +
            Signal Amber design system.
          </p>
        </div>

        {/* ================================================================
            #p1 — Hero Backdrop: Diagonal Beams vs. TableTell Dot-Matrix Field
           ================================================================ */}
        <section
          id="p1"
          className="scroll-mt-24 rounded-[24px] border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E7E5E4] pb-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D97706]">
                Proposal 01 · Hero Backdrop
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#141210] sm:text-2xl">
                Diagonal Beams vs. TableTell Dot-Matrix Field
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#57534E]">
              Echoes TableTell&apos;s 3×3 dot-matrix mark across the hero canvas
              with a calm warm amber focal glow instead of diagonal laser beams.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left: Current Diagonal Beams */}
            <div className="flex flex-col">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#57534E]">
                  Current · Diagonal Beams
                </span>
                <span className="rounded-full bg-[#F8F7F4] px-2.5 py-0.5 font-mono text-[10px] text-[#78716C]">
                  AgenticBI clone
                </span>
              </div>
              <div className="relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF4E8_100%)] p-8 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <div className="absolute -inset-x-[40%] -inset-y-[50%] flex rotate-45 justify-center gap-5">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <div
                        key={i}
                        className={cn(
                          "tt-hero-beam",
                          MINI_BEAM_ACTIVE.has(i) && "tt-hero-beam-active"
                        )}
                        style={
                          MINI_BEAM_ACTIVE.has(i)
                            ? ({
                                "--beam-delay": `${(i % 5) * 240}ms`,
                              } as React.CSSProperties)
                            : undefined
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="relative z-10 max-w-sm">
                  <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E5E4] bg-white/95 shadow-2xs">
                    <TableTellMark size={22} />
                  </div>
                  <div className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-2xl font-normal tracking-[-0.03em] text-transparent">
                    Clean Data &amp; Instant DuckDB Analytics
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#57534E]">
                    Diagonal beam backdrop borrowed from AgenticBI&apos;s hero
                    template.
                  </p>
                  <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-[#D6D3D1] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#57534E] shadow-2xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                    <span>Ask your Parquet tables...</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Proposed TableTell Dot-Matrix Field */}
            <div className="flex flex-col">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#141210]">
                  Proposed · TableTell Dot-Matrix Field
                </span>
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
                  TableTell signature
                </span>
              </div>
              <div
                className="relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-[20px] border border-[#D97706]/35 bg-[#FFFFFF] p-8 text-center"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 50% 42%, rgba(217,119,6,0.16) 0%, rgba(254,243,199,0.22) 32%, rgba(248,247,244,0.65) 70%, #FFFFFF 100%)",
                }}
              >
                {/* Warm Stone Dot-Matrix Grid Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle, rgba(20,18,16,0.15) 1.2px, transparent 1.2px)",
                    backgroundSize: "20px 20px",
                    maskImage:
                      "radial-gradient(ellipse 78% 72% at 50% 48%, black 35%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 78% 72% at 50% 48%, black 35%, transparent 100%)",
                  }}
                />

                <div className="relative z-10 max-w-sm">
                  <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E7E5E4] bg-white shadow-sm">
                    <TableTellMark size={26} />
                  </div>
                  <div className="text-2xl font-normal tracking-[-0.03em] text-[#141210]">
                    Clean data first.{" "}
                    <span className="bg-[linear-gradient(135deg,#141210_15%,#B45309_100%)] bg-clip-text text-transparent">
                      Verified DuckDB answers.
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#57534E]">
                    Structured dot-matrix field echoes our brand mark and
                    tabular Parquet precision.
                  </p>
                  <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-[#D97706]/40 bg-white/95 px-3.5 py-1.5 text-[11px] font-medium text-[#141210] shadow-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                    <span>50,420 verified Parquet rows ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            #p2 — Interactive Hero Card: Raw CSV (64/100) ↔ Cleaned Parquet v2 (97/100)
           ================================================================ */}
        <section
          id="p2"
          className="scroll-mt-24 rounded-[24px] border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E7E5E4] pb-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D97706]">
                Proposal 02 · Interactive Hero Card
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#141210] sm:text-2xl">
                Raw CSV (64/100) ↔ Cleaned Parquet v2 (97/100) Toggle
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#57534E]">
              Lets visitors feel TableTell&apos;s core differentiator right in
              the hero: dirty raw files produce noisy charts until deterministic
              cleaning runs first.
            </p>
          </div>

          <div className="overflow-hidden rounded-[20px] border-[1.5px] border-[#D6D3D1] bg-white shadow-[0_14px_40px_rgba(217,119,6,0.08)]">
            {/* Interactive Header Bar with Mode Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] bg-[#F8F7F4] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <TableTellMark size={20} />
                <span className="font-mono text-xs font-semibold text-[#141210]">
                  {heroDataMode === "raw"
                    ? "ecommerce_customer_churn.csv"
                    : "ecommerce_customer_churn.parquet (v2)"}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Compare raw CSV against cleaned Parquet"
                className="inline-flex rounded-full border border-[#E7E5E4] bg-white p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroDataMode === "raw"}
                  onClick={() => setHeroDataMode("raw")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    heroDataMode === "raw"
                      ? "bg-[#1C1917] text-white shadow-xs"
                      : "text-[#57534E] hover:text-[#141210]"
                  )}
                >
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span>Raw CSV · 64/100</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroDataMode === "clean"}
                  onClick={() => setHeroDataMode("clean")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    heroDataMode === "clean"
                      ? "bg-[#1C1917] text-white shadow-xs"
                      : "text-[#57534E] hover:text-[#141210]"
                  )}
                >
                  <span className="h-2 w-2 rounded-full bg-[#059669]" />
                  <span>Cleaned Parquet v2 · 97/100</span>
                </button>
              </div>
            </div>

            {/* Split Body */}
            <div className="grid lg:grid-cols-12">
              {heroDataMode === "raw" ? (
                <>
                  {/* Left: Raw CSV Mini Table with Highlighted Warnings */}
                  <div className="border-b border-[#E7E5E4] bg-[#FFFBEB]/40 p-5 lg:col-span-6 lg:border-r lg:border-b-0">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        3 quality blockers detected in raw CSV
                      </span>
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-red-700">
                        Health 64/100
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-[#E7E5E4] bg-white">
                      <table className="w-full text-left font-mono text-[11.5px]">
                        <thead className="border-b border-[#E7E5E4] bg-[#F8F7F4] text-[10px] uppercase text-[#78716C]">
                          <tr>
                            <th className="px-3 py-2">customer_id</th>
                            <th className="px-3 py-2">channel</th>
                            <th className="px-3 py-2">tenure</th>
                            <th className="px-3 py-2">signup</th>
                            <th className="px-3 py-2">order_usd</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E7E5E4]">
                          {RAW_PREVIEW_ROWS.map((row, idx) => (
                            <tr key={`${row.id}-${idx}`}>
                              <td
                                className={cn(
                                  "px-3 py-2",
                                  row.flag === "dup" &&
                                    "bg-red-50 font-semibold text-red-700"
                                )}
                              >
                                {row.id}
                                {row.flag === "dup" && (
                                  <span className="ml-1 rounded bg-red-100 px-1 text-[9px]">
                                    DUP
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-[#57534E]">
                                {row.channel}
                              </td>
                              <td
                                className={cn(
                                  "px-3 py-2",
                                  row.tenure === "NULL"
                                    ? "bg-[#FEF3C7] font-semibold text-[#B45309]"
                                    : "text-[#57534E]"
                                )}
                              >
                                {row.tenure}
                              </td>
                              <td
                                className={cn(
                                  "px-3 py-2",
                                  row.signup.includes("/")
                                    ? "bg-[#FEF3C7] font-semibold text-[#B45309]"
                                    : "text-[#57534E]"
                                )}
                              >
                                {row.signup}
                              </td>
                              <td
                                className={cn(
                                  "px-3 py-2",
                                  row.flag === "outlier"
                                    ? "bg-red-50 font-semibold text-red-700"
                                    : "text-[#57534E]"
                                )}
                              >
                                {row.orderVal}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-medium text-[#B45309]">
                        312 null tenures
                      </span>
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-medium text-red-700">
                        48 duplicate IDs
                      </span>
                      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-medium text-[#B45309]">
                        Mixed date strings
                      </span>
                    </div>
                  </div>

                  {/* Right: Noisy Output Warning */}
                  <div className="flex flex-col justify-between p-5 lg:col-span-6">
                    <div>
                      <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#E7E5E4] pb-3.5">
                        <div>
                          <div className="text-xs font-medium text-red-700">
                            Unverified raw result (skewed)
                          </div>
                          <div className="mt-0.5 text-2xl font-bold tracking-tight text-[#141210]">
                            34.9% churn{" "}
                            <span className="font-mono text-xs font-semibold text-red-600">
                              ±6.5% drift
                            </span>
                          </div>
                        </div>
                        <p className="max-w-[190px] text-right text-xs text-[#57534E]">
                          Duplicate IDs and NULL buckets distort channel totals.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {RAW_BARS.map((bar) => (
                          <div key={bar.label} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#57534E]">
                                {bar.label}
                              </span>
                              <span className="font-mono text-red-700">
                                {bar.value}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F8F7F4]">
                              <div
                                className="h-full rounded-full bg-red-400/75 transition-all duration-300"
                                style={{ width: `${bar.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4] pt-3">
                      <span className="text-[11.5px] text-[#78716C]">
                        Flip to cleaned Parquet to see verified SQL
                      </span>
                      <button
                        type="button"
                        onClick={() => setHeroDataMode("clean")}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1C1917] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#D97706]"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        <span>View Cleaned Parquet v2</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Left: Dark Charcoal Verified DuckDB SQL */}
                  <div className="border-b border-[#E7E5E4] bg-[#141210] p-5 text-left lg:col-span-6 lg:border-r lg:border-b-0">
                    <div className="mb-3 flex items-center justify-between text-xs text-stone-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-stone-200">
                        <Terminal className="h-3.5 w-3.5 text-amber-400" />
                        Verified DuckDB SQL · v2 Parquet
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        97/100 · read-only
                      </span>
                    </div>
                    <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-stone-200">
                      <code>{`SELECT acquisition_channel,
       COUNT(*) AS customers,
       ROUND(AVG(is_churned) * 100, 1) AS churn_pct
FROM ecommerce_customer_churn_v2
GROUP BY 1
ORDER BY churn_pct DESC
LIMIT 4;`}</code>
                    </pre>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-800 pt-3 font-mono text-[11px] text-stone-400">
                      <span className="text-emerald-400">✓ 0 duplicates</span>
                      <span>·</span>
                      <span className="text-emerald-400">✓ 312 nulls imputed</span>
                      <span>·</span>
                      <span className="text-amber-400">14ms local DuckDB</span>
                    </div>
                  </div>

                  {/* Right: Verified Emerald + Amber Metric Bars */}
                  <div className="flex flex-col justify-between p-5 lg:col-span-6">
                    <div>
                      <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#E7E5E4] pb-3.5">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verified answer · Health 97/100
                          </div>
                          <div className="mt-0.5 text-2xl font-bold tracking-tight text-[#141210]">
                            28.4% churn
                          </div>
                        </div>
                        <p className="max-w-[200px] text-right text-xs text-[#57534E]">
                          Paid Social drops 2.3× faster than Organic Search.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {CLEAN_BARS.map((bar) => (
                          <div key={bar.label} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#141210]">
                                {bar.label}
                              </span>
                              <span className="font-mono font-medium text-[#57534E]">
                                {bar.value}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F8F7F4]">
                              <div
                                className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                                style={{ width: `${bar.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4] pt-3">
                      <button
                        type="button"
                        onClick={() => setHeroDataMode("raw")}
                        className="cursor-pointer text-xs font-medium text-[#78716C] transition-colors hover:text-[#141210]"
                      >
                        ← Compare Raw CSV
                      </button>
                      <Link
                        href="/studio"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] transition-colors hover:text-[#141210]"
                      >
                        <span>Try in Studio</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ================================================================
            #p3 — Navbar Style: Floating Double-Pill vs. Full-Width Architectural Top Bar
           ================================================================ */}
        <section
          id="p3"
          className="scroll-mt-24 rounded-[24px] border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E7E5E4] pb-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D97706]">
                Proposal 03 · Navigation Chrome
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#141210] sm:text-2xl">
                Floating Double-Pill vs. Full-Width Architectural Top Bar
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#57534E]">
              Stacked live comparison of the current floating pill chrome
              against a calmer, full-width architectural bar suited to data
              tooling.
            </p>
          </div>

          <div className="space-y-6">
            {/* Option A: Current Floating Double-Pill */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#57534E]">
                  Current · Floating Pill Clusters
                </span>
                <span className="rounded-full bg-[#F8F7F4] px-2.5 py-0.5 font-mono text-[10px] text-[#78716C]">
                  3 separated pills
                </span>
              </div>
              <div className="overflow-x-auto rounded-[18px] border border-[#E7E5E4] bg-[linear-gradient(180deg,#FAF4E8_0%,#F8F7F4_100%)] px-4 py-4">
                <div className="mx-auto flex min-w-[680px] items-center justify-between gap-4">
                  <div className="flex h-[48px] items-center gap-2.5 rounded-full border border-[#E7E5E4] bg-white/95 px-4 shadow-xs">
                    <TableTellMark size={22} />
                    <TableTellWordmark className="text-[16px]" />
                  </div>

                  <div className="flex h-[48px] items-center gap-1 rounded-full border border-[#E7E5E4] bg-white/95 px-3 text-sm font-medium text-[#141210] shadow-xs">
                    <span className="inline-flex items-center gap-1 rounded-full px-3 py-1.5">
                      Product
                      <ChevronDown className="h-3.5 w-3.5 text-[#78716C]" />
                    </span>
                    <span className="rounded-full px-3 py-1.5">
                      How it Works
                    </span>
                    <span className="rounded-full px-3 py-1.5">Privacy</span>
                    <span className="rounded-full px-3 py-1.5">Compare</span>
                    <span className="rounded-full px-3 py-1.5">FAQ</span>
                  </div>

                  <div className="flex h-[48px] items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-white/95 px-2 shadow-xs">
                    <span className="px-3 py-1.5 text-sm font-medium text-[#141210]">
                      Login
                    </span>
                    <span className="rounded-full bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white">
                      Open Workspace
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Option B: Proposed Full-Width Architectural Top Bar */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#141210]">
                  Proposed · Full-Width Architectural Top Bar
                </span>
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
                  Crisp edge-to-edge precision
                </span>
              </div>
              <div className="overflow-x-auto rounded-[18px] border border-[#D97706]/35 bg-[#F8F7F4] pb-4">
                <div className="border-b border-[#E7E5E4] bg-white px-6">
                  <div className="mx-auto flex h-16 min-w-[680px] items-center justify-between gap-6">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2.5">
                        <TableTellMark size={24} />
                        <TableTellWordmark className="text-[17px]" />
                      </div>
                      <span className="h-4 w-px bg-[#E7E5E4]" />
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#78716C]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                        DuckDB + Parquet
                      </span>
                    </div>

                    <div className="flex items-center gap-6 text-[14px] font-medium text-[#57534E]">
                      <span className="inline-flex items-center gap-1 text-[#141210]">
                        Product
                        <ChevronDown className="h-3.5 w-3.5 text-[#D97706]" />
                      </span>
                      <span>How it Works</span>
                      <span>Privacy</span>
                      <span>Compare</span>
                      <span>FAQ</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[14px] font-medium text-[#141210]">
                        Login
                      </span>
                      <span className="rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white">
                        Open Workspace
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-6 pt-3 text-center text-[11px] text-[#78716C]">
                  Zero competing pill borders—anchors cleanly against hero
                  dot-matrix and white/stone bands below.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            #p4 — Interactive Data Quality Showcase ("Audit & Clean in 1 Click")
           ================================================================ */}
        <section
          id="p4"
          className="scroll-mt-24 rounded-[24px] border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E7E5E4] pb-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D97706]">
                Proposal 04 · Interactive Quality Proof
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#141210] sm:text-2xl">
                Audit &amp; Clean in 1 Click
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#57534E]">
              Click <strong className="text-[#141210]">Apply Cleaning Plan</strong>{" "}
              to watch the score animate from 68 → 97, outliers clear in the
              histogram, and the snapshot promote from{" "}
              <code className="font-mono">v1 raw</code> to{" "}
              <code className="font-mono">v2 cleaned</code>.
            </p>
          </div>

          <div className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/60">
            {/* Top Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E4] bg-white px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-amber-400">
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
                    Column profile: <code className="font-mono">order_value_usd</code>{" "}
                    · 50,420 rows audited locally
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {qualityCleaned && (
                  <button
                    type="button"
                    onClick={handleResetQuality}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6D3D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] transition-colors hover:border-[#141210] hover:text-[#141210]"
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
                    "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all",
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
                    <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#78716C]">
                      Dataset Health Score
                    </div>
                    <div className="mt-1 flex items-baseline gap-1 font-mono">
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
                              "w-full rounded-t-md transition-all duration-500",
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
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#78716C]">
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
                              {qualityCleaned
                                ? issue.cleanLabel
                                : issue.rawLabel}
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
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#B45309] hover:text-[#141210]"
                  >
                    <span>Open Audit</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            #p5 — 3-Card Interactive Sample Dataset Strip
           ================================================================ */}
        <section
          id="p5"
          className="scroll-mt-24 rounded-[24px] border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E7E5E4] pb-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D97706]">
                Proposal 05 · Real Product Proof
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#141210] sm:text-2xl">
                3-Card Interactive Sample Dataset Strip
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#57534E]">
              Replaces the generic 2-row scrolling persona marquee + redundant
              category callout with 3 real Parquet tables visitors can open in 1
              click.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {SAMPLE_DATASETS.map((dataset) => (
              <div
                key={dataset.name}
                className="group flex flex-col justify-between rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/70 p-5 transition-all duration-200 hover:border-[#D97706]/60 hover:bg-white hover:shadow-[0_12px_32px_-12px_rgba(217,119,6,0.16)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-amber-400">
                      <Database className="h-4 w-4" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#059669]">
                      <ShieldCheck className="h-3 w-3" />
                      {dataset.score}/100
                    </span>
                  </div>

                  <h3 className="mt-4 truncate font-mono text-[14px] font-semibold text-[#141210]">
                    {dataset.name}
                  </h3>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#78716C]">
                    <span>{dataset.rows}</span>
                    <span>·</span>
                    <span>{dataset.cols}</span>
                    <span>·</span>
                    <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-semibold text-[#B45309]">
                      {dataset.version}
                    </span>
                  </div>

                  <p className="mt-3 text-[13px] leading-relaxed text-[#57534E]">
                    {dataset.summary}
                  </p>

                  <div className="mt-3.5 rounded-xl border border-[#E7E5E4] bg-white px-3 py-2 text-[11.5px] italic text-[#57534E]">
                    &ldquo;{dataset.samplePrompt}&rdquo;
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[#E7E5E4] pt-3.5">
                  <Link
                    href="/audit"
                    className="inline-flex flex-1 items-center justify-center rounded-full border border-[#D6D3D1] bg-white px-3 py-1.5 text-xs font-semibold text-[#141210] transition-colors hover:border-[#141210]"
                  >
                    Audit Quality
                  </Link>
                  <Link
                    href="/studio"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#D97706]"
                  >
                    <span>Ask Table</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ================================================================
            #p6 — Heading Style: Centered ALL-CAPS Eyebrows vs. Clean Editorial Split
           ================================================================ */}
        <section
          id="p6"
          className="scroll-mt-24 rounded-[24px] border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E7E5E4] pb-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D97706]">
                Proposal 06 · Typographic Rhythm
              </span>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#141210] sm:text-2xl">
                Centered ALL-CAPS Eyebrows vs. Clean Editorial Split
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#57534E]">
              Dropping repetitive centered uppercase eyebrows in favor of calm,
              left-aligned editorial split headers reduces SaaS-template noise.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left: Current Centered ALL-CAPS Eyebrows */}
            <div className="flex flex-col">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#57534E]">
                  Current · Centered ALL-CAPS Eyebrow
                </span>
                <span className="rounded-full bg-[#F8F7F4] px-2.5 py-0.5 font-mono text-[10px] text-[#78716C]">
                  Repeated 6× on page
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-center rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4] p-8 text-center">
                <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
                  BUILT FOR TEAMS WHERE DATA TRUST ISN&apos;T OPTIONAL
                </div>
                <h3 className="mt-3 text-[28px] font-normal leading-[1.15] tracking-[-0.025em] text-[#141210]">
                  Your data{" "}
                  <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                    stays yours.
                  </span>
                </h3>
                <p className="mx-auto mt-3 max-w-sm text-[14px] leading-[1.65] text-[#57534E]">
                  Every table stays inside your local Parquet workspace while
                  DuckDB enforces read-only SQL validation.
                </p>
                <div className="mt-5 flex justify-center">
                  <span className="rounded-full bg-white px-3 py-1 text-[11px] text-[#78716C] border border-[#E7E5E4]">
                    Centered symmetry on every band
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Proposed Clean Editorial Split */}
            <div className="flex flex-col">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#141210]">
                  Proposed · Clean Editorial Split
                </span>
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
                  Calmer · Higher craft
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between rounded-[20px] border border-[#D97706]/35 bg-white p-8 text-left">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#78716C]">
                    <span className="text-[#D97706]">04</span>
                    <span className="h-px w-6 bg-[#D6D3D1]" />
                    <span>Privacy &amp; Execution</span>
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-12 sm:items-end">
                    <h3 className="text-[28px] font-normal leading-[1.12] tracking-[-0.03em] text-[#141210] sm:col-span-6">
                      Your tables never leave the lakehouse.
                    </h3>
                    <div className="sm:col-span-6">
                      <p className="text-[14px] leading-[1.65] text-[#57534E]">
                        DuckDB runs locally on versioned Parquet snapshots. Only
                        compact schema metadata is ever shared with Gemini.
                      </p>
                      <Link
                        href="/privacy"
                        className="mt-3 inline-flex items-center gap-1 border-b border-[#D6D3D1] pb-0.5 text-xs font-semibold text-[#141210] transition-colors hover:border-[#D97706] hover:text-[#B45309]"
                      >
                        <span>Read privacy architecture</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#E7E5E4] pt-3 text-[11px] text-[#78716C]">
                  Left-anchored hierarchy pairs crisp numerals with asymmetric
                  copy—zero shouting uppercase eyebrows.
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
