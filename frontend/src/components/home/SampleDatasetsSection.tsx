import Link from "next/link";
import { ArrowRight, Database, ShieldCheck } from "lucide-react";

const SAMPLE_DATASETS = [
  {
    name: "ecommerce_customer_churn",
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
    rows: "9,994 rows",
    cols: "16 cols",
    version: "v2 cleaned",
    score: 95,
    summary:
      "Order-level regional sales, sub-category discounts, shipping, and margin.",
    samplePrompt: "Where are heavy discounts eroding profit margin most?",
  },
] as const;

export function SampleDatasetsSection() {
  return (
    <section className="w-full bg-white py-24 px-6 sm:px-8">
      <div className="mx-auto max-w-[1100px]">
        {/* Clean Editorial Split Header */}
        <div className="mb-12">
          <div className="flex items-center gap-2.5 font-mono text-xs text-[#78716C]">
            <span className="text-[#D97706]">05</span>
            <span className="h-px w-6 bg-[#D6D3D1]" />
            <span>Sample Datasets</span>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-12 md:items-end">
            <h2 className="text-[clamp(30px,4vw,44px)] font-normal leading-[1.1] tracking-[-0.025em] text-[#141210] md:col-span-7">
              Explore verified{" "}
              <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                Parquet tables
              </span>{" "}
              right away.
            </h2>

            <div className="space-y-3 md:col-span-5">
              <p className="text-[15px] leading-[1.65] text-[#57534E]">
                Jump straight into pre-cataloged tables to inspect column
                distributions, cleaning lineages, or live DuckDB queries—or drop
                in your own CSV and Excel files.
              </p>
              <Link
                href="/datasets"
                className="inline-flex items-center gap-1.5 border-b border-[#E7E5E4] pb-0.5 text-[14px] font-semibold text-[#141210] transition-colors hover:border-[#D97706] hover:text-[#B45309]"
              >
                <span>Browse full Data Catalog</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* 3-Card Interactive Sample Dataset Strip */}
        <div className="grid gap-5 md:grid-cols-3">
          {SAMPLE_DATASETS.map((dataset) => (
            <div
              key={dataset.name}
              className="group flex flex-col justify-between rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4]/70 p-6 transition-all duration-200 hover:border-[#D97706]/60 hover:bg-white hover:shadow-[0_12px_32px_-12px_rgba(217,119,6,0.16)]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
                    <Database className="h-4 w-4" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#059669] tabular-nums">
                    <ShieldCheck className="h-3 w-3" />
                    {dataset.score}/100
                  </span>
                </div>

                <h3 className="mt-4 truncate font-mono text-[14px] font-semibold text-[#141210]">
                  {dataset.name}
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#78716C] tabular-nums">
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

              <div className="mt-5 flex items-center gap-2 border-t border-[#E7E5E4] pt-4">
                <Link
                  href="/audit"
                  className="inline-flex flex-1 items-center justify-center rounded-full border border-[#D6D3D1] bg-white px-3 py-2 text-xs font-semibold text-[#141210] transition-colors hover:border-[#141210]"
                >
                  Audit Quality
                </Link>
                <Link
                  href="/studio"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#1C1917] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D97706]"
                >
                  <span>Ask Table</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
