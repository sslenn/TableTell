"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  ShieldCheck,
  Terminal,
  Wand2,
} from "lucide-react";
import { TableTellMark } from "@/components/brand/TableTellMark";
import { cn } from "@/lib/utils";

interface DemoScenario {
  id: string;
  label: string;
  dataset: string;
  version: string;
  rows: string;
  qualityScore: number;
  qualityNote: string;
  prompt: string;
  sql: string;
  durationMs: number;
  headlineMetric: {
    label: string;
    value: string;
    detail: string;
  };
  bars: Array<{ label: string; value: string; pct: number }>;
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "churn",
    label: "Customer churn",
    dataset: "ecommerce_customer_churn.parquet",
    version: "v2 cleaned",
    rows: "50,420 rows",
    qualityScore: 97,
    qualityNote: "0 duplicate IDs, 312 null tenure values imputed",
    prompt: "Which acquisition channels have the highest 90-day churn rate?",
    sql: `SELECT acquisition_channel,
       COUNT(*) AS customers,
       ROUND(AVG(is_churned) * 100, 1) AS churn_pct
FROM ecommerce_customer_churn
GROUP BY 1
ORDER BY churn_pct DESC
LIMIT 4;`,
    durationMs: 14,
    headlineMetric: {
      label: "Highest risk segment",
      value: "28.4% churn",
      detail: "Paid Social drops 2.3x faster than Organic Search",
    },
    bars: [
      { label: "Paid Social", value: "28.4%", pct: 92 },
      { label: "Affiliate", value: "21.7%", pct: 70 },
      { label: "Email Campaign", value: "14.2%", pct: 46 },
      { label: "Organic Search", value: "12.1%", pct: 39 },
    ],
  },
  {
    id: "saas",
    label: "SaaS MRR",
    dataset: "saas_subscription_financials.parquet",
    version: "v1 verified",
    rows: "18,900 rows",
    qualityScore: 99,
    qualityNote: "Schema validated, currency columns normalized",
    prompt: "Compare net MRR expansion across plan tiers this quarter",
    sql: `SELECT plan_tier,
       ROUND(SUM(expansion_mrr - churn_mrr), 0) AS net_mrr
FROM saas_subscription_financials
WHERE billing_quarter = '2026-Q4'
GROUP BY 1
ORDER BY net_mrr DESC;`,
    durationMs: 9,
    headlineMetric: {
      label: "Net MRR expansion",
      value: "+$184,200",
      detail: "Enterprise accounts drive 64% of quarterly net growth",
    },
    bars: [
      { label: "Enterprise", value: "$118.4k", pct: 95 },
      { label: "Growth", value: "$49.2k", pct: 48 },
      { label: "Pro", value: "$16.6k", pct: 22 },
      { label: "Starter", value: "-$3.1k", pct: 8 },
    ],
  },
  {
    id: "retail",
    label: "Superstore margin",
    dataset: "retail_superstore_sales.parquet",
    version: "v2 cleaned",
    rows: "9,994 rows",
    qualityScore: 95,
    qualityNote: "Outlier discounts flagged, date formats unified",
    prompt: "Where are heavy discounts hurting profit margin the most?",
    sql: `SELECT sub_category,
       ROUND(AVG(discount) * 100, 1) AS avg_discount,
       ROUND(SUM(profit), 0) AS total_profit
FROM retail_superstore_sales
GROUP BY 1
ORDER BY total_profit ASC
LIMIT 4;`,
    durationMs: 11,
    headlineMetric: {
      label: "Margin leak detected",
      value: "-$17,725",
      detail: "Tables lose money whenever discount exceeds 25%",
    },
    bars: [
      { label: "Tables (34% disc.)", value: "-$17.7k", pct: 88 },
      { label: "Bookcases (29% disc.)", value: "-$3.5k", pct: 42 },
      { label: "Supplies (18% disc.)", value: "-$1.2k", pct: 24 },
      { label: "Fasteners (9% disc.)", value: "+$0.9k", pct: 12 },
    ],
  },
];

type RawFlag = "" | "warn" | "crit";

interface RawSnapshot {
  file: string;
  columns: string[];
  rows: Array<{ cells: string[]; flags: RawFlag[] }>;
  issues: Array<{ label: string; kind: "warn" | "crit" }>;
  headlineLabel: string;
  headlineValue: string;
  headlineDrift: string;
  detail: string;
  bars: Array<{ label: string; value: string; pct: number }>;
}

