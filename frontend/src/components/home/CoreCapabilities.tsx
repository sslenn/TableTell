"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Database,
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
    title: "Versioned Parquet lakehouse, zero setup",
    description:
      "Drop CSV, Excel, or Parquet files once. TableTell infers schemas, tracks immutable versions, and stores compressed columnar tables ready for DuckDB.",
    href: "/datasets",
    cta: "Open Data Catalog",
  },
  {
    id: "quality",
    label: "Data Quality",
    icon: ShieldCheck,
    title: "Profile every column and clean in one click",
    description:
      "Surface nulls, duplicate keys, outliers, and correlations automatically. Apply a deterministic cleaning plan to publish a verified dataset version.",
    href: "/audit",
    cta: "Open Data Quality",
  },
  {
    id: "analyze",
    label: "Ask & Analyze",
    icon: MessageSquareCode,
    title: "Plain-language questions grounded in real SQL",
    description:
      "Query verified Parquet tables locally in DuckDB. Inspect every generated SQL query, execution time, and returned row without black-box guesses.",
    href: "/studio",
    cta: "Open Ask & Analyze",
  },
] as const;

type TabId = (typeof STAGE_TABS)[number]["id"];

export function CoreCapabilities() {
  const [activeTab, setActiveTab] = useState<TabId>("quality");
  const current = STAGE_TABS.find((t) => t.id === activeTab) ?? STAGE_TABS[0];

  return (
    <section id="platform" className="py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="text-3xl font-light tracking-tight text-ink sm:text-4xl">
              Everything you need to{" "}
              <span className="font-semibold text-ink">trust every table.</span>
            </h2>
          </div>

          {/* Segmented Tab Switcher */}
          <div
            role="tablist"
            aria-label="Platform capabilities"
            className="inline-flex rounded-xl border border-line bg-subtle p-1"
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
                    "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    active
                      ? "bg-canvas text-ink border border-line"
                      : "text-ink-secondary hover:text-ink border border-transparent"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5",
                      active ? "text-signal" : "text-ink-muted"
                    )}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Product Stage */}
        <div className="mt-8 grid overflow-hidden rounded-2xl border border-line bg-canvas lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-line p-8 lg:col-span-5 lg:border-r lg:border-b-0">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-ink">
                {current.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                {current.description}
              </p>
            </div>
            <div className="mt-8">
              <Link
                href={current.href}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <span>{current.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="bg-subtle/60 p-8 lg:col-span-7">
            {activeTab === "catalog" && (
              <div className="overflow-hidden rounded-xl border border-line bg-canvas">
                <div className="grid grid-cols-4 border-b border-line bg-subtle px-4 py-2.5 font-mono text-[11px] text-ink-muted">
                  <span className="col-span-2">DATASET</span>
                  <span>VERSION</span>
                  <span className="text-right">HEALTH</span>
                </div>
                {[
                  ["ecommerce_customer_churn", "v2 · 50,420 rows", "97/100"],
                  ["saas_subscription_financials", "v1 · 18,900 rows", "99/100"],
                  ["retail_superstore_sales", "v2 · 9,994 rows", "95/100"],
                ].map(([name, meta, score]) => (
                  <div
                    key={name}
                    className="grid grid-cols-4 items-center border-b border-line px-4 py-3.5 text-xs last:border-b-0"
                  >
                    <span className="col-span-2 truncate pr-2 font-mono font-medium text-ink">
                      {name}
                    </span>
                    <span className="font-mono text-ink-muted tabular-nums">
                      {meta}
                    </span>
                    <span className="text-right font-mono font-semibold text-verified tabular-nums">
                      {score}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "quality" && (
              <div className="space-y-4 rounded-xl border border-line bg-canvas p-5">
                <div className="flex items-center justify-between border-b border-line pb-4">
                  <div>
                    <div className="text-xs text-ink-muted">
                      Overall Health Score
                    </div>
                    <div className="mt-0.5 font-mono text-2xl font-bold text-ink tabular-nums">
                      97{" "}
                      <span className="text-sm font-normal text-ink-muted">
                        / 100
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-verified-soft px-3 py-1 text-xs font-semibold text-verified">
                    Cleaning Plan Ready
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-line bg-subtle/50 p-3">
                    <div className="text-ink-muted">Missing cells</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-ink tabular-nums">
                      0.0%
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-subtle/50 p-3">
                    <div className="text-ink-muted">Duplicate IDs</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-ink tabular-nums">
                      0
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-subtle/50 p-3">
                    <div className="text-ink-muted">Outliers flagged</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-amber-700 tabular-nums">
                      14 rows
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "analyze" && (
              <div className="overflow-hidden rounded-xl border border-stone-800 bg-[#141210] p-5 text-stone-200">
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-stone-200">
                    <Terminal className="h-3.5 w-3.5 text-amber-400" />
                    DuckDB Read-Only Query
                  </span>
                  <span className="font-mono text-emerald-400 tabular-nums">
                    11ms
                  </span>
                </div>
                <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-slate-300">
                  <code>{`SELECT plan_tier,
       ROUND(SUM(expansion_mrr - churn_mrr), 0) AS net_mrr
FROM saas_subscription_financials
GROUP BY 1
ORDER BY net_mrr DESC;`}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
