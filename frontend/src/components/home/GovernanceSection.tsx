import Link from "next/link";
import { ArrowRight, Ban, Check, Database, FileCode2, Lock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const TRUST_BULLETS = [
  "Schema metadata only, never raw rows",
  "Immutable Parquet versions, zero overwrites",
  "Read-only DuckDB sandbox & BYOK Gemini",
];

interface AccessLogRow {
  label: string;
  status: "ALLOWED" | "BLOCKED";
  icon: typeof Database;
}

const ACCESS_LOG_ROWS: AccessLogRow[] = [
  {
    label: "Read Parquet schema digest",
    status: "ALLOWED",
    icon: FileCode2,
  },
  {
    label: "Run local DuckDB SELECT",
    status: "ALLOWED",
    icon: Database,
  },
  {
    label: "Send raw table rows to LLM",
    status: "BLOCKED",
    icon: Ban,
  },
  {
    label: "Publish cleaned Parquet v2",
    status: "ALLOWED",
    icon: ShieldCheck,
  },
  {
    label: "Mutating SQL (DROP / DELETE)",
    status: "BLOCKED",
    icon: Lock,
  },
];

export function GovernanceSection() {
  return (
    <section
      id="governance"
      className="w-full bg-[#F8F7F4] py-24 px-6 sm:px-8"
    >
      <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-12 lg:flex-row lg:gap-20">
        {/* Left Copy Column */}
        <div className="flex-1 max-w-[520px]">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
            BUILT FOR TEAMS WHERE DATA TRUST ISN&apos;T OPTIONAL
          </p>

          <h2 className="mt-3 text-[clamp(32px,4vw,46px)] font-normal tracking-[-0.025em] leading-[1.1] text-[#141210]">
            Your data stays yours.
          </h2>

          <p className="mt-4 text-[16px] leading-[1.65] text-[#57534E]">
            TableTell executes every analytical query locally inside a read-only
            DuckDB engine over your versioned Parquet files. When generating
            SQL, only lightweight schema digests are referenced—your raw rows
            never leave your workspace.
          </p>

          <ul className="mt-8 space-y-4">
            {TRUST_BULLETS.map((bullet) => (
              <li key={bullet} className="flex items-center gap-3.5">
                <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#141210] text-white">
                  <Check className="h-3 w-3 stroke-[2.75]" />
                </span>
                <span className="text-[15px] font-medium text-[#141210]">
                  {bullet}
                </span>
              </li>
            ))}
          </ul>

          <Link
            href="/privacy"
            className="mt-7 inline-flex items-center gap-1.5 border-b border-[#D6D3D1] pb-0.5 text-[14px] font-semibold text-[#141210] transition-colors hover:border-[#D97706] hover:text-[#B45309]"
          >
            <span>Read our Privacy &amp; Security architecture</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Right Data Access Log Card */}
        <div className="flex w-full flex-1 justify-center lg:justify-end">
          <div className="flex w-full max-w-[420px] flex-col gap-2.5 rounded-[20px] border border-[#E7E5E4] bg-white p-6 shadow-[0_8px_30px_rgba(20,18,16,0.04)]">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#57534E]">
                DATA ACCESS LOG
              </span>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#059669]">
                <span className="h-2 w-2 rounded-full bg-[#059669]" />
                Local DuckDB active
              </span>
            </div>

            {ACCESS_LOG_ROWS.map((row) => {
              const Icon = row.icon;
              const isBlocked = row.status === "BLOCKED";
              return (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E7E5E4] px-3.5 py-2.5 text-[13px]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                        isBlocked
                          ? "bg-red-50 text-red-600"
                          : "bg-[#FEF3C7] text-[#B45309]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate font-medium text-[#141210]">
                      {row.label}
                    </span>
                  </div>

                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.04em]",
                      isBlocked
                        ? "bg-red-50 text-red-600"
                        : "bg-[#FEF3C7] text-[#B45309]"
                    )}
                  >
                    {row.status}
                  </span>
                </div>
              );
            })}

            <div className="mt-1.5 flex items-center justify-between rounded-[12px] bg-[#FEF3C7]/75 px-4 py-3.5 text-[13px]">
              <span className="font-semibold text-[#141210]">
                0 raw rows sent externally
              </span>
              <span className="font-bold text-[#B45309]">This session</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