const RAW_BY_ID: Record<string, RawSnapshot> = {
  churn: {
    file: "ecommerce_customer_churn.csv",
    columns: ["customer_id", "channel", "tenure", "signup", "order_usd"],
    rows: [
      {
        cells: ["CUS-4012", "Paid Social", "NULL", "2026-01-14", "$142.00"],
        flags: ["", "", "warn", "", ""],
      },
      {
        cells: ["CUS-4012", "Paid Social", "4 mo", "01/14/26", "$142.00"],
        flags: ["crit", "", "", "warn", ""],
      },
      {
        cells: ["CUS-4019", "Organic", "NULL", "2026-02-03", "-$19.00"],
        flags: ["", "", "warn", "", "crit"],
      },
    ],
    issues: [
      { label: "312 null tenures", kind: "warn" },
      { label: "48 duplicate IDs", kind: "crit" },
      { label: "Mixed date strings", kind: "warn" },
    ],
    headlineLabel: "Unverified raw result (skewed)",
    headlineValue: "34.9% churn",
    headlineDrift: "±6.5% drift",
    detail: "Duplicate IDs and NULL buckets distort channel totals.",
    bars: [
      { label: "Paid Social", value: "34.9% (?)", pct: 96 },
      { label: "Affiliate", value: "25.1% (?)", pct: 74 },
      { label: "NULL / Unknown", value: "18.6% (?)", pct: 56 },
      { label: "Organic Search", value: "9.8% (?)", pct: 32 },
    ],
  },
  saas: {
    file: "saas_subscription_financials.csv",
    columns: ["account_id", "plan_tier", "expansion", "quarter", "mrr"],
    rows: [
      {
        cells: ["ACC-881", "Enterprise", "$12,400", "2026-Q4", "$48,200"],
        flags: ["", "", "", "", ""],
      },
      {
        cells: ["ACC-881", "enterprise ", "$12,400", "Q4 2026", "$48,200"],
        flags: ["crit", "warn", "", "warn", ""],
      },
      {
        cells: ["ACC-902", "Pro", "NULL", "2026-Q4", "€9,100"],
        flags: ["", "", "warn", "", "crit"],
      },
    ],
    issues: [
      { label: "Mixed currencies", kind: "crit" },
      { label: "Duplicate accounts", kind: "crit" },
      { label: "Inconsistent tier labels", kind: "warn" },
    ],
    headlineLabel: "Unverified raw result (inflated)",
    headlineValue: "+$231,900",
    headlineDrift: "+25% overstated",
    detail: "Duplicate rows and mixed currencies inflate expansion MRR.",
    bars: [
      { label: "Enterprise", value: "$151.2k (?)", pct: 98 },
      { label: "enterprise (dup)", value: "$33.9k (?)", pct: 52 },
      { label: "Pro", value: "$16.6k", pct: 26 },
      { label: "Starter", value: "$30.2k (?)", pct: 34 },
    ],
  },
  retail: {
    file: "retail_superstore_sales.csv",
    columns: ["order_id", "sub_category", "discount", "ship_date", "profit"],
    rows: [
      {
        cells: ["US-1001", "Tables", "0.34", "2026-03-02", "-$412.80"],
        flags: ["", "", "", "", ""],
      },
      {
        cells: ["US-1002", "Tables", "34%", "03/04/26", "NULL"],
        flags: ["", "", "warn", "warn", "warn"],
      },
      {
        cells: ["US-1003", "Fasteners", "0.09", "2026-03-05", "$91,000.00"],
        flags: ["", "", "", "", "crit"],
      },
    ],
    issues: [
      { label: "Mixed discount formats", kind: "warn" },
      { label: "Extreme profit outliers", kind: "crit" },
      { label: "Mixed date strings", kind: "warn" },
    ],
    headlineLabel: "Unverified raw result (distorted)",
    headlineValue: "+$52,310",
    headlineDrift: "hides margin leak",
    detail: "One outlier order masks the real discount-driven losses.",
    bars: [
      { label: "Fasteners (outlier)", value: "+$91.0k (?)", pct: 96 },
      { label: "Supplies", value: "-$1.2k", pct: 20 },
      { label: "Bookcases", value: "-$3.5k", pct: 30 },
      { label: "Tables", value: "NULL rows (?)", pct: 44 },
    ],
  },
};

