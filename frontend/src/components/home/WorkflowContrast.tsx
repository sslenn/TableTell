import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

interface ComparisonRow {
  dimension: string;
  traditionalBi: string;
  chatCopilots: string;
  tableTell: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    dimension: "Data preparation",
    traditionalBi: "Weeks of manual ETL, dbt modeling, and warehouse tickets",
    chatCopilots: "Upload raw CSVs directly into ephemeral chat sessions",
    tableTell:
      "Instant schema inference into versioned, compressed Parquet tables",
  },
  {
    dimension: "Data quality & cleaning",
    traditionalBi: "Breaks silently downstream when upstream columns drift",
    chatCopilots: "None — hallucinates metrics on top of duplicates and nulls",
    tableTell:
      "Automated health score (0–100) + one-click deterministic cleaning",
  },
  {
    dimension: "What comes back",
    traditionalBi: "Static dashboards requiring analyst queues for follow-ups",
    chatCopilots: "Unverified summaries with hidden Python or approximate math",
    tableTell:
      "Exact read-only DuckDB SQL, execution latency, and live chart tables",
  },
  {
    dimension: "Where your data goes",
    traditionalBi: "Duplicated across external SaaS warehouses and BI caches",
    chatCopilots: "Raw spreadsheet rows uploaded into third-party LLM prompts",
    tableTell:
      "Local DuckDB + Parquet storage; schema digests only + BYOK Gemini",
  },
];

export function WorkflowContrast() {
  return (
    <section id="compare" className="w-full bg-white py-24 px-6 sm:px-8">
      <div className="mx-auto max-w-[1100px] text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
          HOW IT COMPARES
        </p>

        <h2 className="mt-3 text-[clamp(30px,4vw,46px)] font-normal tracking-[-0.025em] leading-[1.12] text-[#141210]">
          <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
            TableTell
          </span>{" "}
          vs traditional BI vs chat copilots
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-[1.65] text-[#57534E]">
          Traditional BI assumes clean pipelines already exist. Generic chat
          tools skip data quality altogether. TableTell verifies the table
          first.
        </p>

        <div className="mx-auto mt-12 max-w-[940px] overflow-x-auto rounded-[20px] border border-[#E7E5E4] bg-white shadow-[0_20px_60px_rgba(217,119,6,0.06)]">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E7E5E4] text-[13px]">
                <th className="w-[22%] px-5 py-4 font-semibold text-[#78716C]">
                  <span className="sr-only">Dimension</span>
                </th>
                <th className="w-[25%] px-5 py-4 font-semibold text-[#57534E]">
                  Traditional BI
                </th>
                <th className="w-[25%] px-5 py-4 font-semibold text-[#57534E]">
                  Chat Copilots
                </th>
                <th className="w-[28%] bg-[#FEF3C7] px-5 py-4 font-bold text-[#B45309]">
                  TableTell
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4] text-[14px] leading-[1.55]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.dimension}>
                  <th
                    scope="row"
                    className="px-5 py-4 align-top font-semibold text-[#141210]"
                  >
                    {row.dimension}
                  </th>
                  <td className="px-5 py-4 align-top text-[#57534E]">
                    {row.traditionalBi}
                  </td>
                  <td className="px-5 py-4 align-top text-[#57534E]">
                    {row.chatCopilots}
                  </td>
                  <td className="bg-[#FFFBEB] px-5 py-4 align-top font-medium text-[#141210]">
                    <div className="flex items-start gap-2">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#059669] stroke-[2.5]" />
                      <span>{row.tableTell}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-8 text-[14px] text-[#57534E]">
          Want to see your dataset&apos;s health score before writing a query?{" "}
          <Link
            href="/audit"
            className="inline-flex items-center gap-1 font-semibold text-[#B45309] underline decoration-[#D97706]/40 underline-offset-4 transition-colors hover:text-[#D97706] hover:decoration-[#D97706]"
          >
            <span>Run a Quality Audit</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </p>
      </div>
    </section>
  );
}
