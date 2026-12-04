import {
  BarChart3,
  Database,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Wand2,
} from "lucide-react";

const MARQUEE_ITEMS = [
  { label: "CSV & Excel Ingestion", icon: FileSpreadsheet },
  { label: "Apache Parquet", icon: Layers },
  { label: "DuckDB Engine", icon: Database },
  { label: "Automated Data Quality", icon: ShieldCheck },
  { label: "One-Click Cleaning", icon: Wand2 },
  { label: "Read-Only SQL Guard", icon: Lock },
  { label: "Versioned Catalog", icon: GitBranch },
  { label: "Distribution Profiler", icon: BarChart3 },
];

export function CapabilityMarquee() {
  const doubled = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div className="mx-auto mt-16 max-w-6xl pt-4">
      <p className="text-center text-sm font-medium tracking-tight text-ink sm:text-[15px]">
        Everything your tables need from upload to verified SQL
      </p>

      <div
        className="tt-marquee-wrap relative mt-7 overflow-hidden py-2"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
        }}
      >
        <div className="tt-marquee-track flex w-max items-center gap-12">
          {doubled.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={`${item.label}-${idx}`}
                className="flex shrink-0 items-center gap-2.5 text-slate-400 transition-colors duration-200 hover:text-ink"
              >
                <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
                <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
