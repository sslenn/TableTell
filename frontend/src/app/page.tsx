import Link from "next/link";
import { Navbar } from "@/components/home/Navbar";
import { HeroInteractive } from "@/components/home/HeroInteractive";
import { CapabilityMarquee } from "@/components/home/CapabilityMarquee";
import { WorkflowContrast } from "@/components/home/WorkflowContrast";
import { CoreCapabilities } from "@/components/home/CoreCapabilities";
import { FaqSection } from "@/components/home/FaqSection";
import { TableGridCta } from "@/components/home/TableGridCta";
import { Footer } from "@/components/home/Footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
              Clean data first.{" "}
              <span className="text-[#B45309]">
                Instant answers on every table.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              TableTell catalogs your raw files into versioned Parquet tables,
              audits and repairs data quality automatically, and runs verified
              DuckDB queries without waiting on a data engineering pipeline.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/datasets"
                className="inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Open Data Catalog
              </Link>
              <Link
                href="/audit"
                className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-canvas px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink"
              >
                Run a Quality Audit
              </Link>
            </div>
          </div>

          <HeroInteractive />
          <CapabilityMarquee />
        </section>

        <WorkflowContrast />
        <CoreCapabilities />
        <FaqSection />
        <TableGridCta />
      </main>

      <Footer />
    </div>
  );
}