const RAW_SCORE = 64;

function flagCellClass(flag: RawFlag): string {
  if (flag === "crit") return "bg-red-50 font-semibold text-red-700";
  if (flag === "warn") return "bg-[#FEF3C7] font-semibold text-[#B45309]";
  return "text-[#57534E]";
}

function RawPreview({
  raw,
  onSwitchToClean,
}: {
  raw: RawSnapshot;
  onSwitchToClean: () => void;
}) {
  return (
    <div className="grid lg:grid-cols-12">
      <div className="border-b border-[#E7E5E4] bg-[#FFFBEB]/40 p-5 text-left lg:col-span-6 lg:border-r lg:border-b-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            {raw.issues.length} quality blockers in raw CSV
          </span>
          <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-red-700">
            Health {RAW_SCORE}/100
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E7E5E4] bg-white">
          <table className="w-full text-left font-mono text-[11.5px]">
            <thead className="border-b border-[#E7E5E4] bg-[#F8F7F4] text-[10px] uppercase text-[#78716C]">
              <tr>
                {raw.columns.map((col) => (
                  <th key={col} className="px-3 py-2">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {raw.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.cells.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={cn("px-3 py-2", flagCellClass(row.flags[cIdx]))}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
          {raw.issues.map((issue) => (
            <span
              key={issue.label}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-medium",
                issue.kind === "crit"
                  ? "bg-red-50 text-red-700"
                  : "bg-[#FEF3C7] text-[#B45309]"
              )}
            >
              {issue.label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between p-5 text-left lg:col-span-6">
        <div>
          <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#E7E5E4] pb-3.5">
            <div>
              <div className="text-xs font-medium text-red-700">
                {raw.headlineLabel}
              </div>
              <div className="mt-0.5 text-2xl font-bold tracking-tight text-[#141210]">
                {raw.headlineValue}{" "}
                <span className="font-mono text-xs font-semibold text-red-600">
                  {raw.headlineDrift}
                </span>
              </div>
            </div>
            <p className="max-w-[200px] text-right text-xs leading-relaxed text-[#57534E]">
              {raw.detail}
            </p>
          </div>

          <div className="space-y-2.5">
            {raw.bars.map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#57534E]">{bar.label}</span>
                  <span className="font-mono text-red-700">{bar.value}</span>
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E5E4]/80 pt-3">
          <span className="text-[11.5px] text-[#78716C]">
            Flip to cleaned Parquet to see verified SQL
          </span>
          <button
            type="button"
            onClick={onSwitchToClean}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1C1917] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#D97706]"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>View Cleaned Parquet v2</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// 20 vertical lines; active 1-indexed beams 6, 8, 10, 15, 17 with staggered delays
const BEAM_COUNT = 20;
const ACTIVE_BEAM_DELAYS: Record<number, string> = {
  5: "0ms",
  7: "250ms",
  9: "500ms",
  14: "600ms",
  16: "500ms",
};

function matchScenarioFromPrompt(input: string, fallbackId: string): string {
  const lower = input.toLowerCase();
  if (
    lower.includes("mrr") ||
    lower.includes("saas") ||
    lower.includes("tier") ||
    lower.includes("revenue") ||
    lower.includes("expansion")
  ) {
    return "saas";
  }
  if (
    lower.includes("margin") ||
    lower.includes("discount") ||
    lower.includes("profit") ||
    lower.includes("superstore") ||
    lower.includes("retail")
  ) {
    return "retail";
  }
  if (
    lower.includes("churn") ||
    lower.includes("channel") ||
    lower.includes("retention") ||
    lower.includes("customer")
  ) {
    return "churn";
  }
  return fallbackId;
}

export function HeroInteractive() {
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0].id);
  const [promptInput, setPromptInput] = useState<string>("");
  const [submittedPrompt, setSubmittedPrompt] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [dataMode, setDataMode] = useState<"raw" | "clean">("clean");
  const runTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (runTimerRef.current !== null) {
        window.clearTimeout(runTimerRef.current);
      }
    };
  }, []);

  // Typewriter placeholder animation when promptInput is empty
  const [phraseIdx, setPhraseIdx] = useState<number>(0);
  const [charIdx, setCharIdx] = useState<number>(0);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const scenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0];
  const currentPhrase = SCENARIOS[phraseIdx]?.prompt ?? SCENARIOS[0].prompt;
  const typedPlaceholder = currentPhrase.slice(0, charIdx);

  useEffect(() => {
    if (promptInput.length > 0) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      const staticTimer = window.setTimeout(() => {
        setCharIdx(SCENARIOS[0].prompt.length);
      }, 0);
      return () => window.clearTimeout(staticTimer);
    }

    let delay = isDeleting ? 22 : 38;
    if (!isDeleting && charIdx === currentPhrase.length) {
      delay = 2200;
    } else if (isDeleting && charIdx === 0) {
      delay = 360;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charIdx < currentPhrase.length) {
        setCharIdx((prev) => prev + 1);
      } else if (!isDeleting && charIdx === currentPhrase.length) {
        setIsDeleting(true);
      } else if (isDeleting && charIdx > 0) {
        setCharIdx((prev) => prev - 1);
      } else {
        setIsDeleting(false);
        setPhraseIdx((prev) => (prev + 1) % SCENARIOS.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charIdx, currentPhrase.length, isDeleting, promptInput.length]);

  function triggerScenarioRun(targetId: string, promptText: string | null) {
    if (runTimerRef.current !== null) {
      window.clearTimeout(runTimerRef.current);
    }
    setActiveId(targetId);
    setSubmittedPrompt(promptText);
    setPreviewOpen(true);
    setIsRunning(true);
    runTimerRef.current = window.setTimeout(() => {
      setIsRunning(false);
      runTimerRef.current = null;
    }, 240);
  }

  function handleSelectScenario(item: DemoScenario) {
    setPromptInput(item.prompt);
    triggerScenarioRun(item.id, item.prompt);
  }

  function handleRunPrompt() {
    const trimmed = promptInput.trim();
    const matchedId = trimmed
      ? matchScenarioFromPrompt(trimmed, activeId)
      : activeId;
    const matchedScenario =
      SCENARIOS.find((s) => s.id === matchedId) ?? scenario;
    triggerScenarioRun(matchedScenario.id, trimmed || matchedScenario.prompt);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleRunPrompt();
    }
  }

  const activeQueryLabel = submittedPrompt ?? scenario.prompt;

  return (
    <section
      id="hero"
      className="tt-workbench-hero relative overflow-hidden border-b border-[#CBD5E1] pt-12 pb-20 sm:pt-16 sm:pb-24"
    >
      {/* Diagonal Animated Beam Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -inset-x-[35%] -inset-y-[45%] flex rotate-45 justify-center gap-6">
          {Array.from({ length: BEAM_COUNT }).map((_, index) => {
            const delay = ACTIVE_BEAM_DELAYS[index];
            const isActive = delay !== undefined;
            return (
              <div
                key={index}
                className={cn(
                  "tt-hero-beam",
                  isActive && "tt-hero-beam-active"
                )}
                style={
                  isActive
                    ? ({ "--beam-delay": delay } as React.CSSProperties)
                    : undefined
                }
              />
            );
          })}
        </div>
      </div>

      <div className="relative z-10 mx-auto grid max-w-[1240px] items-end gap-10 px-6 lg:grid-cols-[minmax(0,0.72fr)_minmax(560px,1.28fr)] lg:px-10">
        {/* Hero Header */}
        <div className="tt-workbench-header max-w-[500px] text-left">
          <div className="mb-6 flex items-center gap-3 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#2563EB]">
            <span className="h-px w-8 bg-[#2563EB]" />
            <span>UNIVERSAL DATA HEALTH &amp; OPEN-HUB STUDIO</span>
          </div>
          <h1 className="tt-hero-title text-[clamp(38px,5vw,68px)] font-semibold leading-[0.98] tracking-[-0.055em]">
            Audit &amp; clean any dataset
            <br />
            <span>before you trust it.</span>
          </h1>
          <p className="tt-hero-copy mt-6 max-w-[440px] text-[16px] leading-[1.65] text-[#475569] sm:text-[18px]">
            Upload messy CSV, JSONL, logs, or browse Hugging Face &amp; Kaggle
            with a 2-second Health Peek. Scrub PII &amp; noise, query on DuckDB,
            and export clean data with a reproducible Python script.
          </p>
          <div className="mt-8 grid max-w-[440px] grid-cols-2 border-y border-[#CBD5E1] py-4 text-left">
            <div className="border-r border-[#CBD5E1] pr-4">
              <div className="font-mono text-[11px] text-[#64748B]">OPEN HUBS + FILES</div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A]">CSV, JSONL, HF &amp; Kaggle</div>
            </div>
            <div className="pl-4">
              <div className="font-mono text-[11px] text-[#64748B]">REPRODUCIBLE OUTPUT</div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A]">Parquet, JSONL &amp; .py</div>
            </div>
          </div>
        </div>

        {/* Interactive Prompt Card + Output Preview */}
        <div className="tt-workbench-demo relative mt-4 lg:mt-0">
        <div className="tt-glow-pulse tt-workbench-panel rounded-[10px] border-[1.5px] border-[#94A3B8] bg-white p-5 transition-colors focus-within:border-[#2563EB] sm:px-6 sm:pt-5 sm:pb-4">
          {/* Top row: TableTell identity + clickable scenario pills */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <TableTellMark size={20} />
              <span className="text-[13px] font-semibold text-[#57534E]">
                TableTell
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {SCENARIOS.map((item) => {
                const active = item.id === scenario.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectScenario(item)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
                      active
                        ? "border-[#1C1917] bg-[#1C1917] text-white"
                        : "border-[#E7E5E4] bg-[#F8F7F4] text-[#57534E] hover:border-[#D6D3D1] hover:text-[#141210]"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prompt textarea + typewriter placeholder overlay */}
          <div className="relative mt-4 min-h-[64px]">
            {promptInput.length === 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 text-left text-[15px] leading-[1.55] text-[#78716C] sm:text-[18px]"
              >
                <span>{typedPlaceholder}</span>
                <span className="tt-cursor-blink ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-[#D97706]" />
              </div>
            )}

            <textarea
              rows={2}
              value={promptInput}
              onChange={(event) => setPromptInput(event.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Ask TableTell a question about your dataset"
              className="relative z-10 w-full resize-none bg-transparent text-[15px] leading-[1.55] text-[#141210] outline-none sm:text-[18px]"
            />
          </div>

          {/* Bottom bar: Enter hint + Circular Submit Button */}
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E7E5E4]/80 pt-3">
            <div className="flex items-center gap-2 text-[12px] text-[#78716C]">
              <span>Press</span>
              <kbd className="rounded-md border border-[#E7E5E4] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#57534E]">
                ↵ Enter
              </kbd>
              <span>to run</span>
              <span className="hidden text-[#D6D3D1] sm:inline">·</span>
              <button
                type="button"
                onClick={() => setPreviewOpen((prev) => !prev)}
                className="hidden cursor-pointer items-center gap-1 font-medium text-[#57534E] transition-colors hover:text-[#141210] sm:inline-flex"
              >
                <span>{previewOpen ? "Hide trace" : "Show trace"}</span>
                {previewOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleRunPrompt}
              aria-label="Run TableTell query preview"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1C1917] text-white transition-all hover:bg-[#D97706] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
            >
              <ArrowUp className="h-4 w-4 stroke-[2.25]" />
            </button>
          </div>
        </div>

        {/* Interactive Output Preview */}
        {previewOpen && (
          <div
            className={cn(
              "mt-4 overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white shadow-[0_16px_44px_-24px_rgba(20,18,16,0.18)] transition-opacity duration-200",
              isRunning && "opacity-75"
            )}
          >
            {/* Compact query echo header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E5E4] bg-[#F8F7F4] px-5 py-2.5 text-xs">
              <span className="truncate font-medium text-[#141210]">
                {activeQueryLabel}
              </span>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px]",
                  dataMode === "raw" ? "text-red-700" : "text-[#059669]"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-1.5 w-1.5 rounded-full",
                    dataMode === "raw" ? "bg-red-500" : "bg-[#059669]"
                  )}
                />
                {isRunning
                  ? "executing..."
                  : dataMode === "raw"
                    ? "unverified raw csv"
                    : "verified answer"}
              </span>
            </div>

            {/* Raw CSV <-> Cleaned Parquet v2 toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E7E5E4] bg-white px-5 py-3">
              <span className="truncate font-mono text-[11.5px] font-semibold text-[#141210]">
                {dataMode === "raw"
                  ? (RAW_BY_ID[scenario.id] ?? RAW_BY_ID.churn).file
                  : `${scenario.dataset} (${scenario.version})`}
              </span>
              <div
                role="tablist"
                aria-label="Compare raw CSV against cleaned Parquet"
                className="inline-flex rounded-full border border-[#E7E5E4] bg-[#F8F7F4] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={dataMode === "raw"}
                  onClick={() => setDataMode("raw")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all",
                    dataMode === "raw"
                      ? "bg-[#1C1917] text-white shadow-xs"
                      : "text-[#57534E] hover:text-[#141210]"
                  )}
                >
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span>Raw CSV · {RAW_SCORE}/100</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={dataMode === "clean"}
                  onClick={() => setDataMode("clean")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all",
                    dataMode === "clean"
                      ? "bg-[#1C1917] text-white shadow-xs"
                      : "text-[#57534E] hover:text-[#141210]"
                  )}
                >
                  <Wand2 className="h-3 w-3 text-amber-400" />
                  <span>Cleaned Parquet v2 · {scenario.qualityScore}/100</span>
                </button>
              </div>
            </div>

            {dataMode === "raw" ? (
              <RawPreview
                raw={RAW_BY_ID[scenario.id] ?? RAW_BY_ID.churn}
                onSwitchToClean={() => setDataMode("clean")}
              />
            ) : (
              <>
            {/* 3-step horizontal pipeline strip */}
            <div className="grid border-b border-[#E7E5E4] bg-white text-xs sm:grid-cols-3">
              <div className="flex items-start gap-2.5 border-b border-[#E7E5E4] px-4 py-3.5 sm:border-r sm:border-b-0">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                <div className="min-w-0">
                  <div className="font-semibold text-[#141210]">
                    1. Catalog matched
                  </div>
                  <div className="truncate font-mono text-[11px] text-[#78716C]">
                    {scenario.dataset} ({scenario.rows})
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-b border-[#E7E5E4] px-4 py-3.5 sm:border-r sm:border-b-0">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-[#141210]">
                    <span>2. Quality verified</span>
                    <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 font-mono text-[11px] text-[#059669]">
                      {scenario.qualityScore}/100
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-[#78716C]">
                    {scenario.qualityNote}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 px-4 py-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <div className="min-w-0">
                  <div className="font-semibold text-[#141210]">
                    3. DuckDB executed
                  </div>
                  <div className="font-mono text-[11px] text-[#78716C]">
                    {scenario.version} · {scenario.durationMs}ms
                  </div>
                </div>
              </div>
            </div>

            {/* 2-column split: Dark charcoal SQL on left, Metric + Amber Bars on right */}
            <div className="grid lg:grid-cols-12">
              <div className="border-b border-[#E7E5E4] bg-[#141210] p-5 text-left lg:col-span-6 lg:border-r lg:border-b-0">
                <div className="mb-3 flex items-center justify-between text-xs text-stone-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-stone-200">
                    <Terminal className="h-3.5 w-3.5 text-amber-400" />
                    Generated DuckDB SQL
                  </span>
                  <span className="font-mono text-[11px] text-emerald-400">
                    read-only validated
                  </span>
                </div>
                <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-stone-200">
                  <code>{scenario.sql}</code>
                </pre>
              </div>

              <div className="flex flex-col justify-between p-5 text-left lg:col-span-6">
                <div>
                  <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#E7E5E4] pb-3.5">
                    <div>
                      <div className="text-xs font-medium text-[#78716C]">
                        {scenario.headlineMetric.label}
                      </div>
                      <div className="mt-0.5 text-2xl font-bold tracking-tight text-[#141210]">
                        {scenario.headlineMetric.value}
                      </div>
                    </div>
                    <p className="max-w-[200px] text-right text-xs leading-relaxed text-[#57534E]">
                      {scenario.headlineMetric.detail}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {scenario.bars.map((bar) => (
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

                <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4]/80 pt-3">
                  <button
                    type="button"
                    onClick={() => setDataMode("raw")}
                    className="cursor-pointer text-xs font-medium text-[#78716C] transition-colors hover:text-[#141210]"
                  >
                    ← Compare Raw CSV
                  </button>
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] transition-colors hover:text-[#141210]"
                  >
                    <span>Try in Studio</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
              </>
            )}
          </div>
        )}
      </div>

        {/* Trust Micro-line */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center gap-1.5 px-1 text-left text-[13px] lg:col-start-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#059669]" />
        <span className="font-semibold text-[#141210]">
          With Local DuckDB + Parquet.
        </span>
        <span className="text-[#57534E]">
          Your raw dataset rows stay in your workspace.
        </span>
        </div>
      </div>
    </section>
  );
}
