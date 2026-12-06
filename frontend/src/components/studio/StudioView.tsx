"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  KeyRound,
  MessageSquareCode,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  ShieldCheck,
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

type AnswerTab = "summary" | "table" | "sql";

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
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [cardTabs, setCardTabs] = useState<Record<string, AnswerTab>>({});

  // Streaming state scoped to the active dataset
  const [streamState, setStreamState] = useState<{
    datasetId: string | null;
    active: boolean;
    activeQuery: string;
    statusText: string;
    liveSql: string | null;
    error: string | null;
  }>({
    datasetId: null,
    active: false,
    activeQuery: "",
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
  const activeQuery = isSameDatasetStream ? streamState.activeQuery : "";
  const statusText = isSameDatasetStream ? streamState.statusText : "";
  const liveSql = isSameDatasetStream ? streamState.liveSql : null;
  const streamError = isSameDatasetStream ? streamState.error : null;

  const selectedEntry =
    entries.find((e) => e.id === selectedEntryId) ??
    entries[entries.length - 1] ??
    null;

  const hasThreadActivity =
    entries.length > 0 || isStreaming || Boolean(streamError);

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
      activeQuery: q,
      statusText: "Matching schema & synthesizing DuckDB SQL…",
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
    try {
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      // Clipboard API may be unavailable
    }
  };

  const toggleKeyBar = () => {
    if (!keyOpen) setApiKeyInput(storedKey);
    setKeyOpen((v) => !v);
  };

  const getCardTab = (id: string): AnswerTab => cardTabs[id] ?? "summary";
  const setCardTab = (id: string, tab: AnswerTab) =>
    setCardTabs((prev) => ({ ...prev, [id]: tab }));

  if (!activeDatasetId && datasets.length === 0) {
    return (
      <div className="mx-auto max-w-4xl rounded-[20px] border border-[#E7E5E4] bg-white p-10 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-[#F59E0B]">
          <MessageSquareCode className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#141210]">
          Select a dataset before querying
        </h1>
        <p className="mt-1.5 text-sm text-[#57534E]">
          Upload or pick a Parquet table in Data Catalog first so DuckDB has a
          verified schema to query.
        </p>
        <Link
          href="/datasets"
          className="mt-5 inline-flex items-center rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
        >
          Go to Data Catalog
        </Link>
      </div>
    );
  }

  const renderByokBar = () =>
    keyOpen && (
      <div className="flex flex-wrap items-center gap-2.5 rounded-[16px] border border-[#E7E5E4] bg-[#F8F7F4] p-3.5 text-left">
        <input
          type="password"
          value={apiKeyInput}
          onChange={(e) => setApiKeyInput(e.target.value)}
          placeholder="Paste your Google AI Studio Gemini API key (AIza...)"
          className="min-w-[240px] flex-1 rounded-[12px] border border-[#E7E5E4] bg-white px-3.5 py-2 font-mono text-xs text-[#141210] placeholder:text-[#78716C] focus:border-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
        />
        <button
          type="button"
          onClick={handleSaveKey}
          className="cursor-pointer rounded-full bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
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
            className="cursor-pointer rounded-full border border-[#D6D3D1] bg-white px-3.5 py-2 text-xs font-medium text-[#57534E] transition-colors hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
          >
            Clear
          </button>
        )}
      </div>
    );

  // Empty State: Centered AgenticBI Prompt Canvas
  if (!hasThreadActivity) {
    return (
      <div className="mx-auto max-w-[760px] py-10 text-center sm:py-16">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
          ASK &amp; ANALYZE
        </p>

        <h1 className="mt-3 text-[clamp(26px,3.2vw,36px)] font-normal tracking-[-0.025em] leading-[1.15] text-[#141210]">
          Ask anything about{" "}
          <span className="font-mono text-[#B45309]">{activeDatasetId}</span>
        </h1>

        <p className="mt-2.5 text-sm text-[#57534E]">
          Write a question in plain language. TableTell generates read-only
          DuckDB SQL and visualizes verified results in milliseconds.
        </p>

        {/* Glowing Prompt Composer Card */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRun();
          }}
          className="mt-8 rounded-[20px] border-[1.5px] border-[#D6D3D1] bg-white p-4 text-left shadow-[0_8px_40px_rgba(217,119,6,0.08),0_2px_8px_rgba(0,0,0,0.04)] transition-colors focus-within:border-[#D97706] sm:p-5"
        >
          <textarea
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleRun();
              }
            }}
            placeholder={`Ask a question about ${activeDatasetId ?? "this table"}…`}
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#141210] placeholder:text-[#78716C] focus:outline-none sm:text-[16px]"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5E4] pt-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="hidden items-center gap-1.5 text-xs text-[#78716C] sm:inline-flex">
                Press
                <kbd className="rounded-md border border-[#E7E5E4] bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#57534E]">
                  ↵ Enter
                </kbd>
              </span>

              <button
                type="button"
                onClick={toggleKeyBar}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                  hasCustomKey
                    ? "border-emerald-200 bg-[#ECFDF5] text-[#059669]"
                    : "border-[#E7E5E4] bg-[#F8F7F4] text-[#57534E] hover:border-[#D6D3D1] hover:text-[#141210]"
                )}
              >
                <KeyRound className="h-3 w-3" />
                <span>
                  {hasCustomKey ? "BYOK Gemini active" : "BYOK Gemini key"}
                </span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!query.trim()}
              aria-label="Run query"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#1C1917] text-white transition-colors hover:bg-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </form>

        {keyOpen && <div className="mt-3">{renderByokBar()}</div>}

        {/* Quick Suggestion Chips */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void handleRun(p)}
              className="cursor-pointer rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-3.5 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Trust Micro-Caption */}
        <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-[#78716C]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
          <span>
            Schema-only grounding · Executed locally in read-only DuckDB
          </span>
        </p>
      </div>
    );
  }

  // Active Thread + Collapsible Right Inspector
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Compact Thread Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-normal tracking-[-0.02em] text-[#141210]">
            Ask &amp; Analyze ·{" "}
            <span className="font-mono text-[16px] text-[#B45309]">
              {activeDatasetId}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleKeyBar}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
              hasCustomKey
                ? "border-emerald-200 bg-[#ECFDF5] text-[#059669]"
                : "border-[#E7E5E4] bg-[#F8F7F4] text-[#57534E] hover:border-[#D6D3D1] hover:text-[#141210]"
            )}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>
              {hasCustomKey ? "BYOK Gemini active" : "Set Gemini API key"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleStop();
              setEntries([]);
              setSelectedEntryId(null);
              setStreamState((prev) => ({ ...prev, error: null }));
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-white px-3 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#D6D3D1] hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New thread</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((prev) => !prev)}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
              inspectorOpen
                ? "border-[#D97706]/40 bg-[#FEF3C7] text-[#B45309]"
                : "border-[#E7E5E4] bg-white text-[#57534E] hover:border-[#D6D3D1] hover:text-[#141210]"
            )}
          >
            {inspectorOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span>Inspector</span>
          </button>
        </div>
      </div>

      {renderByokBar()}

      {/* Main Column + Collapsible Right Inspector */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-5">
          {/* Completed Conversation Turns */}
          {entries.map((entry) => {
            const isSelected = selectedEntry?.id === entry.id;
            const { payload } = entry;
            const activeTab = getCardTab(entry.id);

            return (
              <article key={entry.id} className="space-y-3">
                {/* 1. User Question Pill */}
                <div>
                  <div className="inline-block rounded-full bg-[#1C1917] px-4 py-2 text-sm font-medium text-white">
                    {entry.query}
                  </div>
                </div>

                {/* 2. Compact Agent Step Trace Strip */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] py-1 pr-3 pl-1.5">
                    <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                    <span className="font-medium text-[#141210]">
                      01 Schema matched
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] py-1 pr-3 pl-1.5">
                    <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                    <span className="font-medium text-[#141210]">
                      02 Read-only SQL validated
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] py-1 pr-3 pl-1.5">
                    <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                    <span className="font-mono font-medium text-[#141210] tabular-nums">
                      03 DuckDB executed · {Math.round(payload.table.duration_ms)}
                      ms
                    </span>
                  </span>
                  {payload.self_healed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#B45309]">
                      <Wrench className="h-3 w-3" />
                      self-healed
                    </span>
                  )}
                </div>

                {/* 3. Structured Answer Card */}
                <div
                  onClick={() => setSelectedEntryId(entry.id)}
                  className={cn(
                    "overflow-hidden rounded-[20px] border bg-white shadow-xs transition-colors",
                    isSelected
                      ? "border-[#D97706]/50 ring-1 ring-[#D97706]/20"
                      : "border-[#E7E5E4] hover:border-[#D6D3D1]"
                  )}
                >
                  {/* .p-head bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E5E4] bg-[#F8F7F4]/70 px-5 py-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
                        TableTell · Answer
                      </span>

                      <div
                        className="inline-flex rounded-lg border border-[#E7E5E4] bg-white p-0.5 text-[11px] font-semibold"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {(
                          [
                            ["summary", "Summary & Chart"],
                            ["table", "Data Table"],
                            ["sql", "SQL"],
                          ] as const
                        ).map(([tabId, label]) => (
                          <button
                            key={tabId}
                            type="button"
                            onClick={() => setCardTab(entry.id, tabId)}
                            className={cn(
                              "cursor-pointer rounded-md px-2.5 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                              activeTab === tabId
                                ? "bg-[#FEF3C7] text-[#B45309]"
                                : "text-[#57534E] hover:text-[#141210]"
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEntryId(entry.id);
                        setInspectorOpen(true);
                      }}
                      className="cursor-pointer rounded-full border border-[#E7E5E4] bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#57534E] transition-colors hover:border-[#D97706] hover:text-[#B45309] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                    >
                      Inspect
                    </button>
                  </div>

                  {/* Card Body */}
                  <div className="space-y-4 p-5">
                    {activeTab === "summary" && (
                      <>
                        {payload.summary && (
                          <MarkdownBlock content={payload.summary} />
                        )}
                        <ResultChart table={payload.table} />
                      </>
                    )}

                    {activeTab === "table" &&
                      (payload.table.columns.length > 0 ? (
                        <div className="max-h-80 overflow-auto rounded-[12px] border border-[#E7E5E4]">
                          <table className="w-full border-collapse text-left font-mono text-xs">
                            <thead className="sticky top-0 bg-[#F8F7F4]">
                              <tr className="border-b border-[#E7E5E4] text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                                {payload.table.columns.map((col) => (
                                  <th
                                    key={col}
                                    className="whitespace-nowrap px-3.5 py-2.5 font-semibold"
                                  >
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E7E5E4]">
                              {payload.table.rows.slice(0, 100).map((row, i) => (
                                <tr key={i} className="hover:bg-[#F8F7F4]/50">
                                  {payload.table.columns.map((col) => {
                                    const v = row[col];
                                    return (
                                      <td
                                        key={col}
                                        className="max-w-[200px] truncate whitespace-nowrap px-3.5 py-2 text-[#57534E] tabular-nums"
                                      >
                                        {v === null || v === undefined ? (
                                          <span className="text-[#78716C]/60">
                                            null
                                          </span>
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
                        <p className="text-xs text-[#78716C]">
                          No rows returned for this query.
                        </p>
                      ))}

                    {activeTab === "sql" &&
                      (payload.sql ? (
                        <div className="overflow-hidden rounded-[12px] bg-[#141210]">
                          <div className="flex items-center justify-between border-b border-stone-800 px-4 py-2 text-[11px] text-stone-400">
                            <span className="font-mono">DuckDB Read-Only</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleCopySql(payload.sql!);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs text-stone-300 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              {copiedSql ? (
                                <>
                                  <Check className="h-3 w-3 text-[#34D399]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-stone-200">
                            <code>{payload.sql}</code>
                          </pre>
                        </div>
                      ) : (
                        <p className="text-xs text-[#78716C]">
                          No SQL statement recorded for this turn.
                        </p>
                      ))}
                  </div>

                  {/* Footer Metric Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E5E4] bg-[#F8F7F4]/60 px-5 py-2.5 font-mono text-[11px] text-[#78716C] tabular-nums">
                    <span>
                      {payload.table.row_count.toLocaleString()} rows returned ·{" "}
                      {Math.round(payload.table.duration_ms)}ms · read-only
                    </span>
                    <span className="text-[#059669]">✓ DuckDB verified</span>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Live Streaming Status Turn */}
          {isStreaming && (
            <div className="space-y-3">
              {activeQuery && (
                <div>
                  <div className="inline-block rounded-full bg-[#1C1917] px-4 py-2 text-sm font-medium text-white">
                    {activeQuery}
                  </div>
                </div>
              )}

              <div className="rounded-[20px] border border-[#D97706]/35 bg-[#FFFBEB]/60 p-5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-white py-1 pr-3 pl-1.5">
                    <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                    <span className="font-medium text-[#141210]">
                      01 Schema matched
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/30 bg-white py-1 pr-3 pl-1.5">
                    <span
                      className={cn(
                        "flex h-[22px] w-[22px] items-center justify-center rounded-full font-mono text-[10px] font-bold",
                        liveSql
                          ? "bg-[#ECFDF5] text-[#059669]"
                          : "bg-[#FEF3C7] text-[#B45309] animate-pulse"
                      )}
                    >
                      {liveSql ? (
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      ) : (
                        "02"
                      )}
                    </span>
                    <span className="font-medium text-[#141210]">
                      02 Read-only SQL validated
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E4] bg-white py-1 pr-3 pl-1.5">
                    <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#FEF3C7] font-mono text-[10px] font-bold text-[#B45309] animate-pulse">
                      03
                    </span>
                    <span className="font-medium text-[#57534E]">
                      {statusText || "Executing on local DuckDB…"}
                    </span>
                  </span>
                </div>

                {liveSql && (
                  <pre className="mt-3.5 overflow-x-auto rounded-[12px] bg-[#141210] p-4 font-mono text-xs leading-relaxed text-stone-200">
                    <code>{liveSql}</code>
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* Error Banner */}
          {streamError && (
            <div className="flex items-start gap-2.5 rounded-[16px] border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <div className="font-semibold">Query could not complete</div>
                <p className="text-xs leading-relaxed text-red-700">
                  {streamError}
                </p>
              </div>
            </div>
          )}

          {/* Sticky Bottom Follow-Up Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleRun();
            }}
            className="sticky bottom-3 rounded-[20px] border-[1.5px] border-[#D6D3D1] bg-white/95 p-3 shadow-[0_8px_32px_rgba(217,119,6,0.08)] backdrop-blur-md transition-colors focus-within:border-[#D97706]"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Ask a follow-up about ${activeDatasetId ?? "this table"}…`}
                disabled={isStreaming}
                className="flex-1 bg-transparent px-2.5 py-1.5 text-sm text-[#141210] placeholder:text-[#78716C] focus:outline-none disabled:opacity-60"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!query.trim()}
                  aria-label="Send follow-up question"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#1C1917] text-white transition-colors hover:bg-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Collapsible Right-Side Inspector Drawer */}
        {inspectorOpen && (
          <aside className="w-full shrink-0 space-y-4 lg:sticky lg:top-6 lg:w-[390px]">
            {/* Card 1: Executed DuckDB SQL */}
            <div className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-[#E7E5E4] bg-[#F8F7F4]/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-[#D97706]" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
                    Executed DuckDB SQL
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#059669]">
                    read-only
                  </span>
                  {selectedEntry?.payload.sql && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopySql(selectedEntry.payload.sql!)
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7E5E4] bg-white px-2 py-0.5 text-[11px] font-medium text-[#57534E] transition-colors hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                    >
                      {copiedSql ? (
                        <>
                          <Check className="h-3 w-3 text-[#059669]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {selectedEntry?.payload.sql ? (
                <pre className="overflow-x-auto bg-[#141210] p-4 font-mono text-xs leading-relaxed text-stone-200">
                  <code>{selectedEntry.payload.sql}</code>
                </pre>
              ) : (
                <div className="p-5 text-xs text-[#78716C]">
                  Run a question to inspect the generated read-only SQL query.
                </div>
              )}
            </div>

            {/* Card 2: Result Rows */}
            <div className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-[#E7E5E4] bg-[#F8F7F4]/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <Table2 className="h-3.5 w-3.5 text-[#D97706]" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
                    Result Rows
                  </span>
                </div>
                {selectedEntry && (
                  <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
                    {selectedEntry.payload.table.row_count.toLocaleString()}{" "}
                    rows
                  </span>
                )}
              </div>

              {selectedEntry &&
              selectedEntry.payload.table.columns.length > 0 ? (
                <div className="max-h-96 overflow-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead className="sticky top-0 bg-[#F8F7F4]">
                      <tr className="border-b border-[#E7E5E4] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
                        {selectedEntry.payload.table.columns.map((col) => (
                          <th
                            key={col}
                            className="whitespace-nowrap px-3.5 py-2.5"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E5E4]">
                      {selectedEntry.payload.table.rows
                        .slice(0, 100)
                        .map((row, i) => (
                          <tr key={i} className="hover:bg-[#F8F7F4]/50">
                            {selectedEntry.payload.table.columns.map((col) => {
                              const v = row[col];
                              return (
                                <td
                                  key={col}
                                  className="max-w-[180px] truncate whitespace-nowrap px-3.5 py-2 text-[#57534E] tabular-nums"
                                >
                                  {v === null || v === undefined ? (
                                    <span className="text-[#78716C]/60">
                                      null
                                    </span>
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
                <div className="p-5 text-xs text-[#78716C]">
                  Query result rows will appear here.
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
