import Link from "next/link";
import { TableTellMark, TableTellWordmark } from "@/components/brand/TableTellMark";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
        >
          <TableTellMark size={26} />
          <TableTellWordmark className="text-[18px]" />
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-ink-secondary md:flex">
          <a href="#workflow" className="transition-colors hover:text-ink">
            How it works
          </a>
          <a href="#platform" className="transition-colors hover:text-ink">
            Platform
          </a>
          <a href="#faq" className="transition-colors hover:text-ink">
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/datasets"
            className="hidden rounded-lg px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:inline-flex"
          >
            Data Catalog
          </Link>
          <Link
            href="/audit"
            className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            Open Workspace
          </Link>
        </div>
      </div>
    </header>
  );
}
