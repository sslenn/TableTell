"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface FaqItem {
  topic: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    topic: "Overview",
    question: "What is TableTell?",
    answer:
      "TableTell is a self-contained data catalog, automated data quality profiler, and DuckDB analytics workspace. Upload CSV or Excel files, inspect and clean data issues with versioned Parquet storage, and query verified tables in plain language.",
  },
  {
    topic: "Quality",
    question: "How does TableTell handle messy or dirty datasets?",
    answer:
      "Before you analyze anything, TableTell profiles every column for nulls, duplicates, type mismatches, outliers, and correlations—assigning a clear health score out of 100. You can review a deterministic cleaning plan and publish a new cleaned Parquet version without ever overwriting your raw file.",
  },
  {
    topic: "Storage",
    question: "What file formats and storage does TableTell use?",
    answer:
      "You can upload CSV, Excel (.xlsx), or Parquet files. TableTell automatically infers schemas and stores every dataset version as compressed columnar Parquet backed by DuckDB for fast, local analytical queries.",
  },
  {
    topic: "Privacy",
    question: "Do I have to send my raw dataset rows to third-party AI models?",
    answer:
      "No. TableTell grounds SQL generation on your schema digest and column metadata—not your full table rows. Queries execute locally inside DuckDB in read-only mode, and you can also bring your own Gemini API key whenever you prefer.",
  },
  {
    topic: "Workflow",
    question: "What makes TableTell different from standard BI dashboards?",
    answer:
      "Traditional BI assumes an engineering team already built clean ETL pipelines. TableTell combines Data Catalog versioning, Data Quality auditing, and transparent SQL analytics in one workspace so you can trust the table before trusting the chart.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="border-t border-line bg-canvas py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Editorial Column */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <h2 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Questions &amp; answers
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                How TableTell handles Parquet versioning, automated data quality
                checks, and local DuckDB execution.
              </p>
              <div className="mt-6">
                <Link
                  href="/datasets"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
                >
                  <span>Explore the Data Catalog</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Structured Table-Row Accordion */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-line border-y border-line">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={item.question} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="group flex w-full items-center justify-between gap-4 text-left cursor-pointer focus:outline-none"
                    >
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-5">
                        <span className="w-16 shrink-0 font-mono text-[11px] text-ink-muted">
                          {item.topic}
                        </span>
                        <span className="text-[15px] font-medium text-ink sm:text-base">
                          {item.question}
                        </span>
                      </div>

                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-200",
                          isOpen
                            ? "bg-signal text-white rotate-45"
                            : "bg-subtle text-ink group-hover:bg-signal group-hover:text-white"
                        )}
                      >
                        <Plus className="h-4 w-4 stroke-[2]" />
                      </span>
                    </button>

                    <div
                      className={cn(
                        "grid transition-all duration-200 ease-out",
                        isOpen
                          ? "mt-3 grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-2xl pr-12 text-sm leading-relaxed text-ink-secondary sm:pl-[84px]">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
