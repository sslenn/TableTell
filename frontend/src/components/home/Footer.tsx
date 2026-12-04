import Link from "next/link";
import { TableTellMark, TableTellWordmark } from "@/components/brand/TableTellMark";

export function Footer() {
  return (
    <footer className="border-t border-line bg-subtle py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 sm:flex-row sm:items-center">
        <div>
          <Link href="/" className="flex items-center gap-2.5 text-ink">
            <TableTellMark size={22} />
            <TableTellWordmark className="text-base" />
          </Link>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-ink-muted">
            Autonomous Data Catalog, Quality Auditing, and DuckDB Analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-ink-secondary">
          <Link href="/datasets" className="transition-colors hover:text-ink">
            Data Catalog
          </Link>
          <Link href="/audit" className="transition-colors hover:text-ink">
            Data Quality
          </Link>
          <Link href="/studio" className="transition-colors hover:text-ink">
            Ask &amp; Analyze
          </Link>
        </div>
      </div>
    </footer>
  );
}
