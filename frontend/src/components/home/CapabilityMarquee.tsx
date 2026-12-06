import {
  BarChart3,
  Database,
  FileSpreadsheet,
  FileText,
  GitBranch,
  HardDrive,
  KeyRound,
  Layers,
  Lock,
  ScanSearch,
  ShieldCheck,
  Wand2,
} from "lucide-react";

const MARQUEE_ITEMS = [
  { label: "CSV Ingestion", icon: FileText },
  { label: "Excel (.xlsx)", icon: FileSpreadsheet },
  { label: "Apache Parquet", icon: Layers },
  { label: "DuckDB Engine", icon: Database },
  { label: "Schema Inference", icon: ScanSearch },
  { label: "Quality Health Score", icon: ShieldCheck },
  { label: "One-Click Cleaning", icon: Wand2 },
  { label: "Read-Only SQL Guard", icon: Lock },
  { label: "Versioned Catalog", icon: GitBranch },
  { label: "Distribution Profiler", icon: BarChart3 },
  { label: "BYOK Gemini", icon: KeyRound },
  { label: "Local Privacy", icon: HardDrive },
] as const;

export function CapabilityMarquee() {
  return (
    <section className="w-full overflow-hidden bg-white py-10">
      <h2 className="mb-9 px-6 text-center text-[20px] font-bold tracking-[-0.015em] text-[#141210]">
        Built for the formats and workflows your tables run on
      </h2>

      <div className="tt-marquee-wrap relative w-full overflow-hidden">
        {/* 80px white edge fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[80px] bg-gradient-to-r from-white to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[80px] bg-gradient-to-l from-white to-transparent"
        />

        <div className="tt-marquee-left flex w-max items-center">
          {[0, 1].map((pass) => (
            <div
              key={pass}
              aria-hidden={pass === 1 || undefined}
              className="flex shrink-0 items-center"
            >
              {MARQUEE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={`${pass}-${item.label}`}
                    className="group mx-7 flex h-[44px] shrink-0 items-center gap-2.5 text-[#78716C] transition-colors duration-200 hover:text-[#141210]"
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 stroke-[1.75] transition-colors duration-200 group-hover:text-[#D97706]" />
                    <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
