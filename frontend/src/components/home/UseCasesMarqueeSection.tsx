import {
  Activity,
  BarChart3,
  Coins,
  Database,
  Layers,
  LineChart,
  Megaphone,
  Package,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react";

interface UseCaseCard {
  persona: string;
  prompt: string;
  tags: string[];
  icon: typeof BarChart3;
}

const ROW_ONE: UseCaseCard[] = [
  {
    persona: "E-Commerce Churn",
    prompt:
      "Which customer cohorts have the highest 60-day drop-off after their first discount order?",
    tags: ["Parquet v2", "Cohort SQL"],
    icon: ShoppingCart,
  },
  {
    persona: "SaaS Finance",
    prompt:
      "Break down net MRR expansion versus contraction by plan tier over the last six quarters.",
    tags: ["DuckDB", "Net MRR"],
    icon: Coins,
  },
  {
    persona: "Retail Margin",
    prompt:
      "Show regional SKUs where freight cost rose faster than gross margin percentage.",
    tags: ["Margin Audit", "Read-Only"],
    icon: TrendingUp,
  },
  {
    persona: "Data Quality Ops",
    prompt:
      "Flag every column with over 3% nulls or duplicate primary keys and generate a cleaning plan.",
    tags: ["Health 97/100", "Auto-Clean"],
    icon: ShieldCheck,
  },
  {
    persona: "Marketing Attribution",
    prompt:
      "Compare paid channel CAC payback periods after deduplicating multi-touch UTM rows.",
    tags: ["Deduped", "Channel ROI"],
    icon: Megaphone,
  },
  {
    persona: "Executive KPIs",
    prompt:
      "Summarize weekly revenue, active accounts, and retention anomalies in one verified brief.",
    tags: ["Verified", "14ms Query"],
    icon: BarChart3,
  },
];

const ROW_TWO: UseCaseCard[] = [
  {
    persona: "Cohort Retention",
    prompt:
      "Plot month-over-month logo retention across enterprise signups with zero missing join keys.",
    tags: ["Zero Nulls", "Retention"],
    icon: Users,
  },
  {
    persona: "Inventory Audit",
    prompt:
      "Identify warehouse stockouts and outlier lead times across all regional supplier tables.",
    tags: ["Outliers", "Parquet"],
    icon: Package,
  },
  {
    persona: "Pricing Experiments",
    prompt:
      "Measure average order value lift between annual and monthly billing test cohorts.",
    tags: ["A/B Analysis", "DuckDB"],
    icon: LineChart,
  },
  {
    persona: "Support SLA",
    prompt:
      "Which ticket categories breached first-response SLA after standardizing ISO timestamps?",
    tags: ["Type Safe", "Ops"],
    icon: Activity,
  },
  {
    persona: "Schema Migration",
    prompt:
      "Compare column types and row distributions between raw v1 ingest and cleaned v2 Parquet.",
    tags: ["Version Diff", "Catalog"],
    icon: Database,
  },
  {
    persona: "Revenue Forecast",
    prompt:
      "Aggregate booked renewals by quarter while isolating outlier multi-year contracts.",
    tags: ["Outlier Guard", "Finance"],
    icon: Layers,
  },
];

function MarqueeCard({ item }: { item: UseCaseCard }) {
  const Icon = item.icon;
  return (
    <div className="mx-2.5 flex w-[280px] shrink-0 flex-col gap-3 rounded-[16px] border border-[#E7E5E4]/70 bg-[#F8F7F4] p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
          <Icon className="h-4 w-4" />
        </div>
        <span className="text-[14px] font-bold text-[#141210]">
          {item.persona}
        </span>
      </div>

      <p className="text-[13px] italic leading-[1.55] text-[#57534E]">
        &ldquo;{item.prompt}&rdquo;
      </p>

      <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
        {item.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

export function UseCasesMarqueeSection() {
  return (
    <section className="w-full overflow-hidden bg-white py-24">
      <div className="mx-auto mb-14 max-w-2xl px-6 text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
          WHAT YOU CAN DO
        </p>

        <h2 className="mt-3 text-[clamp(32px,5vw,48px)] font-normal tracking-[-0.025em] leading-[1.1] text-[#141210]">
          Just Ask.
          <br />
          TableTell handles the rest.
        </h2>

        <p className="mt-4 text-[16px] leading-[1.65] text-[#57534E]">
          From raw CSV audits to board-ready revenue SQL, every team gets
          reproducible answers grounded in clean Parquet tables.
        </p>
      </div>

      <div className="relative space-y-4">
        {/* Edge fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-[8%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-[8%]"
        />

        {/* Row 1: Leftward marquee */}
        <div className="tt-marquee-wrap overflow-hidden">
          <div className="tt-marquee-left flex w-max">
            {[...ROW_ONE, ...ROW_ONE].map((item, idx) => (
              <MarqueeCard key={`${item.persona}-${idx}`} item={item} />
            ))}
          </div>
        </div>

        {/* Row 2: Rightward marquee */}
        <div className="tt-marquee-wrap overflow-hidden">
          <div className="tt-marquee-right flex w-max">
            {[...ROW_TWO, ...ROW_TWO].map((item, idx) => (
              <MarqueeCard key={`${item.persona}-${idx}`} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
