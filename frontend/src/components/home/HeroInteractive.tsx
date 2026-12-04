"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Database,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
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
    label: "SaaS revenue",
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

export function HeroInteractive() {
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0];

  return (
    <div className="mx-auto mt-12 max-w-5xl">
      {/* Scenario selector bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SCENARIOS.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <span className="inline-block h-2 w-2 rounded-full bg-verified" />
          <span>DuckDB + Parquet engine</span>
        </div>
      </div>

      {/* Main interactive product frame */}
      <div className="overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_20px_50px_-24px_rgba(15,23,42,0.18)]">
        {/* Prompt bar */}
        <div className="flex flex-col gap-3 border-b border-line bg-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="truncate text-sm font-medium text-ink sm:text-[15px]">
              {scenario.prompt}
            </p>
          </div>
          <Link
            href="/studio"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Try in Studio
          </Link>
        </div>

        {/* Agent pipeline steps */}
        <div className="grid border-b border-line bg-canvas text-xs sm:grid-cols-3">
          <div className="flex items-start gap-2.5 border-b border-line px-5 py-3.5 sm:border-r sm:border-b-0">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-signal" />
            <div className="min-w-0">
              <div className="font-semibold text-ink">1. Catalog matched</div>
              <div className="truncate font-mono text-[11px] text-ink-muted">
                {scenario.dataset} ({scenario.rows})
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 border-b border-line px-5 py-3.5 sm:border-r sm:border-b-0">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-ink">
                <span>2. Quality verified</span>
                <span className="rounded bg-verified-soft px-1.5 py-0.5 font-mono text-[11px] text-verified">
                  {scenario.qualityScore}/100
                </span>
              </div>
              <div className="truncate text-[11px] text-ink-muted">
                {scenario.qualityNote}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 px-5 py-3.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
            <div className="min-w-0">
              <div className="font-semibold text-ink">3. DuckDB executed</div>
              <div className="font-mono text-[11px] text-ink-muted">
                {scenario.version} · {scenario.durationMs}ms
              </div>
            </div>
          </div>
        </div>

        {/* Split output: SQL on left, structured answer on right */}
        <div className="grid lg:grid-cols-12">
          <div className="border-b border-line bg-[#141210] p-5 text-left lg:col-span-6 lg:border-r lg:border-b-0">
            <div className="mb-3 flex items-center justify-between text-xs text-stone-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-stone-200">
                <Terminal className="h-3.5 w-3.5 text-amber-400" />
                Generated DuckDB SQL
              </span>
              <span className="font-mono text-[11px] text-emerald-400">
                read-only validated
              </span>
            </div>
            <pre className="overflow-x-auto font-mono text-[12.5px] leading-relaxed text-slate-200">
              <code>{scenario.sql}</code>
            </pre>
          </div>

          <div className="p-5 text-left lg:col-span-6">
            <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-line pb-4">
              <div>
                <div className="text-xs font-medium text-ink-muted">
                  {scenario.headlineMetric.label}
                </div>
                <div className="mt-1 text-2xl font-bold tracking-tight text-ink">
                  {scenario.headlineMetric.value}
                </div>
              </div>
              <p className="max-w-[230px] text-right text-xs leading-relaxed text-ink-secondary">
                {scenario.headlineMetric.detail}
              </p>
            </div>

            <div className="space-y-3">
              {scenario.bars.map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{bar.label}</span>
                    <span className="font-mono font-medium text-ink-secondary">
                      {bar.value}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-signal transition-all duration-300"
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
