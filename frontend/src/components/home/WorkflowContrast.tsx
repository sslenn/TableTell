import { ArrowRight } from "lucide-react";

const LEGACY_STEPS = [
  "Raw CSV exports",
  "Manual Python scripts",
  "Fragile ETL jobs",
  "BI dashboard tickets",
  "Unverified numbers",
];

const TABLETELL_STEPS = [
  {
    step: "01",
    title: "Catalog into Parquet",
    detail: "Versioned, typed, immutable snapshots",
  },
  {
    step: "02",
    title: "Audit & Clean Quality",
    detail: "Health score, nulls & outliers resolved",
  },
  {
    step: "03",
    title: "Query on DuckDB",
    detail: "Transparent read-only SQL in milliseconds",
  },
];

export function WorkflowContrast() {
  return (
    <section id="workflow" className="border-y border-line bg-subtle py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-light tracking-tight text-ink sm:text-4xl">
            One verified flow instead of{" "}
            <span className="font-semibold text-ink">
              five fragile handoffs.
            </span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
            TableTell puts Parquet cataloging and automated data quality directly
            in front of every analytical query.
          </p>
        </div>

        <div className="mt-12 space-y-4">
          {/* Traditional stack */}
          <div className="rounded-2xl border border-line bg-canvas/75 px-6 py-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span className="font-medium">Traditional analytics stack</span>
              <span className="font-mono">Days of setup · dirty inputs</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              {LEGACY_STEPS.map((label, idx) => (
                <div key={label} className="flex items-center gap-2">
                  <span className="rounded-lg border border-dashed border-line-strong bg-subtle px-3 py-1.5">
                    {label}
                  </span>
                  {idx < LEGACY_STEPS.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* TableTell verified track */}
          <div className="rounded-2xl border border-signal/35 bg-canvas px-6 py-5">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-signal-strong">With TableTell</span>
              <span className="font-mono text-verified">
                Seconds · schema &amp; quality verified
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {TABLETELL_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-3 rounded-xl border border-line bg-subtle/60 px-4 py-3.5"
                >
                  <span className="font-mono text-xs font-semibold text-signal-strong tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-ink">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-muted">
                      {item.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
