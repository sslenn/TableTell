import Link from "next/link";
import { ArrowRight } from "lucide-react";

const STACK_BADGES = [
  "DuckDB",
  "Apache Parquet",
  "Read-Only SQL",
  "BYOK Gemini",
];

export function DevWorkflowSection() {
  return (
    <section className="w-full bg-white px-6 py-6 sm:px-8">
      <div className="mx-auto max-w-[1100px] rounded-[24px] border border-[#E7E5E4] bg-[#F8F7F4] p-8 md:rounded-[32px] md:px-12 md:py-16">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
          {/* Left Copy Column */}
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
              BUILT FOR ANALYSTS &amp; ENGINEERS
            </p>

            <h2 className="mt-3 text-[clamp(32px,5vw,48px)] font-normal tracking-[-0.025em] leading-[1.08] text-[#141210]">
              DuckDB Speed.
              <br />
              <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                Parquet Precision.
              </span>
            </h2>

            <p className="mt-5 text-[16px] leading-[1.65] text-[#57534E]">
              Every upload becomes a strongly typed, compressed Parquet version
              queryable in milliseconds. Audit exact SQL statements, verify
              row-level cleaning deltas, and plug in your own Gemini key with
              zero vendor lock-in.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {STACK_BADGES.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-[#E7E5E4] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#141210]"
                >
                  {badge}
                </span>
              ))}
            </div>

            <div className="mt-7">
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#B45309] transition-colors hover:text-[#D97706]"
              >
                <span>Open Ask &amp; Analyze</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Dark Charcoal Terminal Card */}
          <div className="overflow-x-auto rounded-[16px] bg-[#141210] p-6 font-mono text-[13px] leading-[1.95] text-stone-400 shadow-[0_4px_12px_rgba(0,0,0,0.08),0_20px_60px_rgba(217,119,6,0.14)] sm:p-7">
            <div className="mb-4 flex items-center justify-between border-b border-stone-800 pb-3 text-[11px] text-stone-500">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-stone-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-stone-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]/80" />
              </div>
              <span>tabletell · duckdb local</span>
            </div>

            <div className="space-y-1">
              <div>
                <span className="text-[#F59E0B]">$</span>{" "}
                <span className="text-stone-200">
                  tabletell ingest saas_financials.csv
                </span>
              </div>
              <div>
                <span className="text-[#34D399]">✓</span> cataloged{" "}
                <span className="text-stone-200">v1.parquet</span>{" "}
                <span className="text-stone-500">(18,900 rows · 14 cols)</span>
              </div>

              <div className="pt-2">
                <span className="text-[#F59E0B]">$</span>{" "}
                <span className="text-stone-200">
                  tabletell audit --clean --publish v2
                </span>
              </div>
              <div>
                <span className="text-[#34D399]">✓</span> health score{" "}
                <span className="text-[#34D399]">99/100</span>{" "}
                <span className="text-stone-500">
                  (0 nulls · 42 dupes fixed)
                </span>
              </div>

              <div className="pt-2">
                <span className="text-[#F59E0B]">SQL&gt;</span>{" "}
                <span className="text-[#F59E0B]">SELECT</span>{" "}
                <span className="text-stone-200">
                  plan_tier, SUM(net_mrr)
                </span>
              </div>
              <div className="pl-11">
                <span className="text-[#F59E0B]">FROM</span>{" "}
                <span className="text-stone-200">saas_financials_v2</span>{" "}
                <span className="text-[#F59E0B]">GROUP BY</span>{" "}
                <span className="text-stone-200">1;</span>
              </div>
              <div className="pt-1">
                <span className="text-[#34D399]">✓</span>{" "}
                <span className="text-stone-200">3 rows returned</span>{" "}
                <span className="text-[#34D399]">in 11ms</span>{" "}
                <span className="text-stone-500">· read-only verified</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
