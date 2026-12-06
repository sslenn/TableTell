"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileCode2, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface TableCell {
  value: string;
  tone?: "issue" | "fixed" | "muted";
  badge?: string;
}

interface TableRow {
  rowNum: string;
  removed?: boolean;
  cells: TableCell[];
}

interface DatasetSpecimen {
  id: string;
  audience: string;
  title: string;
  sourceLabel: string;
  summary: string;
  scoreBefore: number;
  scoreAfter: number;
  columns: string[];
  rawRows: TableRow[];
  cleanRows: TableRow[];
  appliedFixes: string[];
  exportArtifacts: string[];
  ctaHref: string;
  ctaLabel: string;
}

const SPECIMENS: DatasetSpecimen[] = [
  {
    id: "ngo-survey",
    audience: "NGO Field Teams",
    title: "Anonymize beneficiary surveys before donor reporting",
    sourceLabel: "field_intake_2026.csv",
    summary:
      "Spot leaked phone numbers, emails, and duplicate household records before sharing field data with donors or partners.",
    scoreBefore: 64,
    scoreAfter: 98,
    columns: ["household", "phone", "email", "grant_usd"],
    rawRows: [
      {
        rowNum: "14",
        cells: [
          { value: "Sokha M." },
          { value: "012-884-219", tone: "issue", badge: "PII" },
          { value: "sokha@ngo.org", tone: "issue", badge: "PII" },
          { value: "$450" },
        ],
      },
      {
        rowNum: "15",
        removed: true,
        cells: [
          { value: "Sokha M.", tone: "issue", badge: "Dup" },
          { value: "012-884-219", tone: "issue" },
          { value: "sokha@ngo.org", tone: "issue" },
          { value: "$450" },
        ],
      },
      {
        rowNum: "16",
        cells: [
          { value: "Dara K." },
          { value: "N/A", tone: "issue", badge: "Null" },
          { value: "—" },
          { value: "grant: $450", tone: "issue", badge: "Type" },
        ],
      },
    ],
    cleanRows: [
      {
        rowNum: "14",
        cells: [
          { value: "Sokha M." },
          { value: "[PHONE]", tone: "fixed" },
          { value: "[EMAIL]", tone: "fixed" },
          { value: "450.0", tone: "fixed" },
        ],
      },
      {
        rowNum: "16",
        cells: [
          { value: "Dara K." },
          { value: "null", tone: "muted" },
          { value: "null", tone: "muted" },
          { value: "450.0", tone: "fixed" },
        ],
      },
    ],
    appliedFixes: [
      "42 PII fields masked",
      "18 duplicate rows removed",
      "grant_usd cast to DOUBLE",
    ],
    exportArtifacts: ["field_intake_clean.csv", "health_report.md"],
    ctaHref: "/datasets",
    ctaLabel: "Upload a survey CSV",
  },
  {
    id: "hf-nlp",
    audience: "AI Builders & Students",
    title: "Peek Hugging Face corpora before downloading",
    sourceLabel: "hf://imdb_reviews",
    summary:
      "Run a 2-second Health Peek on 100 sample rows to catch HTML tags and near-duplicate texts, then stream up to 100k rows.",
    scoreBefore: 69,
    scoreAfter: 96,
    columns: ["review_text", "label"],
    rawRows: [
      {
        rowNum: "01",
        cells: [
          {
            value: "<p>Loved the pacing!<br/>Best film of 2025.</p>",
            tone: "issue",
            badge: "HTML",
          },
          { value: "1" },
        ],
      },
      {
        rowNum: "02",
        removed: true,
        cells: [
          {
            value: "loved the pacing best film of 2025",
            tone: "issue",
            badge: "Near-dup",
          },
          { value: "1" },
        ],
      },
      {
        rowNum: "03",
        cells: [
          {
            value: "Audio broke at 12:04\ufffd needs subtitles",
            tone: "issue",
            badge: "Encoding",
          },
          { value: "0" },
        ],
      },
    ],
    cleanRows: [
      {
        rowNum: "01",
        cells: [
          { value: "Loved the pacing! Best film of 2025.", tone: "fixed" },
          { value: "1" },
        ],
      },
      {
        rowNum: "03",
        cells: [
          { value: "Audio broke at 12:04 needs subtitles", tone: "fixed" },
          { value: "0" },
        ],
      },
    ],
    appliedFixes: [
      "HTML & control chars stripped",
      "Near-duplicate texts removed",
      "Exported as clean JSONL",
    ],
    exportArtifacts: ["imdb_clean.jsonl", "clean_imdb.py"],
    ctaHref: "/datasets",
    ctaLabel: "Open Hugging Face Hub",
  },
  {
    id: "jsonl-logs",
    audience: "Data & Backend Engineers",
    title: "Flatten nested JSONL & quarantine broken lines",
    sourceLabel: "service_events.jsonl",
    summary:
      "Ingest semi-structured API dumps and logs without crashing on malformed lines, then flatten nested objects for DuckDB SQL.",
    scoreBefore: 58,
    scoreAfter: 95,
    columns: ["id", "meta_region", "meta_tier", "latency_ms"],
    rawRows: [
      {
        rowNum: "01",
        cells: [
          { value: "1" },
          { value: '{"region":"PP","tier":"pro"}', tone: "issue", badge: "Nested" },
          { value: "—", tone: "muted" },
          { value: '"42"', tone: "issue", badge: "String" },
        ],
      },
      {
        rowNum: "02",
        cells: [
          { value: "2" },
          { value: '{"region":"SR"}', tone: "issue", badge: "Drift" },
          { value: "—", tone: "muted" },
          { value: "-", tone: "issue", badge: "Null" },
        ],
      },
      {
        rowNum: "03",
        removed: true,
        cells: [
          { value: "CORRUPT_LINE_TRUNCATED", tone: "issue", badge: "Malformed" },
          { value: "—", tone: "muted" },
          { value: "—", tone: "muted" },
          { value: "—", tone: "muted" },
        ],
      },
    ],
    cleanRows: [
      {
        rowNum: "01",
        cells: [
          { value: "1" },
          { value: "PP", tone: "fixed" },
          { value: "pro", tone: "fixed" },
          { value: "42.0", tone: "fixed" },
        ],
      },
      {
        rowNum: "02",
        cells: [
          { value: "2" },
          { value: "SR", tone: "fixed" },
          { value: "null", tone: "muted" },
          { value: "null", tone: "muted" },
        ],
      },
    ],
    appliedFixes: [
      "Nested JSON keys flattened",
      "1 malformed line quarantined",
      "latency_ms cast to float",
    ],
    exportArtifacts: ["service_events_v2.parquet", "clean_events.py"],
    ctaHref: "/datasets",
    ctaLabel: "Drop a JSONL or log file",
  },
  {
    id: "student-capstone",
    audience: "University & Capstone Projects",
    title: "Understand variable taxonomy & export Python code",
    sourceLabel: "kaggle/course_survey.xlsx",
    summary:
      "See why each column is Nominal, Ordinal, Discrete, or Continuous, run plain-English SQL, and export runnable Colab code.",
    scoreBefore: 74,
    scoreAfter: 99,
    columns: ["year", "mode", "satisfaction"],
    rawRows: [
      {
        rowNum: "01",
        cells: [
          { value: "Year 3" },
          { value: "blended ", tone: "issue", badge: "Space" },
          { value: "6.6" },
        ],
      },
      {
        rowNum: "02",
        cells: [
          { value: "Year 4" },
          { value: "Blended" },
          { value: "N/A", tone: "issue", badge: "Null" },
        ],
      },
      {
        rowNum: "03",
        cells: [
          { value: "Year 3" },
          { value: "Face-to-face" },
          { value: "9.2" },
        ],
      },
    ],
    cleanRows: [
      {
        rowNum: "01",
        cells: [
          { value: "Year 3", badge: "Ordinal" },
          { value: "Blended", tone: "fixed" },
          { value: "6.6", badge: "Ratio" },
        ],
      },
      {
        rowNum: "02",
        cells: [
          { value: "Year 4", badge: "Ordinal" },
          { value: "Blended" },
          { value: "7.9 (median)", tone: "fixed" },
        ],
      },
      {
        rowNum: "03",
        cells: [
          { value: "Year 3", badge: "Ordinal" },
          { value: "Face-to-face" },
          { value: "9.2", badge: "Ratio" },
        ],
      },
    ],
    appliedFixes: [
      "Statistical type explained",
      "Casing & whitespace merged",
      "Runnable .py script exported",
    ],
    exportArtifacts: ["clean_course_survey.py", "health_report.md"],
    ctaHref: "/audit",
    ctaLabel: "Inspect a quality report",
  },
];

