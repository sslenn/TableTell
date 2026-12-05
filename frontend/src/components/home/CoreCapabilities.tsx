"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Database,
  Lock,
  MessageSquareCode,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STAGE_TABS = [
  {
    id: "catalog",
    label: "Data Catalog",
    icon: Database,
    title: "Versioned Parquet lakehouse",
    href: "/datasets",
    cta: "Open Data Catalog",
  },
  {
    id: "quality",
    label: "Data Quality",
    icon: ShieldCheck,
    title: "Automated profiling & cleaning",
    href: "/audit",
    cta: "Open Data Quality",
  },
  {
    id: "analyze",
    label: "Ask & Analyze",
    icon: MessageSquareCode,
    title: "Read-only DuckDB SQL studio",
    href: "/studio",
    cta: "Open Ask & Analyze",
  },
] as const;

type TabId = (typeof STAGE_TABS)[number]["id"];

const PILLARS = [
  {
    title: "Local-first privacy",
    description:
      "Raw dataset rows stay inside your workspace. Only compact schema digests inform SQL drafting, and DuckDB executes locally.",
    icon: Lock,
  },
  {
    title: "Zero-ETL Parquet catalog",
    description:
      "Ingest CSV, Excel, or Parquet files into immutable, typed columnar versions with instant rollback and zero external infrastructure.",
    icon: Database,
  },
  {
    title: "Transparent read-only SQL",
    description:
      "Every natural-language answer exposes the exact generated DuckDB SQL, execution latency, and verified table version.",
    icon: Terminal,
  },
];

