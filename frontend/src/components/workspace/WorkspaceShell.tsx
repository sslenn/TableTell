"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useAuth } from "@clerk/nextjs";
import {
  Database,
  Home,
  Menu,
  MessageSquareCode,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  TableTellMark,
  TableTellWordmark,
} from "@/components/brand/TableTellMark";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { cn } from "@/lib/utils";

const CLERK_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
);

function ClerkWorkspaceUser() {
  const { isSignedIn } = useAuth();
  if (!isSignedIn) return null;
  return (
    <div className="flex items-center">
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
  if (score >= 85) return "text-[#059669] bg-[#ECFDF5]";
  if (score >= 65) return "text-[#B45309] bg-[#FEF3C7]";
  return "text-red-700 bg-red-50";
}

function healthDotClass(score: number) {
  if (score >= 85) {
    return "bg-[#059669] shadow-[0_0_0_3px_rgba(5,150,105,0.15)]";
  }
  if (score >= 65) {
    return "bg-[#D97706] shadow-[0_0_0_3px_rgba(217,119,6,0.15)]";
  }
  return "bg-red-500 shadow-[0_0_0_3px_rgba(239,68,68,0.15)]";
}

function getSectionTitle(pathname: string) {
  if (pathname.startsWith("/audit")) return "Data Quality";
  if (pathname.startsWith("/studio")) return "Ask & Analyze";
  return "Data Catalog";
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const {
    datasets,
    loading,
    activeDatasetId,
    activeDataset,
    setActiveDatasetId,
    refreshDatasets,
  } = useWorkspace();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sectionTitle = getSectionTitle(pathname);
  const isStudio = pathname.startsWith("/studio");

  const renderSidebarInner = (isRail: boolean, closeDrawer?: () => void) => (
    <div className="flex h-full flex-col bg-[#F8F7F4]">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-[#E7E5E4]",
          isRail ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link
          href="/"
          onClick={closeDrawer}
          className="flex items-center gap-2.5 rounded-md text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
          title="TableTell Home"
        >
          <TableTellMark size={22} />
          {!isRail && <TableTellWordmark className="text-[16px]" />}
        </Link>

        {closeDrawer ? (
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close workspace navigation"
            className="rounded-lg p-1.5 text-[#57534E] transition-colors hover:bg-white hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : !isRail ? (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-white hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Expand Toggle when in icon rail */}
      {isRail && !closeDrawer && (
        <div className="flex justify-center pt-2.5">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-white hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary Action Pill */}
      <div className={cn("pt-3", isRail ? "px-2.5" : "px-3")}>
        <Link
          href="/studio"
          onClick={closeDrawer}
          title="New Analysis"
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-full bg-[#1C1917] text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
            isRail ? "mx-auto h-9 w-9 p-0" : "w-full px-3.5 py-2"
          )}
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          {!isRail && <span>New Analysis</span>}
        </Link>
      </div>

      {/* Workspace Navigation */}
      <nav
        aria-label="Workspace navigation"
        className={cn("py-3", isRail ? "px-2" : "px-2.5")}
      >
        {!isRail && (
          <div className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#78716C]">
            WORKSPACE
          </div>
        )}
        <div className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={closeDrawer}
                title={isRail ? label : undefined}
                className={cn(
                  "flex items-center rounded-[12px] border text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                  isRail
                    ? "mx-auto h-10 w-10 justify-center p-0"
                    : "gap-2.5 px-3 py-2",
                  active
                    ? "border-[#E7E5E4] bg-white font-semibold text-[#141210] shadow-2xs"
                    : "border-transparent font-medium text-[#57534E] hover:bg-white/70 hover:text-[#141210]"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#D97706]" : "text-[#78716C]"
                  )}
                />
                {!isRail && <span>{label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Tables / Sources List */}
      <div className="flex-1 overflow-y-auto border-t border-[#E7E5E4] px-2.5 py-3">
        {!isRail ? (
          <>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#78716C]">
                TABLES ({datasets.length})
              </span>
              <button
                type="button"
                onClick={() => void refreshDatasets()}
                title="Refresh catalog"
                className="rounded-md p-1 text-[#78716C] transition-colors hover:bg-white hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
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
                    className="h-8 animate-pulse rounded-[10px] bg-[#E7E5E4]/60"
                  />
                ))}
              </div>
            ) : datasets.length === 0 ? (
              <p className="px-2 text-xs leading-relaxed text-[#78716C]">
                No tables loaded yet. Upload a CSV or Parquet file in Data
                Catalog.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {datasets.map((ds) => {
                  const selected = ds.dataset_id === activeDatasetId;
                  return (
                    <li key={ds.dataset_id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDatasetId(ds.dataset_id);
                          closeDrawer?.();
                        }}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5 text-left text-xs transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                          selected
                            ? "bg-[#FEF3C7]/75 font-semibold text-[#B45309]"
                            : "text-[#57534E] hover:bg-white hover:text-[#141210]"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-1.5 w-1.5 shrink-0 rounded-full",
                              healthDotClass(ds.data_health_score)
                            )}
                          />
                          <span className="truncate font-mono">
                            {ds.dataset_id}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums",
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
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            {datasets.slice(0, 8).map((ds) => {
              const selected = ds.dataset_id === activeDatasetId;
              return (
                <button
                  key={ds.dataset_id}
                  type="button"
                  onClick={() => setActiveDatasetId(ds.dataset_id)}
                  title={`${ds.dataset_id} · Health ${Math.round(ds.data_health_score)}/100`}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                    selected
                      ? "border-[#D97706]/40 bg-[#FEF3C7]"
                      : "border-transparent bg-white/60 hover:border-[#E7E5E4] hover:bg-white"
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      healthDotClass(ds.data_health_score)
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Footer */}
      <div
        className={cn(
          "border-t border-[#E7E5E4] py-3",
          isRail ? "flex flex-col items-center gap-2 px-2" : "space-y-2.5 px-3.5"
        )}
      >
        {!isRail ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E7E5E4] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141210]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#059669] shadow-[0_0_0_3px_rgba(5,150,105,0.15)]" />
                Local DuckDB + Parquet
              </span>
              {CLERK_ENABLED && <ClerkWorkspaceUser />}
            </div>

            <div className="flex items-center gap-3 px-0.5 text-[11px] font-medium text-[#78716C]">
              <Link
                href="/privacy"
                onClick={closeDrawer}
                className="inline-flex items-center gap-1 transition-colors hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 rounded"
              >
                <Shield className="h-3 w-3" />
                Privacy
              </Link>
              <span aria-hidden="true" className="text-[#D6D3D1]">
                ·
              </span>
              <Link
                href="/"
                onClick={closeDrawer}
                className="inline-flex items-center gap-1 transition-colors hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 rounded"
              >
                <Home className="h-3 w-3" />
                Home
              </Link>
            </div>
          </>
        ) : (
          <>
            <span
              title="Local DuckDB + Parquet"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7E5E4] bg-white"
            >
              <span className="h-2 w-2 rounded-full bg-[#059669] shadow-[0_0_0_3px_rgba(5,150,105,0.15)]" />
            </span>
            {CLERK_ENABLED && <ClerkWorkspaceUser />}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-white text-[#141210]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-[#E7E5E4] transition-[width] duration-200 md:flex md:flex-col",
          collapsed ? "w-[68px]" : "w-[260px]"
        )}
      >
        {renderSidebarInner(collapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#141210]/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-[#E7E5E4] shadow-2xl">
            {renderSidebarInner(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Slim Context Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#E7E5E4] bg-white/95 px-5 backdrop-blur-md lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E7E5E4] bg-[#F8F7F4] text-[#141210] transition-colors hover:border-[#D6D3D1] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 md:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden items-center gap-1.5 text-xs sm:flex">
              <span className="text-[#78716C]">Workspace</span>
              <span aria-hidden="true" className="text-[#D6D3D1]">
                /
              </span>
              <span className="font-semibold text-[#141210]">
                {sectionTitle}
              </span>
            </div>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-[#E7E5E4] sm:block"
            />

            {activeDataset ? (
              <div className="flex min-w-0 items-center gap-2">
                <select
                  aria-label="Select active dataset"
                  value={activeDataset.dataset_id}
                  onChange={(e) => setActiveDatasetId(e.target.value)}
                  className="max-w-[220px] truncate rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-3 py-1 font-mono text-xs font-medium text-[#141210] transition-colors hover:border-[#D6D3D1] focus:border-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                >
                  {datasets.map((ds) => (
                    <option key={ds.dataset_id} value={ds.dataset_id}>
                      {ds.dataset_id}
                    </option>
                  ))}
                </select>
                <span className="hidden font-mono text-[11px] text-[#78716C] tabular-nums xl:inline">
                  v{activeDataset.current_version ?? 1} ·{" "}
                  {activeDataset.total_rows.toLocaleString()} rows ×{" "}
                  {activeDataset.total_cols} cols
                </span>
                <span
                  className={cn(
                    "hidden rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums md:inline-flex",
                    healthTone(activeDataset.data_health_score)
                  )}
                >
                  Health {Math.round(activeDataset.data_health_score)}/100
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#78716C]">No table selected</span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#059669] lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669] shadow-[0_0_0_3px_rgba(5,150,105,0.15)]" />
              Read-Only DuckDB
            </span>

            {activeDataset && (
              <Link
                href={isStudio ? "/audit" : "/studio"}
                className="rounded-full border border-[#D6D3D1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141210] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
              >
                {isStudio ? "Inspect Quality" : "Ask Table"}
              </Link>
            )}

            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-3 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#D6D3D1] hover:bg-white hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 sm:inline-flex"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Homepage</span>
            </Link>

            {CLERK_ENABLED && (
              <div className="md:hidden">
                <ClerkWorkspaceUser />
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-white px-5 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
