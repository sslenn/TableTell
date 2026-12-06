"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Search,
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

function ClerkWorkspaceGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.replace("/sign-in");
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded || !isSignedIn) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] text-sm font-medium text-[#475569]">
        {!isLoaded ? "Verifying session…" : "Redirecting to sign in…"}
      </div>
    );
  }

  return <>{children}</>;
}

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

function healthToneDark(score: number) {
  if (score >= 85) return "text-[#34D399] bg-[#064E3B]/70";
  if (score >= 65) return "text-[#FBBF24] bg-[#78350F]/60";
  return "text-[#FCA5A5] bg-[#7F1D1D]/70";
}

function healthToneLight(score: number) {
  if (score >= 85) return "text-[#047857] bg-[#ECFDF5] border-[#A7F3D0]";
  if (score >= 65) return "text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]";
  return "text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]";
}

function healthDotClass(score: number) {
  if (score >= 85) return "bg-[#10B981]";
  if (score >= 65) return "bg-[#F59E0B]";
  return "bg-[#EF4444]";
}

function getSectionTitle(pathname: string) {
  if (pathname.startsWith("/audit") || pathname.startsWith("/quality")) {
    return "Data Quality";
  }
  if (pathname.startsWith("/studio")) return "Ask & Analyze";
  return "Data Catalog";
}

