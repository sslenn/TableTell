"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";

const WORKBENCH_STAGES = [
  {
    id: "catalog",
    step: "1",
    label: "Data Catalog",
    icon: Database,
    artifact: "data_lake/processed/*.parquet",
    command: "PARQUET_SCAN · ZSTD columnar catalog · 4 tables indexed",
    latency: "4ms",
    href: "/datasets",
    cta: "Open Data Catalog",
    summary: "Typed Parquet snapshots with zero-copy DuckDB registration.",
  },
  {
    id: "quality",
    step: "2",
    label: "Data Quality",
    icon: ShieldCheck,
    artifact: "ecommerce_customer_churn · v1 → v2",
    command: "5-D AUDIT · cast ISO dates, trim keys, impute median spend",
    latency: "18ms",
    href: "/audit",
    cta: "Open Data Quality",
    summary:
      "Deterministic cleaning recipes write new versions, never overwriting raw files.",
  },
  {
    id: "analyze",
    step: "3",
    label: "Ask & Analyze",
    icon: Terminal,
    artifact: "saas_subscription_financials_v2.parquet",
    command: "READ_ONLY SELECT · verified against v2 schema digest",
    latency: "11ms",
    href: "/studio",
    cta: "Open SQL Studio",
    summary:
      "Every chart and KPI exposes the exact DuckDB SQL that computed it.",
  },
] as const;

type StageId = (typeof WORKBENCH_STAGES)[number]["id"];

const CATALOG_ROWS = [
  {
    name: "ecommerce_customer_churn",
    version: "v2",
    rows: "50,420",
    compression: "ZSTD · 2.4 MB",
    health: "97/100",
  },
  {
    name: "saas_subscription_financials",
    version: "v1",
    rows: "18,900",
    compression: "ZSTD · 1.1 MB",
    health: "99/100",
  },
  {
    name: "retail_superstore_sales",
    version: "v2",
    rows: "9,994",
    compression: "ZSTD · 0.8 MB",
    health: "95/100",
  },
  {
    name: "marketing_touchpoints",
    version: "v3",
    rows: "84,110",
    compression: "ZSTD · 4.2 MB",
    health: "98/100",
  },
] as const;

