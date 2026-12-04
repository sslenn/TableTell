"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  KeyRound,
  MessageSquareCode,
  Send,
  Square,
  Table2,
  Terminal,
  Wrench,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  getStoredApiKey,
  setStoredApiKey,
  streamChatAnalysis,
  subscribeStoredApiKey,
  type ChatResponsePayload,
} from "@/lib/chatStream";
import { MarkdownBlock } from "@/components/studio/MarkdownBlock";
import { ResultChart } from "@/components/studio/ResultChart";
import { cn } from "@/lib/utils";

interface StudioEntry {
  id: string;
  query: string;
  payload: ChatResponsePayload;
}

const STARTER_PROMPTS = [
  "Summarize the top 5 categories by record count",
  "Show key averages and totals across the main segments",
  "Which groups have the highest and lowest values?",
];

export function StudioView() {
  const { activeDatasetId, datasets } = useWorkspace();

  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<StudioEntry[]>([]);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  // Streaming state scoped to the active dataset
  const [streamState, setStreamState] = useState<{
    datasetId: string | null;
    active: boolean;
    statusText: string;
    liveSql: string | null;
    error: string | null;
  }>({
    datasetId: null,
    active: false,
    statusText: "",
    liveSql: null,
    error: null,
  });
  const abortRef = useRef<AbortController | null>(null);

  // Inline BYOK Gemini API key controls (hydrated via useSyncExternalStore)
  const storedKey = useSyncExternalStore(
    subscribeStoredApiKey,
    getStoredApiKey,
    () => ""
  );
  const hasCustomKey = Boolean(storedKey);
  const [keyOpen, setKeyOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, [activeDatasetId]);

  const isSameDatasetStream = streamState.datasetId === activeDatasetId;
  const isStreaming = isSameDatasetStream && streamState.active;
  const statusText = isSameDatasetStream ? streamState.statusText : "";
  const liveSql = isSameDatasetStream ? streamState.liveSql : null;
  const streamError = isSameDatasetStream ? streamState.error : null;

  const selectedEntry =
    entries.find((e) => e.id === selectedEntryId) ??
    entries[entries.length - 1] ??
    null;

  const handleRun = async (promptText?: string) => {
    const q = (promptText ?? query).trim();
    if (!q || !activeDatasetId || isStreaming) return;

    const targetDatasetId = activeDatasetId;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreamState({
      datasetId: targetDatasetId,
      active: true,
      statusText: "Analyzing schema & generating DuckDB SQL…",
      liveSql: null,
      error: null,
    });
    if (!promptText) setQuery("");

    await streamChatAnalysis(
      { datasetId: targetDatasetId, query: q },
      {
        onStatus: (_step, msg) =>
          setStreamState((prev) => ({ ...prev, statusText: msg })),
        onSql: (sql) => setStreamState((prev) => ({ ...prev, liveSql: sql })),
        onSelfHeal: (msg, repairedSql) => {
          setStreamState((prev) => ({
            ...prev,
            statusText: msg,
            liveSql: repairedSql || prev.liveSql,
          }));
        },
        onComplete: (payload) => {
          const entry: StudioEntry = {
            id: `msg_${Date.now()}`,
            query: q,
            payload,
          };
          setEntries((prev) => [...prev, entry]);
          setSelectedEntryId(entry.id);
          setStreamState((prev) => ({
            ...prev,
            active: false,
            statusText: "",
          }));
        },
        onError: (msg) => {
          setStreamState((prev) => ({
            ...prev,
            active: false,
            statusText: "",
            error: msg,
          }));
        },
      },
      controller.signal
    );
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStreamState((prev) => ({
      ...prev,
      active: false,
      statusText: "",
    }));
  };

  const handleSaveKey = () => {
    setStoredApiKey(apiKeyInput);
    setKeyOpen(false);
  };

  const handleCopySql = async (sql: string) => {
    await navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    window.setTimeout(() => setCopiedSql(false), 1800);
  };

  if (!activeDatasetId && datasets.length === 0) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-line bg-canvas p-10 text-center">
        <MessageSquareCode className="mx-auto h-8 w-8 text-ink-muted" />
        <h1 className="mt-3 text-lg font-semibold text-ink">
          Select a dataset before querying
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Upload or pick a Parquet table in Data Catalog first so DuckDB has a
          schema to query.
        </p>
        <Link
          href="/datasets"
          className="mt-5 inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
        >
          Go to Data Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Ask &amp; Analyze
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Query{" "}
            <span className="font-mono font-medium text-ink">
              {activeDatasetId}
            </span>{" "}
            in plain language with read-only DuckDB SQL and full result
            inspection.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!keyOpen) setApiKeyInput(storedKey);
            setKeyOpen((v) => !v);
          }}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer",
            hasCustomKey
              ? "border-emerald-200 bg-verified-soft text-verified"
              : "border-line bg-canvas text-ink-secondary hover:text-ink hover:bg-subtle"
          )}
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>{hasCustomKey ? "Custom Gemini key active" : "Set Gemini API key"}</span>
        </button>
      </div>

      {/* Inline BYOK Gemini Key Bar */}
      {keyOpen && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-subtle p-3.5">
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Paste your Google AI Studio Gemini API key (AIza...)"
            className="min-w-[260px] flex-1 rounded-lg border border-line bg-canvas px-3 py-1.5 font-mono text-xs text-ink focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/25"
          />
          <button
            type="button"
            onClick={handleSaveKey}
            className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
          >
            Save key
          </button>
          {hasCustomKey && (
            <button
              type="button"
              onClick={() => {
                setApiKeyInput("");
                setStoredApiKey("");
                setKeyOpen(false);
              }}
              className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink-secondary transition-colors hover:border-line-strong hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Split Workspace: Conversation + Chart (left) | SQL + Raw Rows Inspector (right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Prompt + Results */}
        <div className="space-y-5 lg:col-span-7">
          {/* Prompt Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleRun();
            }}
            className="rounded-xl border border-line bg-canvas p-3 transition-colors focus-within:border-signal/60 focus-within:ring-2 focus-within:ring-signal/15"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Ask a question about ${activeDatasetId ?? "this table"}…`}
                disabled={isStreaming}
                className="flex-1 bg-transparent px-2 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-60"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Run
                </button>
              )}
            </div>

            {entries.length === 0 && !isStreaming && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void handleRun(p)}
                    className="rounded-full border border-line bg-subtle px-3 py-1 text-xs text-ink-secondary transition-colors hover:border-signal/40 hover:bg-accent-soft/30 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Live Streaming Status */}
          {isStreaming && (
            <div className="rounded-xl border border-signal/30 bg-accent-soft/45 p-4 text-xs">
              <div className="flex items-center gap-2 font-medium text-signal-strong">
                <span className="h-2 w-2 rounded-full bg-signal animate-pulse" />
                <span>{statusText || "Running analysis…"}</span>
              </div>
              {liveSql && (
                <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 font-mono text-[11px] text-stone-200">
                  <code>{liveSql}</code>
                </pre>
              )}
            </div>
          )}

          {/* Error Banner */}
          {streamError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <div className="font-medium">Query could not complete</div>
                <p className="text-xs leading-relaxed text-red-700">
                  {streamError}
                </p>
              </div>
            </div>
          )}

          {/* Answer Feed */}
          {entries.length === 0 && !isStreaming && !streamError ? (
            <div className="rounded-xl border border-dashed border-line-strong bg-subtle/40 px-6 py-12 text-center">
              <p className="text-sm font-medium text-ink">
                Ask any analytical question in plain English
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Generated DuckDB SQL and exact result rows appear in the
                inspector on the right.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {[...entries].reverse().map((entry) => {
                const isSelected = selectedEntry?.id === entry.id;
                const { payload } = entry;
                return (
                  <article
                    key={entry.id}
                    onClick={() => setSelectedEntryId(entry.id)}
                    className={cn(
                      "cursor-pointer space-y-4 rounded-xl border bg-canvas p-5 transition-colors",
                      isSelected
                        ? "border-signal/50 ring-1 ring-signal/20"
                        : "border-line hover:border-line-strong"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-ink">
                        {entry.query}
                      </h2>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted tabular-nums">
                        {payload.self_healed && (
                          <span className="inline-flex items-center gap-1 rounded bg-accent-soft/70 px-1.5 py-0.5 text-signal-strong">
                            <Wrench className="h-3 w-3" />
                            self-healed
                          </span>
                        )}
                        <span>{payload.table.row_count.toLocaleString()} rows</span>
                        <span>· {Math.round(payload.table.duration_ms)}ms</span>
                      </div>
                    </div>

                    {payload.summary && (
                      <MarkdownBlock content={payload.summary} />
                    )}

                    <ResultChart table={payload.table} />
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: SQL & Raw Result Table Inspector */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-line bg-canvas">
            <div className="flex items-center justify-between border-b border-line bg-subtle px-4 py-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Terminal className="h-3.5 w-3.5 text-signal" />
                Executed DuckDB SQL
              </span>
              {selectedEntry?.payload.sql && (
                <button
                  type="button"
                  onClick={() => void handleCopySql(selectedEntry.payload.sql!)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-ink-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                >
                  {copiedSql ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-verified" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              )}
            </div>

            {selectedEntry?.payload.sql ? (
              <pre className="overflow-x-auto bg-ink p-4 font-mono text-xs leading-relaxed text-stone-200">
                <code>{selectedEntry.payload.sql}</code>
              </pre>
            ) : (
              <div className="p-4 text-xs text-ink-muted">
                Run a question to inspect the generated read-only SQL query.
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-canvas">
            <div className="flex items-center justify-between border-b border-line bg-subtle px-4 py-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Table2 className="h-3.5 w-3.5 text-signal" />
                Result rows
              </span>
              {selectedEntry && (
                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                  {selectedEntry.payload.table.row_count.toLocaleString()} rows
                </span>
              )}
            </div>

            {selectedEntry && selectedEntry.payload.table.columns.length > 0 ? (
              <div className="max-h-96 overflow-auto">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="sticky top-0 bg-subtle">
                    <tr className="border-b border-line text-[11px] text-ink-muted">
                      {selectedEntry.payload.table.columns.map((col) => (
                        <th
                          key={col}
                          className="whitespace-nowrap px-3.5 py-2 font-medium"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {selectedEntry.payload.table.rows.slice(0, 100).map((row, i) => (
                      <tr key={i} className="hover:bg-subtle/40">
                        {selectedEntry.payload.table.columns.map((col) => {
                          const v = row[col];
                          return (
                            <td
                              key={col}
                              className="max-w-[180px] truncate whitespace-nowrap px-3.5 py-2 text-ink-secondary tabular-nums"
                            >
                              {v === null || v === undefined ? (
                                <span className="text-ink-muted/60">null</span>
                              ) : (
                                String(v)
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 text-xs text-ink-muted">
                Query result rows will appear here.
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
