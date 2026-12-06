import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";

export function SetupStepsSection() {
  return (
    <section className="w-full bg-white pt-16 pb-20 px-6 sm:px-8">
      <div className="mx-auto max-w-[1100px]">
        {/* Clean Editorial Split Header */}
        <div className="mb-14">
          <div className="flex items-center gap-2.5 font-mono text-xs text-[#78716C]">
            <span className="text-[#D97706]">01</span>
            <span className="h-px w-6 bg-[#D6D3D1]" />
            <span>Quickstart</span>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-8 md:flex-row md:items-end md:gap-16">
            <h2 className="text-[clamp(32px,4vw,46px)] font-normal tracking-[-0.025em] leading-[1.1] text-[#141210]">
              Up and running
              <br />
              in minutes.
            </h2>

            <div className="max-w-[520px] space-y-4">
              <p className="text-[15px] leading-[1.65] text-[#57534E] sm:text-[16px]">
                Skip brittle Pandas boilerplate. Upload CSV, Excel, JSONL, XML,
                or logs—or peek &amp; stream datasets straight from Hugging Face
                and Kaggle—then audit health, scrub PII, and query on DuckDB.
              </p>
              <Link
                href="/datasets"
                className="inline-flex items-center gap-1.5 border-b border-[#E7E5E4] pb-1 text-[14px] font-semibold text-[#141210] transition-colors hover:border-[#D97706] hover:text-[#B45309]"
              >
                <span>Explore Data Catalog &amp; Open Hubs</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* 3 Equal Horizontal Steps */}
        <div className="grid grid-cols-1 divide-y divide-[#E7E5E4] md:grid-cols-3 md:divide-x md:divide-y-0">
          {/* Step 01 */}
          <div className="flex flex-col pb-10 md:pr-8 md:pb-0">
            <span className="font-mono text-xs font-medium text-[#78716C]">
              <span className="text-[#D97706]">01</span> · Ingest
            </span>

            <div
              aria-hidden="true"
              className="my-6 flex min-h-[210px] flex-col justify-center rounded-[16px] border border-[#E7E5E4] bg-[#F8F7F4] p-5"
            >
              <div className="flex flex-wrap items-center justify-center gap-2">
                {[
                  { name: "survey.jsonl", icon: FileSpreadsheet },
                  { name: "hf://imdb", icon: Database },
                  { name: "logs.xml", icon: FileSpreadsheet },
                ].map(({ name, icon: Icon }) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#57534E]"
                  >
                    <Icon className="h-3 w-3 text-[#D97706]" />
                    {name}
                  </span>
                ))}
              </div>

              <div className="my-3 flex justify-center">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
                  <ArrowRight className="h-3.5 w-3.5 rotate-90" />
                </div>
              </div>

              <div className="rounded-xl border border-[#D6D3D1] bg-white px-3.5 py-3 shadow-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold text-[#141210]">
                    catalog/v1.parquet
                  </span>
                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
                    Typed
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#78716C] tabular-nums">
                  <span>50,420 rows · 18 cols</span>
                  <span>2.4 MB ZSTD</span>
                </div>
              </div>
            </div>

            <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#141210]">
              Upload or browse Open Hubs
            </h3>
            <p className="mt-2 text-[15px] leading-[1.6] text-[#57534E]">
              Drop CSV, Excel, Parquet, JSON/JSONL, XML, or logs—or stream
              datasets from Hugging Face, Kaggle (BYOK), and GitHub URLs into
              versioned Parquet.
            </p>
          </div>

          {/* Step 02 */}
          <div className="flex flex-col py-10 md:px-8 md:py-0">
            <span className="font-mono text-xs font-medium text-[#78716C]">
              <span className="text-[#D97706]">02</span> · Verify
            </span>

            <div
              aria-hidden="true"
              className="my-6 flex min-h-[210px] flex-col justify-center rounded-[16px] border border-[#E7E5E4] bg-[#F8F7F4] p-5"
            >
              <div className="rounded-xl border border-[#E7E5E4] bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141210]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                    <span>Quality Health</span>
                  </div>
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#059669] tabular-nums">
                    97 / 100
                  </span>
                </div>

                <div className="mt-2.5 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#57534E]">Null cells imputed</span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#059669] tabular-nums">
                      <CheckCircle2 className="h-3 w-3" />
                      0.0%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#57534E]">Duplicate IDs removed</span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#059669] tabular-nums">
                      <CheckCircle2 className="h-3 w-3" />
                      312 fixed
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#57534E]">Outliers flagged</span>
                    <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                      14 rows
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#141210]">
              Audit health &amp; scrub PII
            </h3>
            <p className="mt-2 text-[15px] leading-[1.6] text-[#57534E]">
              Score every column for nulls, nested JSON drift, HTML/encoding
              noise, duplicate text, and sensitive PII—then apply deterministic
              fixes in one click.
            </p>
          </div>

          {/* Step 03 */}
          <div className="flex flex-col pt-10 md:pt-0 md:pl-8">
            <span className="font-mono text-xs font-medium text-[#78716C]">
              <span className="text-[#D97706]">03</span> · Query
            </span>

            <div
              aria-hidden="true"
              className="my-6 flex min-h-[210px] flex-col justify-center gap-2.5 rounded-[16px] border border-[#E7E5E4] bg-[#F8F7F4] p-5"
            >
              <div className="flex items-center gap-2 rounded-xl border border-[#E7E5E4] bg-white px-3 py-2 text-[11px] text-[#57534E]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                <span className="truncate font-medium text-[#141210]">
                  &ldquo;Which plan has highest net MRR?&rdquo;
                </span>
              </div>

              <div className="rounded-xl bg-[#141210] p-3 font-mono text-[10px] leading-relaxed text-stone-300">
                <div className="mb-1.5 flex items-center justify-between text-[10px] text-stone-400">
                  <span className="inline-flex items-center gap-1">
                    <Terminal className="h-3 w-3 text-[#F59E0B]" />
                    DuckDB SQL
                  </span>
                  <span className="text-[#34D399] tabular-nums">12ms</span>
                </div>
                <div>
                  <span className="text-[#F59E0B]">SELECT</span> plan_tier,{" "}
                  <span className="text-[#F59E0B]">SUM</span>(net_mrr)
                </div>
                <div>
                  <span className="text-[#F59E0B]">FROM</span>{" "}
                  saas_financials_v2{" "}
                  <span className="text-[#F59E0B]">GROUP BY</span> 1;
                </div>
              </div>

              <div className="flex items-end gap-2 rounded-lg border border-[#E7E5E4] bg-white px-3 py-2">
                <div className="h-3 w-1/4 rounded-xs bg-[#FEF3C7]" />
                <div className="h-5 w-1/4 rounded-xs bg-[#F59E0B]/70" />
                <div className="h-7 w-2/4 rounded-xs bg-[#D97706]" />
              </div>
            </div>

            <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#141210]">
              Query &amp; export reproducible code
            </h3>
            <p className="mt-2 text-[15px] leading-[1.6] text-[#57534E]">
              Ask questions in plain English over read-only DuckDB SQL, then
              export clean Parquet, CSV, or JSONL alongside a runnable Python
              script and Markdown Health Report.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