export function WorkspaceShell({
  children,
  clerkEnabled = false,
}: {
  children: ReactNode;
  clerkEnabled?: boolean;
}) {
  const isClerkEnabled = clerkEnabled || CLERK_ENABLED;
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tableFilter, setTableFilter] = useState("");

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

  const filteredDatasets = tableFilter.trim()
    ? datasets.filter((d) =>
        d.dataset_id.toLowerCase().includes(tableFilter.trim().toLowerCase())
      )
    : datasets;

  const renderSidebarInner = (isRail: boolean, closeDrawer?: () => void) => (
    <div className="flex h-full flex-col bg-[#0F172A] text-[#E2E8F0]">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-[#1E293B]",
          isRail ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link
          href="/"
          onClick={closeDrawer}
          className="flex items-center gap-2.5 rounded-lg text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          title="TableTell Home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#334155] bg-[#1E293B]">
            <TableTellMark size={19} dark />
          </span>
          {!isRail && (
            <TableTellWordmark className="text-[16px] text-white" />
          )}
        </Link>

        {closeDrawer ? (
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close workspace navigation"
            className="cursor-pointer rounded-md p-1.5 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : !isRail ? (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="cursor-pointer rounded-md p-1.5 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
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
            className="cursor-pointer rounded-md p-1.5 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary Action */}
      <div className={cn("pt-3.5", isRail ? "px-2.5" : "px-3")}>
        <Link
          href="/studio"
          onClick={closeDrawer}
          title="New Analysis"
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg bg-[#D97706] text-xs font-semibold text-white transition-colors hover:bg-[#B45309] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]",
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
        className={cn("py-3.5", isRail ? "px-2" : "px-2.5")}
      >
        {!isRail && (
          <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#94A3B8]">
            Workspace
          </div>
        )}
        <div className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href ||
              pathname.startsWith(`${href}/`) ||
              (href === "/audit" && pathname.startsWith("/quality"));
            return (
              <Link
                key={href}
                href={href}
                onClick={closeDrawer}
                title={isRail ? label : undefined}
                className={cn(
                  "flex items-center rounded-lg text-[13px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]",
                  isRail
                    ? "mx-auto h-9 w-9 justify-center p-0"
                    : "gap-2.5 px-3 py-2",
                  active
                    ? "bg-[#1E293B] font-semibold text-white"
                    : "font-medium text-[#94A3B8] hover:bg-[#1E293B]/60 hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#F59E0B]" : "text-[#64748B]"
                  )}
                />
                {!isRail && <span>{label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Tables / Sources List */}
      <div className="flex flex-1 flex-col overflow-hidden border-t border-[#1E293B] px-2.5 py-3">
        {!isRail ? (
          <>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-[11px] font-medium text-[#94A3B8]">
                Tables ({datasets.length})
              </span>
              <button
                type="button"
                onClick={() => void refreshDatasets()}
                title="Refresh catalog"
                className="cursor-pointer rounded-md p-1 text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                />
              </button>
            </div>

            {datasets.length > 5 && (
              <div className="relative mb-2 px-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  placeholder="Filter tables..."
                  aria-label="Filter tables"
                  className="w-full rounded-md border border-[#1E293B] bg-[#0B1120] py-1.5 pl-8 pr-2.5 text-xs text-[#E2E8F0] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-0.5">
              {loading && datasets.length === 0 ? (
                <div className="space-y-1.5 px-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-8 animate-pulse rounded-md bg-[#1E293B]"
                    />
                  ))}
                </div>
              ) : filteredDatasets.length === 0 ? (
                <p className="px-2 text-xs leading-relaxed text-[#94A3B8]">
                  {datasets.length === 0
                    ? "No tables loaded yet. Upload a file or import from Open Hubs in Data Catalog."
                    : "No tables match your filter."}
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {filteredDatasets.map((ds) => {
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
                            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]",
                            selected
                              ? "bg-[#D97706]/20 font-semibold text-white ring-1 ring-[#F59E0B]/40"
                              : "text-[#CBD5E1] hover:bg-[#1E293B] hover:text-white"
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
                            <span className="truncate font-mono text-[11.5px]">
                              {ds.dataset_id}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums",
                              healthToneDark(ds.data_health_score)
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
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 overflow-y-auto">
            {datasets.slice(0, 8).map((ds) => {
              const selected = ds.dataset_id === activeDatasetId;
              return (
                <button
                  key={ds.dataset_id}
                  type="button"
                  onClick={() => setActiveDatasetId(ds.dataset_id)}
                  title={`${ds.dataset_id} (Health ${Math.round(ds.data_health_score)}/100)`}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]",
                    selected
                      ? "border-[#F59E0B] bg-[#D97706]/25"
                      : "border-transparent bg-[#1E293B]/60 hover:border-[#334155] hover:bg-[#1E293B]"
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
          "border-t border-[#1E293B] py-3",
          isRail
            ? "flex flex-col items-center gap-2 px-2"
            : "space-y-2.5 px-3.5"
        )}
      >
        {!isRail ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-md border border-[#1E293B] bg-[#0B1120] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                DuckDB + Parquet
              </span>
              {isClerkEnabled && <ClerkWorkspaceUser />}
            </div>

            <div className="flex items-center gap-3 px-0.5 text-[11px] font-medium text-[#94A3B8]">
              <Link
                href="/privacy"
                onClick={closeDrawer}
                className="inline-flex items-center gap-1 rounded transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                <Shield className="h-3 w-3" />
                Privacy
              </Link>
              <Link
                href="/"
                onClick={closeDrawer}
                className="inline-flex items-center gap-1 rounded transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                <Home className="h-3 w-3" />
                Home
              </Link>
            </div>
          </>
        ) : (
          <>
            <span
              title="DuckDB + Parquet"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1E293B] bg-[#0B1120]"
            >
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            {isClerkEnabled && <ClerkWorkspaceUser />}
          </>
        )}
      </div>
    </div>
  );

  const workspaceBody = (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-[#1E293B] transition-[width] duration-200 md:flex md:flex-col",
          collapsed ? "w-[68px]" : "w-[264px]"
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
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-[#1E293B] shadow-2xl">
            {renderSidebarInner(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* High-Contrast Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace navigation"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden items-center gap-1.5 text-xs sm:flex">
              <span className="text-[#64748B]">Workspace</span>
              <span aria-hidden="true" className="text-[#CBD5E1]">
                /
              </span>
              <span className="font-semibold text-[#0F172A]">
                {sectionTitle}
              </span>
            </div>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-[#E2E8F0] sm:block"
            />

            {activeDataset ? (
              <div className="flex min-w-0 items-center gap-2.5">
                <select
                  aria-label="Select active dataset"
                  value={activeDataset.dataset_id}
                  onChange={(e) => setActiveDatasetId(e.target.value)}
                  className="max-w-[230px] truncate rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs font-medium text-[#0F172A] transition-colors hover:border-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30"
                >
                  {datasets.map((ds) => (
                    <option key={ds.dataset_id} value={ds.dataset_id}>
                      {ds.dataset_id}
                    </option>
                  ))}
                </select>
                <span className="hidden font-mono text-[11px] text-[#475569] tabular-nums xl:inline">
                  v{activeDataset.current_version ?? 1} ·{" "}
                  {activeDataset.total_rows.toLocaleString()} rows ×{" "}
                  {activeDataset.total_cols} cols
                </span>
                <span
                  className={cn(
                    "hidden rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums md:inline-flex",
                    healthToneLight(activeDataset.data_health_score)
                  )}
                >
                  Health {Math.round(activeDataset.data_health_score)}/100
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#64748B]">No table selected</span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Read-Only DuckDB
            </span>

            {activeDataset && (
              <Link
                href={isStudio ? "/audit" : "/studio"}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
              >
                {isStudio ? "Inspect Quality" : "Ask Table"}
              </Link>
            )}

            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#CBD5E1] hover:bg-white hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:inline-flex"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Homepage</span>
            </Link>

            {isClerkEnabled && (
              <div className="md:hidden">
                <ClerkWorkspaceUser />
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-[#F8FAFC] px-5 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );

  if (isClerkEnabled) {
    return <ClerkWorkspaceGate>{workspaceBody}</ClerkWorkspaceGate>;
  }

  return workspaceBody;
}