export function CoreCapabilities() {
  const [activeTab, setActiveTab] = useState<TabId>("quality");
  const current = STAGE_TABS.find((t) => t.id === activeTab) ?? STAGE_TABS[0];

  return (
    <section
      id="how-it-works"
      className="w-full bg-white py-24 px-6 sm:px-8"
    >
      <div className="mx-auto flex max-w-[1100px] flex-col gap-20">
        {/* Top Split Showcase */}
        <div className="flex flex-col items-start gap-12 lg:flex-row lg:gap-16">
          {/* Left Narrative & Controls */}
          <div className="w-full shrink-0 lg:w-[380px]">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
              YOU UPLOAD. TABLETELL PROFILES, CLEANS, ANSWERS.
            </p>

            <h2 className="mt-3 text-[clamp(32px,4vw,46px)] font-normal tracking-[-0.025em] leading-[1.1] text-[#141210]">
              How it Works.
            </h2>

            <p className="mt-4 text-[16px] leading-[1.65] text-[#57534E]">
              Every table moves through one deterministic pipeline—from typed
              Parquet ingestion and automated quality repair to read-only DuckDB
              analytics.
            </p>

            <div className="mt-6">
              <Link
                href="/datasets"
                className="inline-flex items-center gap-2 rounded-full bg-[#141210] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#292524]"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Segmented Stage Switcher */}
            <div
              role="tablist"
              aria-label="TableTell workflow stages"
              className="mt-8 flex flex-wrap gap-2"
            >
              {STAGE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                      active
                        ? "border-[#D97706]/40 bg-[#FEF3C7] text-[#B45309]"
                        : "border-[#E7E5E4] bg-[#F8F7F4] text-[#57534E] hover:border-[#D6D3D1] hover:text-[#141210]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5",
                        active ? "text-[#D97706]" : "text-[#78716C]"
                      )}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Interactive Product Stage */}
          <div className="w-full flex-1">
            <div className="overflow-hidden rounded-[16px] border border-[#E7E5E4] bg-white shadow-[0_8px_40px_rgba(217,119,6,0.08),0_2px_8px_rgba(0,0,0,0.05)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E5E4] bg-[#F8F7F4] px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#141210]">
                  <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                  <span>{current.title}</span>
                </div>
                <Link
                  href={current.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] transition-colors hover:text-[#D97706]"
                >
                  <span>{current.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="p-6">
                {activeTab === "catalog" && (
                  <div className="overflow-hidden rounded-xl border border-[#E7E5E4] bg-white">
                    <div className="grid grid-cols-12 border-b border-[#E7E5E4] bg-[#F8F7F4] px-4 py-2.5 font-mono text-[11px] font-semibold text-[#78716C]">
                      <span className="col-span-6">DATASET (PARQUET)</span>
                      <span className="col-span-4">VERSION</span>
                      <span className="col-span-2 text-right">HEALTH</span>
                    </div>
                    {[
                      [
                        "ecommerce_customer_churn",
                        "v2 · 50,420 rows",
                        "97/100",
                      ],
                      [
                        "saas_subscription_financials",
                        "v1 · 18,900 rows",
                        "99/100",
                      ],
                      ["retail_superstore_sales", "v2 · 9,994 rows", "95/100"],
                      ["marketing_touchpoints", "v3 · 84,110 rows", "98/100"],
                    ].map(([name, meta, score]) => (
                      <div
                        key={name}
                        className="grid grid-cols-12 items-center border-b border-[#E7E5E4] px-4 py-3.5 text-xs last:border-b-0"
                      >
                        <span className="col-span-6 truncate pr-2 font-mono font-medium text-[#141210]">
                          {name}
                        </span>
                        <span className="col-span-4 font-mono text-[#78716C] tabular-nums">
                          {meta}
                        </span>
                        <span className="col-span-2 text-right font-mono font-semibold text-[#059669] tabular-nums">
                          {score}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "quality" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] pb-4">
                      <div>
                        <div className="text-xs font-medium text-[#78716C]">
                          Overall Health Score · ecommerce_customer_churn
                        </div>
                        <div className="mt-1 font-mono text-3xl font-bold text-[#141210] tabular-nums">
                          97{" "}
                          <span className="text-sm font-normal text-[#78716C]">
                            / 100
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
                        Cleaning Plan Ready
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                      <div className="rounded-xl border border-[#E7E5E4] bg-[#F8F7F4] p-3.5">
                        <div className="text-[#78716C]">Missing cells</div>
                        <div className="mt-1 font-mono text-base font-bold text-[#141210] tabular-nums">
                          0.0%
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#E7E5E4] bg-[#F8F7F4] p-3.5">
                        <div className="text-[#78716C]">Duplicate IDs</div>
                        <div className="mt-1 font-mono text-base font-bold text-[#059669] tabular-nums">
                          0
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#E7E5E4] bg-[#F8F7F4] p-3.5">
                        <div className="text-[#78716C]">Outliers flagged</div>
                        <div className="mt-1 font-mono text-base font-bold text-[#B45309] tabular-nums">
                          14 rows
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#E7E5E4] bg-[#FFFBEB] px-4 py-3 text-xs">
                      <span className="font-medium text-[#141210]">
                        Deterministic recipe: cast ISO dates, trim keys, impute
                        median spend
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-[#B45309]">
                        v1 → v2
                      </span>
                    </div>
                  </div>
                )}

                {activeTab === "analyze" && (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border border-stone-800 bg-[#141210] p-5 text-stone-200">
                      <div className="flex items-center justify-between text-xs text-stone-400">
                        <span className="inline-flex items-center gap-1.5 font-medium text-stone-200">
                          <Terminal className="h-3.5 w-3.5 text-[#F59E0B]" />
                          DuckDB Read-Only Query
                        </span>
                        <span className="font-mono text-[#34D399] tabular-nums">
                          11ms
                        </span>
                      </div>
                      <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-stone-300">
                        <code>{`SELECT plan_tier,
       ROUND(SUM(expansion_mrr - churn_mrr), 0) AS net_mrr
FROM saas_subscription_financials_v2
GROUP BY 1
ORDER BY net_mrr DESC;`}</code>
                      </pre>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-xs">
                      {[
                        ["Enterprise", "+$148,200"],
                        ["Growth", "+$64,950"],
                        ["Starter", "+$18,410"],
                      ].map(([tier, mrr]) => (
                        <div
                          key={tier}
                          className="rounded-xl border border-[#E7E5E4] bg-[#F8F7F4] px-3.5 py-2.5"
                        >
                          <div className="text-[#78716C]">{tier}</div>
                          <div className="mt-0.5 font-mono font-bold text-[#141210] tabular-nums">
                            {mrr}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Feature Row */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="border-t border-[#E7E5E4] pt-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-[15px] font-bold text-[#141210]">
                  {pillar.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.6] text-[#57534E]">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