export function UseCasesMarqueeSection() {
  const [activeId, setActiveId] = useState<string>(SPECIMENS[0].id);
  const [viewMode, setViewMode] = useState<"raw" | "clean">("raw");
  const active = SPECIMENS.find((s) => s.id === activeId) ?? SPECIMENS[0];
  const rows = viewMode === "raw" ? active.rawRows : active.cleanRows;

  return (
    <section className="w-full border-y border-[#E2E8F0] bg-[#F8FAFC] py-20 px-6 sm:py-24 sm:px-8">
      <div className="mx-auto max-w-[1160px]">
        {/* Left-aligned editorial header */}
        <div className="max-w-2xl">
          <h2 className="text-[clamp(28px,3.8vw,42px)] font-semibold tracking-[-0.03em] leading-[1.12] text-[#0F172A]">
            What breaks in real datasets, and what TableTell fixes.
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-[#475569]">
            Choose a scenario and toggle between Raw (v1) and Cleaned (v2) to
            inspect the exact cell-level repairs before exporting.
          </p>
        </div>

        {/* Asymmetric 2-column workbench */}
        <div className="mt-11 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.2fr)] lg:gap-10">
          {/* Left: Clean hairline scenario selector */}
          <div
            role="tablist"
            aria-label="Dataset cleaning scenarios"
            className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]"
          >
            {SPECIMENS.map((item) => {
              const isSelected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveId(item.id);
                    setViewMode("raw");
                  }}
                  className={cn(
                    "group flex w-full cursor-pointer flex-col items-start px-4 py-4.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                    isSelected
                      ? "bg-[#FFFBEB]/70 ring-1 ring-inset ring-[#D97706]/35"
                      : "hover:bg-white/60"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <span
                      className={cn(
                        "text-[12px] font-semibold",
                        isSelected ? "text-[#B45309]" : "text-[#64748B]"
                      )}
                    >
                      {item.audience}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {item.sourceLabel}
                    </span>
                  </div>

                  <span
                    className={cn(
                      "mt-1 text-[16px] leading-[1.35] tracking-[-0.015em]",
                      isSelected
                        ? "font-semibold text-[#0F172A]"
                        : "font-medium text-[#334155] group-hover:text-[#0F172A]"
                    )}
                  >
                    {item.title}
                  </span>

                  {isSelected && (
                    <p className="mt-2 text-[13.5px] leading-[1.55] text-[#475569]">
                      {item.summary}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Real Light-Mode Data Table Specimen */}
          <div
            role="tabpanel"
            className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
          >
            {/* Table Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="truncate font-mono text-[12px] font-semibold text-[#0F172A]">
                  {active.sourceLabel}
                </span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
                    viewMode === "raw"
                      ? "bg-[#FEF2F2] text-[#B91C1C]"
                      : "bg-[#ECFDF5] text-[#047857]"
                  )}
                >
                  Health {viewMode === "raw" ? active.scoreBefore : active.scoreAfter}/100
                </span>
              </div>

              {/* Interactive Raw vs Cleaned Segmented Control */}
              <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white p-0.5 text-[11.5px] font-medium">
                <button
                  type="button"
                  onClick={() => setViewMode("raw")}
                  className={cn(
                    "cursor-pointer rounded-md px-2.5 py-1 transition-colors",
                    viewMode === "raw"
                      ? "bg-[#0F172A] font-semibold text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  )}
                >
                  Raw (v1)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("clean")}
                  className={cn(
                    "cursor-pointer rounded-md px-2.5 py-1 transition-colors",
                    viewMode === "clean"
                      ? "bg-[#D97706] font-semibold text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  )}
                >
                  Cleaned (v2)
                </button>
              </div>
            </div>

            {/* Real Hairline Data Grid */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left font-mono text-[12px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#64748B]">
                    <th className="w-12 border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                      #
                    </th>
                    {active.columns.map((col) => (
                      <th key={col} className="px-3.5 py-2.5 font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {rows.map((row) => (
                    <tr
                      key={`${viewMode}-${row.rowNum}`}
                      className={cn(
                        "transition-colors",
                        row.removed ? "bg-[#FEF2F2]/60" : "bg-white hover:bg-[#F8FAFC]"
                      )}
                    >
                      <td className="border-r border-[#F1F5F9] px-3 py-3 text-right text-[11px] text-[#94A3B8] tabular-nums">
                        {row.rowNum}
                      </td>
                      {row.cells.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={cn(
                            "px-3.5 py-3 align-middle whitespace-nowrap",
                            row.removed && "line-through opacity-75"
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={cn(
                                cell.tone === "issue" &&
                                  "rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[#991B1B]",
                                cell.tone === "fixed" &&
                                  "rounded bg-[#DCFCE7] px-1.5 py-0.5 font-semibold text-[#166534]",
                                cell.tone === "muted" && "italic text-[#94A3B8]",
                                !cell.tone && "text-[#0F172A]"
                              )}
                            >
                              {cell.value}
                            </span>
                            {cell.badge && (
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold",
                                  cell.tone === "issue"
                                    ? "bg-[#FEF2F2] text-[#B91C1C]"
                                    : "bg-[#FEF3C7] text-[#B45309]"
                                )}
                              >
                                {cell.badge}
                              </span>
                            )}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Quiet Summary & Export Footer */}
            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 space-y-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#475569]">
                {active.appliedFixes.map((fix) => (
                  <span key={fix} className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    {fix}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {active.exportArtifacts.map((file) => {
                    const isPy = file.endsWith(".py");
                    return (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 font-mono text-[11px] text-[#334155]"
                      >
                        {isPy ? (
                          <FileCode2 className="h-3.5 w-3.5 text-[#D97706]" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 text-[#475569]" />
                        )}
                        {file}
                      </span>
                    );
                  })}
                </div>

                <Link
                  href={active.ctaHref}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1E293B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                >
                  <span>{active.ctaLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
