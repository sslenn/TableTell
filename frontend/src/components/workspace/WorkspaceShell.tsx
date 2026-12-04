"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useAuth } from "@clerk/nextjs";
import {
  Database,
  Home,
  MessageSquareCode,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { TableTellMark, TableTellWordmark } from "@/components/brand/TableTellMark";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { cn } from "@/lib/utils";

const CLERK_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
);

function ClerkWorkspaceUser() {
  const { isSignedIn } = useAuth();
  if (!isSignedIn) return null;
  return (
    <div className="flex items-center pl-1">
      <UserButton
        appearance={{
          elements: {
            avatarBox: "h-7 w-7",
          },
        }}
      />
    </div>
  );
}

const NAV_ITEMS = [
  { href: "/datasets", label: "Data Catalog", icon: Database },
  { href: "/audit", label: "Data Quality", icon: ShieldCheck },
  { href: "/studio", label: "Ask & Analyze", icon: MessageSquareCode },
];

function healthTone(score: number) {
  if (score >= 85) return "text-verified bg-verified-soft";
  if (score >= 65) return "text-signal-strong bg-accent-soft/70";
  return "text-red-700 bg-red-50";
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {
    datasets,
    loading,
    activeDatasetId,
    activeDataset,
    setActiveDatasetId,
    refreshDatasets,
  } = useWorkspace();

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Left Navigation Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-line bg-subtle">
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 rounded-md"
          >
            <TableTellMark size={22} />
            <TableTellWordmark className="text-[16px]" />
          </Link>
          <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted border border-line">
            DuckDB
          </span>
        </div>

        {/* Core Navigation */}
        <nav aria-label="Workspace navigation" className="space-y-0.5 p-2.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                  active
                    ? "bg-canvas text-ink shadow-2xs border border-line"
                    : "text-ink-secondary hover:bg-canvas/70 hover:text-ink border border-transparent"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-signal" : "text-ink-muted"
                  )}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Quick Dataset Switcher List */}
        <div className="mt-2 flex-1 overflow-y-auto border-t border-line px-2.5 py-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-xs font-medium text-ink-muted">
              Tables ({datasets.length})
            </span>
            <button
              type="button"
              onClick={() => void refreshDatasets()}
              title="Refresh catalog"
              className="rounded p-1 text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              />
            </button>
          </div>

          {loading && datasets.length === 0 ? (
            <div className="space-y-1.5 px-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-8 rounded-md bg-line/60 animate-pulse"
                />
              ))}
            </div>
          ) : datasets.length === 0 ? (
            <p className="px-2 text-xs leading-relaxed text-ink-muted">
              No tables loaded yet. Upload a CSV or Parquet file in Data Catalog.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {datasets.map((ds) => {
                const selected = ds.dataset_id === activeDatasetId;
                return (
                  <li key={ds.dataset_id}>
                    <button
                      type="button"
                      onClick={() => setActiveDatasetId(ds.dataset_id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer",
                        selected
                          ? "bg-accent-soft text-signal-strong font-semibold"
                          : "text-ink-secondary hover:bg-canvas hover:text-ink"
                      )}
                    >
                      <span className="truncate font-mono">{ds.dataset_id}</span>
                      <span
                        className={cn(
                          "shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums",
                          healthTone(ds.data_health_score)
                        )}
                      >
                        {Math.round(ds.data_health_score)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer version tag */}
        <div className="border-t border-line px-4 py-3 text-[11px] text-ink-muted">
          Local Parquet Lakehouse
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Slim Context Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-canvas px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-medium text-ink-muted">
              Active table
            </span>
            {activeDataset ? (
              <div className="flex items-center gap-2 min-w-0">
                <select
                  aria-label="Select active dataset"
                  value={activeDataset.dataset_id}
                  onChange={(e) => setActiveDatasetId(e.target.value)}
                  className="max-w-[260px] truncate rounded-md border border-line bg-subtle px-2.5 py-1 font-mono text-xs font-medium text-ink focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/25"
                >
                  {datasets.map((ds) => (
                    <option key={ds.dataset_id} value={ds.dataset_id}>
                      {ds.dataset_id}
                    </option>
                  ))}
                </select>
                <span className="hidden font-mono text-xs text-ink-muted tabular-nums sm:inline">
                  v{activeDataset.current_version ?? 1} ·{" "}
                  {activeDataset.total_rows.toLocaleString()} rows ×{" "}
                  {activeDataset.total_cols} cols
                </span>
                <span
                  className={cn(
                    "hidden rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums md:inline-flex",
                    healthTone(activeDataset.data_health_score)
                  )}
                >
                  Health {Math.round(activeDataset.data_health_score)}/100
                </span>
              </div>
            ) : (
              <span className="text-xs text-ink-muted">None selected</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {pathname !== "/audit" && activeDataset && (
              <Link
                href="/audit"
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
              >
                Inspect Quality
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Homepage</span>
            </Link>
            {CLERK_ENABLED && <ClerkWorkspaceUser />}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-6 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
