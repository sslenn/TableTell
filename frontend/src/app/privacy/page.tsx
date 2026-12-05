import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  FileCode2,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { PrivacyFaq } from "@/components/privacy/PrivacyFaq";

export const metadata: Metadata = {
  title: "Privacy & Security — TableTell",
  description:
    "How TableTell handles your datasets: local DuckDB + immutable Parquet storage, schema-only AI grounding, read-only SQL validation, optional BYOK Gemini keys, and Clerk authentication.",
};

interface DataFlowRow {
  workflow: string;
  subtitle: string;
  whereItRuns: string;
  leavesPrefix?: string;
  leavesHighlight?: string;
  leavesSuffix?: string;
}

const DATA_FLOW_ROWS: DataFlowRow[] = [
  {
    workflow: "Data Catalog & Ingestion",
    subtitle: "CSV, Excel (.xlsx), Apache Parquet",
    whereItRuns: "Local FastAPI + PyArrow / DuckDB",
    leavesHighlight: "Nothing.",
    leavesSuffix: " Stored as versioned local Parquet snapshots.",
  },
  {
    workflow: "Data Quality & Cleaning",
    subtitle: "Profiling, health score, deterministic repairs",
    whereItRuns: "Local Python + DuckDB engine",
    leavesHighlight: "Nothing.",
    leavesSuffix: " 0 external API or LLM calls.",
  },
  {
    workflow: "Ask & Analyze",
    subtitle: "Default workspace AI",
    whereItRuns: "Schema-only prompt → Gemini; SQL runs in local DuckDB",
    leavesPrefix: "Schema digest & user question only. ",
    leavesHighlight: "0 raw table rows sent.",
  },
  {
    workflow: "Ask & Analyze (BYOK Gemini)",
    subtitle: "Your own API key",
    whereItRuns: "Your Gemini API key; SQL runs in local DuckDB",
    leavesPrefix:
      "Schema digest sent directly under your Google AI key & quota.",
  },
  {
    workflow: "Authentication & Sessions",
    subtitle: "Clerk Auth",
    whereItRuns: "Clerk identity provider (TLS 1.2+)",
    leavesPrefix:
      "Identity claims only (email/session token). Never mixed with dataset rows.",
  },
];

const STORAGE_GUARANTEES = [
  {
    title: "Immutable Parquet versioning",
    description:
      "Every upload and cleaning pass writes a new compressed Parquet version (v1, v2, …). Raw source files are never overwritten or mutated in place.",
    icon: Database,
  },
  {
    title: "Read-only SQL guard",
    description:
      "Every SQL statement is validated before execution in DuckDB, strictly blocking DROP, DELETE, UPDATE, INSERT, ALTER, and file-system writes.",
    icon: ShieldCheck,
  },
  {
    title: "Schema-only grounding",
    description:
      "Natural-language SQL generation inspects column names, inferred types, and compact profile metadata rather than uploading table rows.",
    icon: FileCode2,
  },
];

const ACCESS_CONTROLS = [
  "Clerk authentication with managed session tokens and optional MFA",
  "Read-only DuckDB query sandbox with statement validation and execution limits",
  "Optional Bring-Your-Own-Key (BYOK) Gemini API key—never persisted in datasets or logs",
  "Isolated per-dataset version directories inside the local Parquet lakehouse",
  "TLS 1.2+ encryption in transit between browser, Next.js frontend, and FastAPI backend",
];

interface OperatingModeRow {
  guarantee: string;
  catalogQuality: { text: string; emerald?: boolean };
  askDefault: { text: string; emerald?: boolean };
  askByok: { text: string; emerald?: boolean };
}

