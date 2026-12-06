import Link from "next/link";
import {
  TableTellMark,
  TableTellWordmark,
} from "@/components/brand/TableTellMark";

const FOOTER_COLUMNS = [
  {
    heading: "Workspace",
    links: [
      { label: "Data Catalog", href: "/datasets" },
      { label: "Data Quality", href: "/audit" },
      { label: "Ask & Analyze", href: "/studio" },
    ],
  },
  {
    heading: "Capabilities",
    links: [
      { label: "How it Works", href: "/#how-it-works" },
      { label: "Privacy & Governance", href: "/privacy" },
      { label: "Compare", href: "/#compare" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "FAQ", href: "/#faq" },
      { label: "Parquet Versioning", href: "/datasets" },
      { label: "DuckDB SQL Studio", href: "/studio" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="w-full rounded-t-[40px] border-t border-[#E7E5E4] bg-[linear-gradient(180deg,#FFFFFF_0%,#F8F7F4_60%,#FEF3C7_180%)] pt-14 pb-10">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-10 lg:px-16">
        <div className="grid grid-cols-1 gap-10 pb-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[#141210]">
              <TableTellMark size={24} />
              <TableTellWordmark className="text-[17px]" />
            </Link>
            <p className="mt-3 max-w-xs text-[14px] leading-[1.6] text-[#57534E]">
              Autonomous Data Catalog, automated quality auditing, and local
              DuckDB analytics over versioned Parquet tables.
            </p>
          </div>

          {/* 3 Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#141210]">
                  {col.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-[14px] text-[#57534E] transition-colors hover:text-[#B45309]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Divider Row */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E7E5E4] pt-6 text-[13px] text-[#78716C] sm:flex-row sm:items-center">
          <p>© 2026 TableTell · Versioned Parquet &amp; DuckDB Analytics</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/datasets"
              className="transition-colors hover:text-[#141210]"
            >
              Catalog
            </Link>
            <Link
              href="/audit"
              className="transition-colors hover:text-[#141210]"
            >
              Quality
            </Link>
            <Link
              href="/studio"
              className="transition-colors hover:text-[#141210]"
            >
              Studio
            </Link>
            <Link
              href="/privacy"
              className="transition-colors hover:text-[#141210]"
            >
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