export function CoreCapabilities() {
  const [activeStage, setActiveStage] = useState<StageId>("quality");
  const currentStage =
    WORKBENCH_STAGES.find((s) => s.id === activeStage) ?? WORKBENCH_STAGES[1];

  return (
    <section
      id="how-it-works"
      className="w-full scroll-mt-20 border-t border-line-strong bg-canvas px-6 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-[1160px]">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Narrative & Vertical Stage Index (4 cols) */}
          <div className="lg:col-span-4">
            <h2 className="text-[clamp(30px,3.8vw,44px)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
              How it works.
            </h2>

            <p className="mt-4 text-[16px] leading-[1.65] text-ink-secondary">
              Every dataset moves through one deterministic pipeline—from typed
              Parquet ingestion and non-destructive cleaning to read-only DuckDB
              execution.
            </p>

            {/* Interactive Vertical Stage Index */}
            <div className="mt-8 divide-y divide-line-strong border-y border-line-strong">
              {WORKBENCH_STAGES.map((stage) => {
                const active = stage.id === activeStage;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStage(stage.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-start gap-3.5 py-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal",
                      active
                        ? "text-ink"
                        : "text-ink-secondary hover:text-ink"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums",
                        active
                          ? "bg-signal text-elevated"
                          : "bg-subtle text-ink-secondary"
                      )}
                    >
                      {stage.step}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{stage.label}</span>
                        {active && (
                          <span className="font-mono text-[11px] font-semibold text-[#92400E] tabular-nums">
                            {stage.latency}
                          </span>
                        )}
                      </div>
                      {active && (
                        <p className="mt-1 text-[13px] leading-[1.55] text-ink-secondary">
                          {stage.summary}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-7">
              <Link
                href="/datasets"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-5 py-3 text-sm font-semibold text-[#F5F5F4] transition-colors hover:bg-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Connected Workbench Frame (8 cols) */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-line-strong bg-elevated">
              {/* Docked 3-Stage Pipeline Header Tabs */}
              <div
                role="tablist"
                aria-label="TableTell pipeline stages"
                className="grid grid-cols-3 border-b border-line-strong bg-subtle/65"
              >
                {WORKBENCH_STAGES.map((stage) => {
                  const Icon = stage.icon;
                  const active = stage.id === activeStage;
                  return (
                    <button
                      key={stage.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setActiveStage(stage.id)}
                      className={cn(
                        "relative flex cursor-pointer items-center justify-center gap-2 border-r border-line-strong px-3 py-3.5 text-xs font-semibold transition-colors last:border-r-0 sm:justify-start sm:px-5 sm:text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal",
                        active
                          ? "bg-elevated text-ink"
                          : "text-ink-secondary hover:bg-canvas hover:text-ink"
                      )}
                    >
                      <span
                        className={cn(
                          "hidden font-mono text-[11px] tabular-nums sm:inline",
                          active ? "text-signal" : "text-ink-secondary"
                        )}
                      >
                        0{stage.step}
                      </span>
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-signal" : "text-ink-secondary"
                        )}
                      />
                      <span className="truncate">{stage.label}</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-[2.5px] bg-signal"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Workbench Body */}
              <div className="min-h-[300px]">
                {activeStage === "catalog" && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
                      <div>
                        <div className="text-sm font-bold text-ink">
                          Registered Parquet Lakehouse
                        </div>
                        <div className="text-xs text-ink-secondary">
                          Immutable columnar snapshots ready for zero-copy
                          DuckDB scans
                        </div>
                      </div>
                      <span className="rounded-full bg-verified-soft px-3 py-1 font-mono text-xs font-semibold text-verified tabular-nums">
                        4 active tables
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-line bg-canvas font-mono text-[11px] text-ink-secondary">
                          <tr>
                            <th className="px-6 py-3 font-medium">Dataset</th>
                            <th className="px-4 py-3 font-medium">Snapshot</th>
                            <th className="px-4 py-3 font-medium text-right">
                              Rows
                            </th>
                            <th className="px-4 py-3 font-medium">Storage</th>
                            <th className="px-6 py-3 font-medium text-right">
                              Health
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line font-mono">
                          {CATALOG_ROWS.map((row) => (
                            <tr
                              key={row.name}
                              className="transition-colors hover:bg-canvas/70"
                            >
                              <td className="px-6 py-3.5 font-semibold text-ink">
                                {row.name}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="rounded bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                                  {row.version}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right text-ink tabular-nums">
                                {row.rows}
                              </td>
                              <td className="px-4 py-3.5 text-ink-secondary tabular-nums">
                                {row.compression}
                              </td>
                              <td className="px-6 py-3.5 text-right font-semibold text-verified tabular-nums">
                                {row.health}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeStage === "quality" && (
                  <div className="divide-y divide-line">
                    {/* Top Score Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
                      <div>
                        <div className="text-xs font-medium text-ink-secondary">
                          5-Dimension Audit ·{" "}
                          <span className="font-mono text-ink">
                            ecommerce_customer_churn
                          </span>
                        </div>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="font-mono text-4xl font-bold tracking-tight text-ink tabular-nums">
                            97
                          </span>
                          <span className="font-mono text-sm text-ink-secondary tabular-nums">
                            / 100
                          </span>
                          <span className="ml-2 font-mono text-xs font-semibold text-verified tabular-nums">
                            +29 pts from raw CSV
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 rounded-full bg-verified-soft px-3.5 py-1.5 text-xs font-semibold text-verified">
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        <span>Cleaning Plan Verified</span>
                      </span>
                    </div>

                    {/* Hairline 4-Metric Strip */}
                    <div className="grid grid-cols-2 divide-x divide-y divide-line bg-canvas/60 sm:grid-cols-4 sm:divide-y-0">
                      <div className="px-6 py-4">
                        <div className="text-xs text-ink-secondary">
                          Completeness
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-verified tabular-nums">
                          100.0%
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          0 missing cells
                        </div>
                      </div>
                      <div className="px-6 py-4">
                        <div className="text-xs text-ink-secondary">
                          Primary keys
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-verified tabular-nums">
                          0 dupes
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          48 removed in v2
                        </div>
                      </div>
                      <div className="px-6 py-4">
                        <div className="text-xs text-ink-secondary">
                          Type validity
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-ink tabular-nums">
                          ISO-8601
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          18 typed columns
                        </div>
                      </div>
                      <div className="px-6 py-4">
                        <div className="text-xs text-ink-secondary">
                          Anomalies
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-[#92400E] tabular-nums">
                          14 rows
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#92400E]">
                          Flagged for review
                        </div>
                      </div>
                    </div>

                    {/* Deterministic Recipe Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-accent-soft/45 px-6 py-4 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-signal" />
                        <span className="font-medium text-ink">
                          Deterministic recipe: standardize ISO dates, trim join
                          keys, impute group-median spend
                        </span>
                      </div>
                      <span className="rounded-full bg-accent-soft px-2.5 py-1 font-mono font-semibold text-[#92400E] tabular-nums">
                        v1 → v2 Parquet
                      </span>
                    </div>
                  </div>
                )}

                {activeStage === "analyze" && (
                  <div className="divide-y divide-line">
                    <div className="bg-[#1C1917] px-6 py-5 text-[#F5F5F4]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-mono font-medium text-[#D6D3D1]">
                          <Terminal className="h-3.5 w-3.5 text-[#FBBF24]" />
                          DuckDB Vectorized Query · Read-Only Sandbox
                        </span>
                        <span className="rounded-full bg-[#0F766E]/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5EEAD4] tabular-nums">
                          11ms · Verified
                        </span>
                      </div>
                      <pre className="mt-3.5 overflow-x-auto font-mono text-[12.5px] leading-relaxed text-[#F5F5F4]">
                        <code>{`SELECT plan_tier,
       ROUND(SUM(expansion_mrr - churn_mrr), 0) AS net_mrr_usd
FROM saas_subscription_financials_v2
GROUP BY plan_tier
ORDER BY net_mrr_usd DESC;`}</code>
                      </pre>
                    </div>

                    <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                      {[
                        {
                          tier: "Enterprise",
                          val: "+$148,200",
                          share: "64.0% of net growth",
                        },
                        {
                          tier: "Growth",
                          val: "+$64,950",
                          share: "28.1% of net growth",
                        },
                        {
                          tier: "Starter",
                          val: "+$18,410",
                          share: "7.9% of net growth",
                        },
                      ].map((row) => (
                        <div key={row.tier} className="px-6 py-4">
                          <div className="text-xs font-medium text-ink-secondary">
                            {row.tier}
                          </div>
                          <div className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                            {row.val}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-verified tabular-nums">
                            {row.share}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Dark Charcoal Lineage Anchor Footer Bar */}
              <div className="flex flex-col justify-between gap-2 border-t border-[#292524] bg-[#1C1917] px-6 py-3.5 text-xs text-[#D6D3D1] sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3 font-mono text-[11.5px]">
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[#F5F5F4]">
                    <span className="h-2 w-2 rounded-full bg-[#5EEAD4]" />
                    {currentStage.artifact}
                  </span>
                  <span className="hidden text-[#655F59] md:inline">│</span>
                  <span className="hidden truncate text-[#A8A29E] md:inline">
                    {currentStage.command}
                  </span>
                </div>

                <Link
                  href={currentStage.href}
                  className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#FBBF24] transition-colors hover:text-[#F5F5F4]"
                >
                  <span>{currentStage.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Hairline 3-Metric Proof Strip */}
        <div className="mt-16 grid grid-cols-1 divide-y divide-line-strong border-y border-line-strong md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="py-6 md:pr-8">
            <div className="font-mono text-2xl font-bold text-ink tabular-nums">
              0 raw rows
            </div>
            <div className="mt-1 text-sm font-bold text-ink">
              Local-first schema privacy
            </div>
            <p className="mt-1 text-[13.5px] leading-[1.6] text-ink-secondary">
              Only compact column names and types inform SQL drafting; every
              aggregation runs locally in DuckDB.
            </p>
          </div>

          <div className="py-6 md:px-8">
            <div className="font-mono text-2xl font-bold text-ink tabular-nums">
              v1 → v2 → v3
            </div>
            <div className="mt-1 text-sm font-bold text-ink">
              Immutable ZSTD Parquet lineage
            </div>
            <p className="mt-1 text-[13.5px] leading-[1.6] text-ink-secondary">
              Cleaning recipes never overwrite uploaded source files—roll back
              or compare snapshot distributions anytime.
            </p>
          </div>

          <div className="py-6 md:pl-8">
            <div className="font-mono text-2xl font-bold text-verified tabular-nums">
              &lt; 15ms scan
            </div>
            <div className="mt-1 text-sm font-bold text-ink">
              Auditable read-only SQL
            </div>
            <p className="mt-1 text-[13.5px] leading-[1.6] text-ink-secondary">
              Zero LLM math guesswork. Inspect the exact vectorized DuckDB
              SELECT query behind every chart.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