const OPERATING_MODE_ROWS: OperatingModeRow[] = [
  {
    guarantee: "Raw rows sent to external LLM",
    catalogQuality: { text: "Never", emerald: true },
    askDefault: { text: "Never (schema only)", emerald: true },
    askByok: { text: "Never (schema only)", emerald: true },
  },
  {
    guarantee: "DuckDB execution",
    catalogQuality: { text: "Local in-process" },
    askDefault: { text: "Local read-only" },
    askByok: { text: "Local read-only" },
  },
  {
    guarantee: "Immutable Parquet versions",
    catalogQuality: { text: "Included", emerald: true },
    askDefault: { text: "Included", emerald: true },
    askByok: { text: "Included", emerald: true },
  },
  {
    guarantee: "Model training on your data",
    catalogQuality: { text: "Never", emerald: true },
    askDefault: { text: "Never", emerald: true },
    askByok: { text: "Governed by your key" },
  },
  {
    guarantee: "Instant local dataset deletion",
    catalogQuality: { text: "Included", emerald: true },
    askDefault: { text: "Included", emerald: true },
    askByok: { text: "Included", emerald: true },
  },
];

const PRIVACY_COMMITMENTS = [
  {
    heading: "What data TableTell stores",
    body: "TableTell stores uploaded datasets locally as versioned Parquet files alongside inferred schema digests and automated quality audit reports so you can compare versions and run DuckDB queries quickly. When authentication is enabled, Clerk stores only your account email, profile identifiers, and active session metadata.",
  },
  {
    heading: "Data retention & deletion",
    body: "You remain in complete control of your workspace lifecycle. Removing a dataset from the Data Catalog immediately deletes its versioned Parquet files, cleaning plans, and profiling metadata from local storage—nothing is archived or retained for secondary use.",
  },
  {
    heading: "BYOK Gemini keys & cookies",
    body: "TableTell uses strictly necessary session cookies for Clerk authentication and workspace preferences, with no third-party ad trackers. When you provide a Bring-Your-Own-Key (BYOK) Gemini API key, it is used exclusively to authorize your requested SQL generation calls and is never shared, sold, or written into dataset files.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#141210]">
      <Navbar />

      <main className="flex-1 bg-white text-[#141210]">
        {/* Band 1: Hero + Short Answer Callout */}
        <section className="w-full bg-white pt-8 pb-20 text-center sm:pb-24">
          <div className="mx-auto max-w-[1100px] px-6 sm:px-8">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center justify-center gap-2 text-[13px] text-[#78716C]"
            >
              <Link
                href="/"
                className="transition-colors hover:text-[#141210]"
              >
                Home
              </Link>
              <span aria-hidden="true" className="text-[#D6D3D1]">
                /
              </span>
              <span className="font-medium text-[#141210]">
                Privacy &amp; Security
              </span>
            </nav>

            <p className="mt-8 mb-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
              PRIVACY &amp; SECURITY
            </p>

            <h1 className="mx-auto max-w-[860px] text-[clamp(34px,5vw,52px)] font-normal leading-[1.12] tracking-[-0.03em] text-[#141210]">
              How TableTell{" "}
              <em className="not-italic bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                handles your data
              </em>
            </h1>

            <p className="mt-4 text-[13px] text-[#78716C]">
              Last updated: April 2026 · Local DuckDB + Parquet architecture
            </p>

            {/* Short Answer Callout Card */}
            <div className="mx-auto mt-9 max-w-[760px] rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4] px-6 py-7 text-left sm:px-9 sm:py-8">
              <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
                SHORT ANSWER
              </p>
              <p className="text-[17px] leading-[1.65] text-[#141210]">
                TableTell stores uploaded datasets as immutable local Parquet
                files and executes all queries inside a read-only local DuckDB
                engine. Data Catalog, profiling, and cleaning run 100% locally
                with zero external LLM calls. When you use Ask &amp; Analyze,
                only lightweight schema digests (column names, types, summary
                stats) are sent to Gemini—never raw dataset rows—and you can
                bring your own Gemini API key (BYOK) at any time.
              </p>
            </div>
          </div>
        </section>

        {/* Band 2: Data Flow Matrix */}
        <section className="w-full bg-[#F8F7F4] py-20 sm:py-24">
          <div className="mx-auto max-w-[1100px] px-6 sm:px-8">
            <div className="mb-12">
              <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
                DATA FLOW
              </p>
              <h2 className="text-[clamp(30px,4vw,46px)] font-normal leading-[1.1] tracking-[-0.02em] text-[#141210]">
                What happens to your data{" "}
                <em className="not-italic bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                  in each workflow
                </em>
              </h2>
              <p className="mt-4 max-w-[540px] text-[16px] leading-[1.65] text-[#57534E]">
                Every stage separates raw table storage from AI SQL synthesis.
              </p>
            </div>

            <div className="overflow-x-auto rounded-[20px] border border-[#E7E5E4] bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F8F7F4] text-[10px] font-bold uppercase tracking-[0.12em] text-[#141210]">
                    <th className="w-[30%] px-5 py-4">WORKFLOW</th>
                    <th className="w-[32%] px-5 py-4">WHERE IT RUNS</th>
                    <th className="w-[38%] px-5 py-4">
                      WHAT LEAVES YOUR WORKSPACE
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[14px] leading-[1.6]">
                  {DATA_FLOW_ROWS.map((row) => (
                    <tr
                      key={row.workflow}
                      className="border-t border-[#E7E5E4]"
                    >
                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-[#141210]">
                          {row.workflow}
                        </div>
                        <div className="mt-0.5 text-[12.5px] text-[#78716C]">
                          {row.subtitle}
                        </div>
                      </td>
                      <td className="px-5 py-4 align-top text-[#57534E]">
                        {row.whereItRuns}
                      </td>
                      <td className="px-5 py-4 align-top text-[#57534E]">
                        {row.leavesPrefix}
                        {row.leavesHighlight && (
                          <strong className="font-semibold text-[#141210]">
                            {row.leavesHighlight}
                          </strong>
                        )}
                        {row.leavesSuffix}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 rounded-[16px] border border-[#E7E5E4] bg-white px-6 py-5 text-[14px] leading-[1.6] text-[#57534E]">
              <strong className="font-semibold text-[#141210]">
                Need zero external AI calls?
              </strong>{" "}
              Use Data Catalog, Quality Auditing, Cleaning Plans, and direct
              DuckDB SQL without configuring any LLM key—your data stays 100%
              inside your local Parquet lakehouse.
            </div>
          </div>
        </section>

        {/* Band 3: Storage & Execution Guarantees */}
        <section className="w-full bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-[1100px] px-6 sm:px-8">
            <div className="mb-12">
              <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
                STORAGE &amp; EXECUTION
              </p>
              <h2 className="text-[clamp(30px,4vw,46px)] font-normal leading-[1.1] tracking-[-0.02em] text-[#141210]">
                TableTell queries your tables{" "}
                <em className="not-italic bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                  where they live
                </em>
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {STORAGE_GUARANTEES.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-[20px] border border-[#E7E5E4] bg-white p-7"
                  >
                    <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-[15px] font-bold text-[#141210]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[1.6] text-[#57534E]">
                      {card.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 4: Access Controls & Auth Split */}
        <section className="w-full bg-[#F8F7F4] py-20 sm:py-24">
          <div className="mx-auto max-w-[1100px] px-6 sm:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
                  ACCESS &amp; CONTROLS
                </p>
                <h2 className="text-[clamp(30px,4vw,46px)] font-normal leading-[1.1] tracking-[-0.02em] text-[#141210]">
                  Who can see{" "}
                  <em className="not-italic bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                    what
                  </em>
                </h2>
                <p className="mt-4 max-w-[460px] text-[15px] leading-[1.65] text-[#57534E]">
                  Strict isolation between authentication, local Parquet
                  storage, and read-only SQL execution ensures every query stays
                  bounded and auditable.
                </p>
              </div>

              <ul className="space-y-3.5">
                {ACCESS_CONTROLS.map((item) => (
                  <li key={item} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#141210] text-white">
                      <Check className="h-3 w-3 stroke-[2.75]" />
                    </span>
                    <span className="text-[15px] font-medium leading-[1.55] text-[#141210]">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Band 5: Operating Modes & Privacy Policy Matrix */}
        <section className="w-full bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-[1100px] px-6 sm:px-8">
            <div className="mb-12">
              <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
                MODES &amp; POLICY
              </p>
              <h2 className="text-[clamp(30px,4vw,46px)] font-normal leading-[1.1] tracking-[-0.02em] text-[#141210]">
                Privacy guarantees{" "}
                <em className="not-italic bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
                  by operating mode
                </em>
              </h2>
            </div>

            <div className="overflow-x-auto rounded-[20px] border border-[#E7E5E4] bg-white">
              <table className="w-full min-w-[660px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#F8F7F4] text-[12px] font-bold text-[#141210]">
                    <th className="w-[31%] px-5 py-4">
                      <span className="sr-only">Guarantee</span>
                    </th>
                    <th className="w-[23%] px-5 py-4">Catalog &amp; Quality</th>
                    <th className="w-[23%] px-5 py-4">
                      Ask &amp; Analyze (Default)
                    </th>
                    <th className="w-[23%] px-5 py-4">
                      Ask &amp; Analyze (BYOK)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5E4] text-[14px]">
                  {OPERATING_MODE_ROWS.map((row) => (
                    <tr key={row.guarantee}>
                      <th
                        scope="row"
                        className="px-5 py-4 font-semibold text-[#141210]"
                      >
                        {row.guarantee}
                      </th>
                      <td
                        className={
                          row.catalogQuality.emerald
                            ? "px-5 py-4 font-bold text-[#059669]"
                            : "px-5 py-4 text-[#57534E]"
                        }
                      >
                        {row.catalogQuality.text}
                      </td>
                      <td
                        className={
                          row.askDefault.emerald
                            ? "px-5 py-4 font-bold text-[#059669]"
                            : "px-5 py-4 text-[#57534E]"
                        }
                      >
                        {row.askDefault.text}
                      </td>
                      <td
                        className={
                          row.askByok.emerald
                            ? "px-5 py-4 font-bold text-[#059669]"
                            : "px-5 py-4 text-[#57534E]"
                        }
                      >
                        {row.askByok.text}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Concise Editorial Privacy Commitments Block */}
            <div className="mt-14 max-w-[760px] divide-y divide-[#E7E5E4] border-t border-[#E7E5E4]">
              {PRIVACY_COMMITMENTS.map((item) => (
                <div key={item.heading} className="py-7">
                  <h3 className="text-[22px] font-medium tracking-[-0.01em] text-[#141210]">
                    {item.heading}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.75] text-[#57534E]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Band 6: Privacy & Security FAQ */}
        <PrivacyFaq />

        {/* Band 7: Dark Final CTA */}
        <section className="w-full bg-[#09090B] py-20 text-center sm:py-24">
          <div className="mx-auto max-w-[760px] px-6">
            <h2 className="text-[clamp(30px,4vw,46px)] font-normal leading-[1.25] tracking-[-0.025em]">
              <span className="bg-[linear-gradient(135deg,#FFFFFF_20%,#F59E0B_100%)] bg-clip-text text-transparent">
                Your tables hold the answer. TableTell finds it.
              </span>
            </h2>

            <p className="mx-auto mt-4 max-w-[480px] text-[16px] leading-[1.6] text-white/60">
              Catalog raw files into Parquet, verify data quality locally, and
              query with read-only DuckDB SQL.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/datasets"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#141210] transition-colors hover:bg-[#FEF3C7]"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/audit"
                className="inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white"
              >
                Run a Quality Audit
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
