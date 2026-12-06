"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  importFromHubStream,
  peekHuggingFaceHealth,
  searchHubDatasets,
} from "@/lib/api";
import type {
  HubDatasetItem,
  HubHealthPeek,
  HubImportProgressEvent,
} from "@/types/dataset";
import { cn } from "@/lib/utils";

type HubProviderTab = "huggingface" | "kaggle" | "url";

const KAGGLE_USER_KEY = "tabletell_kaggle_username";
const KAGGLE_TOKEN_KEY = "tabletell_kaggle_key";

const QUICK_HF_TAGS = ["imdb", "survey", "healthcare", "education", "finance", "news"];

interface HubBrowserPanelProps {
  onImported: (datasetId: string) => Promise<void>;
}

function formatBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function HubBrowserPanel({ onImported }: HubBrowserPanelProps) {
  const [provider, setProvider] = useState<HubProviderTab>("huggingface");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<HubDatasetItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Kaggle BYOK (stored only in browser localStorage, sent per-request via headers)
  const [kaggleUser, setKaggleUser] = useState("");
  const [kaggleKey, setKaggleKey] = useState("");
  const [showKaggleDrawer, setShowKaggleDrawer] = useState(false);

  // Direct URL state
  const [directUrl, setDirectUrl] = useState("");

  // 2-second Quick Health Peek cache per HF repo_id
  const [peekingId, setPeekingId] = useState<string | null>(null);
  const [peeks, setPeeks] = useState<Record<string, HubHealthPeek>>({});
  const [peekErrors, setPeekErrors] = useState<Record<string, string>>({});

  // Live SSE import progress state
  const [importingId, setImportingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<HubImportProgressEvent | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [lastImportedId, setLastImportedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      setKaggleUser(window.localStorage.getItem(KAGGLE_USER_KEY) || "");
      setKaggleKey(window.localStorage.getItem(KAGGLE_TOKEN_KEY) || "");
    } catch {
      // ignore SSR / storage restrictions
    }
  }, []);

  const runSearch = async (targetProvider: HubProviderTab, q: string) => {
    if (targetProvider === "url") return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await searchHubDatasets(targetProvider, q, {
        limit: 18,
        kaggleUsername: kaggleUser,
        kaggleKey: kaggleKey,
      });
      setItems(res);
    } catch (err) {
      setItems([]);
      setSearchError(
        err instanceof Error ? err.message : "Could not search external hub."
      );
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (provider === "huggingface") {
      void runSearch("huggingface", "");
    } else if (provider === "kaggle") {
      if (kaggleUser && kaggleKey) {
        void runSearch("kaggle", "");
      } else {
        setItems([]);
        setShowKaggleDrawer(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]);

  const handleSaveKaggleCreds = () => {
    try {
      window.localStorage.setItem(KAGGLE_USER_KEY, kaggleUser.trim());
      window.localStorage.setItem(KAGGLE_TOKEN_KEY, kaggleKey.trim());
    } catch {
      // ignore
    }
    setShowKaggleDrawer(false);
    if (kaggleUser.trim() && kaggleKey.trim()) {
      void runSearch("kaggle", query);
    }
  };

  const handlePeek = async (repoId: string) => {
    setPeekingId(repoId);
    setPeekErrors((prev) => {
      const next = { ...prev };
      delete next[repoId];
      return next;
    });
    try {
      const data = await peekHuggingFaceHealth(repoId);
      setPeeks((prev) => ({ ...prev, [repoId]: data }));
    } catch (err) {
      setPeekErrors((prev) => ({
        ...prev,
        [repoId]: err instanceof Error ? err.message : "Preview unavailable.",
      }));
    } finally {
      setPeekingId(null);
    }
  };

  const handleImport = async (
    targetProvider: HubProviderTab,
    sourceIdOrUrl: string
  ) => {
    setImportingId(sourceIdOrUrl);
    setImportError(null);
    setLastImportedId(null);
    setProgress({
      stage: "fetching",
      progress_pct: 5,
      message: "Connecting to remote data hub…",
    });

    try {
      const finalEvent = await importFromHubStream(
        targetProvider === "url"
          ? { provider: "url", url: sourceIdOrUrl }
          : { provider: targetProvider, source_id: sourceIdOrUrl },
        (ev) => setProgress(ev),
        targetProvider === "kaggle"
          ? { username: kaggleUser.trim(), key: kaggleKey.trim() }
          : undefined
      );
      if (finalEvent.dataset_id) {
        setLastImportedId(finalEvent.dataset_id);
        await onImported(finalEvent.dataset_id);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Hub import failed.");
      setProgress(null);
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Provider Sub-Tabs Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#CBD5E1] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["huggingface", "Hugging Face (Zero-Auth)", Sparkles],
              ["kaggle", "Kaggle (BYOK)", Database],
              ["url", "Direct URL / GitHub", Link2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setProvider(id);
                setSearchError(null);
                setImportError(null);
              }}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                provider === id
                  ? "bg-[#0F172A] text-white"
                  : "border border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:border-[#94A3B8] hover:text-[#0F172A]"
              )}
            >
              <Icon
                className={cn(
                  "h-3.5 w-3.5",
                  provider === id ? "text-[#F59E0B]" : "text-[#475569]"
                )}
              />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-mono text-[11px] font-medium text-[#475569]">
          Cap: 100k rows / 100 MB · 7-day cache
        </span>
      </div>

      {/* Live SSE Import Progress Bar */}
      {progress && (
        <div className="rounded-xl border border-[#D97706]/40 bg-[#FFFBEB] p-4">
          <div className="flex items-center justify-between gap-3 text-xs font-semibold text-[#0F172A]">
            <div className="flex items-center gap-2">
              {progress.stage === "ready" ? (
                <CheckCircle2 className="h-4 w-4 text-[#047857]" />
              ) : (
                <Loader2 className="h-4 w-4 animate-spin text-[#D97706]" />
              )}
              <span>{progress.message}</span>
            </div>
            <span className="font-mono font-semibold text-[#334155]">
              {progress.progress_pct ?? 0}%
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#FDE68A]/70">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                progress.stage === "ready" ? "bg-[#059669]" : "bg-[#D97706]"
              )}
              style={{ width: `${Math.min(100, progress.progress_pct ?? 10)}%` }}
            />
          </div>
          {lastImportedId && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-white px-2 py-0.5 font-mono font-semibold text-[#0F172A] border border-[#CBD5E1]">
                {lastImportedId}
              </span>
              <Link
                href="/audit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1E293B]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>Open Data Quality Audit</span>
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-1.5 font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <span>Ask &amp; Analyze</span>
              </Link>
            </div>
          )}
        </div>
      )}

      {(searchError || importError) && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{importError || searchError}</span>
        </div>
      )}

      {/* Direct URL / GitHub Mode */}
      {provider === "url" ? (
        <div className="rounded-xl border border-[#CBD5E1] bg-white p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-[#F59E0B]">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Fetch Any Public HTTPS Dataset or GitHub File
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-[#334155]">
                Supports CSV, TSV, JSON, JSONL/NDJSON, Parquet, Excel, XML, and
                Log files. GitHub blob links are auto-converted to raw downloads
                with per-hop SSRF protection (HTTPS only, 100 MB cap).
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (directUrl.trim()) void handleImport("url", directUrl.trim());
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="url"
              required
              value={directUrl}
              onChange={(e) => setDirectUrl(e.target.value)}
              placeholder="https://github.com/org/repo/blob/main/data.jsonl or https://.../dataset.csv"
              className="flex-1 rounded-lg border border-[#94A3B8] bg-white px-4 py-2.5 font-mono text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-[#D97706]/20"
            />
            <button
              type="submit"
              disabled={importingId !== null || !directUrl.trim()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>{importingId ? "Fetching…" : "Fetch & Audit"}</span>
            </button>
          </form>
        </div>
      ) : (
        <>
          {/* Kaggle BYOK Credentials Drawer */}
          {provider === "kaggle" && (
            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                  <KeyRound className="h-4 w-4 text-[#D97706]" />
                  <span>
                    Kaggle BYOK Credentials{" "}
                    {kaggleUser && kaggleKey ? (
                      <span className="ml-1 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                        Connected as {kaggleUser}
                      </span>
                    ) : (
                      <span className="ml-1 text-[#475569]">(Not set)</span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKaggleDrawer((s) => !s)}
                  className="cursor-pointer text-xs font-semibold text-[#B45309] hover:underline"
                >
                  {showKaggleDrawer ? "Hide" : "Configure Key"}
                </button>
              </div>

              {showKaggleDrawer && (
                <div className="mt-3 space-y-2.5 border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs text-[#334155]">
                    Your Kaggle username &amp; API key stay in your browser
                    localStorage and are sent per-request via headers —
                    TableTell never stores your credentials on the server.
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={kaggleUser}
                      onChange={(e) => setKaggleUser(e.target.value)}
                      placeholder="Kaggle Username"
                      className="rounded-lg border border-[#94A3B8] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#D97706] focus:outline-none"
                    />
                    <input
                      type="password"
                      value={kaggleKey}
                      onChange={(e) => setKaggleKey(e.target.value)}
                      placeholder="Kaggle API Key"
                      className="rounded-lg border border-[#94A3B8] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#D97706] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveKaggleCreds}
                      className="cursor-pointer rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
                    >
                      Save &amp; Browse Kaggle
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* High-Contrast Search Bar + Quick Topics */}
          <div className="space-y-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch(provider, query);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    provider === "huggingface"
                      ? "Search Hugging Face datasets (e.g. imdb, survey, healthcare, finance)…"
                      : "Search Kaggle datasets (e.g. titanic, housing, education)…"
                  }
                  className="w-full rounded-lg border border-[#94A3B8] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-[#D97706]/20"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="cursor-pointer rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
              >
                {searching ? "Searching…" : "Search"}
              </button>
            </form>

            {provider === "huggingface" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-[#475569]">
                  Quick topics:
                </span>
                {QUICK_HF_TAGS.map((tag) => {
                  const isActive = query.trim().toLowerCase() === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setQuery(tag);
                        void runSearch("huggingface", tag);
                      }}
                      className={cn(
                        "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        isActive
                          ? "border-[#D97706] bg-[#FFFBEB] font-semibold text-[#B45309]"
                          : "border-[#CBD5E1] bg-white text-[#1E293B] hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309]"
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Results Grid */}
          {searching ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-xl border border-[#CBD5E1] bg-white"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-[#CBD5E1] bg-white p-8 text-center text-xs font-medium text-[#475569]">
              {provider === "kaggle" && (!kaggleUser || !kaggleKey)
                ? "Enter your Kaggle Username & API Key above to browse Kaggle datasets."
                : "No datasets matched your search. Try another keyword."}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const peek = peeks[item.id];
                const pErr = peekErrors[item.id];
                const isImporting = importingId === item.id;
                const isPeeking = peekingId === item.id;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#94A3B8]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="truncate text-[14.5px] font-semibold text-[#0F172A]">
                            {item.title}
                          </h4>
                          <span className="mt-1 inline-block max-w-full truncate rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#334155]">
                            {item.id}
                          </span>
                        </div>
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded p-1 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                          title="Open on external hub"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>

                      {item.description && (
                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#334155]">
                          {item.description}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#475569]">
                        <span>
                          ↓{" "}
                          <strong className="font-semibold text-[#0F172A]">
                            {item.downloads.toLocaleString()}
                          </strong>
                        </span>
                        <span>
                          ♥{" "}
                          <strong className="font-semibold text-[#0F172A]">
                            {item.likes.toLocaleString()}
                          </strong>
                        </span>
                        {typeof item.size_bytes === "number" &&
                          item.size_bytes > 0 && (
                            <span
                              className={cn(
                                item.over_limit
                                  ? "rounded border border-[#FECACA] bg-[#FEF2F2] px-1.5 py-0.5 font-semibold text-[#B91C1C]"
                                  : "font-medium text-[#334155]"
                              )}
                            >
                              {formatBytes(item.size_bytes)}
                              {item.over_limit ? " (>100MB)" : ""}
                            </span>
                          )}
                      </div>

                      {/* 2-Second Quick Health Peek Result */}
                      {peek && (
                        <div className="mt-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5 text-[11px] space-y-1">
                          <div className="flex items-center justify-between font-semibold">
                            <span className="text-[#0F172A]">
                              Quick Health Peek ({peek.sample_rows_analyzed}r)
                            </span>
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 font-mono",
                                peek.estimated_health_score >= 85
                                  ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                                  : peek.estimated_health_score >= 65
                                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                                    : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                              )}
                            >
                              {peek.estimated_health_score}/100
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px] text-[#334155]">
                            <span>{peek.num_rows_total.toLocaleString()} rows</span>
                            <span>· {peek.col_count} cols</span>
                            <span>· {peek.avg_null_pct}% nulls</span>
                            {peek.pii_hits > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-[#B91C1C]">
                                <ShieldAlert className="h-3 w-3" />
                                {peek.pii_hits} PII
                              </span>
                            )}
                            {peek.html_noise_hits > 0 && (
                              <span className="font-semibold text-[#B45309]">
                                · {peek.html_noise_hits} HTML
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      {pErr && (
                        <p className="mt-2 text-[11px] font-medium text-[#B45309]">
                          {pErr}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-[#E2E8F0] pt-3">
                      {item.provider === "huggingface" && (
                        <button
                          type="button"
                          disabled={isPeeking || isImporting || item.gated}
                          onClick={() => void handlePeek(item.id)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#D97706]" />
                          <span>{isPeeking ? "Peeking…" : "Health Peek"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={
                          isImporting ||
                          importingId !== null ||
                          Boolean(item.over_limit) ||
                          Boolean(item.gated)
                        }
                        onClick={() => void handleImport(item.provider, item.id)}
                        className={cn(
                          "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed",
                          item.gated || item.over_limit
                            ? "border border-[#CBD5E1] bg-[#E2E8F0] text-[#475569]"
                            : "bg-[#0F172A] text-white hover:bg-[#1E293B] disabled:opacity-60"
                        )}
                      >
                        <Download
                          className={cn(
                            "h-3.5 w-3.5",
                            item.gated || item.over_limit
                              ? "text-[#64748B]"
                              : "text-[#F59E0B]"
                          )}
                        />
                        <span>
                          {item.gated
                            ? "Gated"
                            : item.over_limit
                              ? "Over 100 MB"
                              : isImporting
                                ? "Importing…"
                                : "Import & Audit"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
