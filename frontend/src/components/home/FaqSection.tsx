"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What is TableTell?",
    answer:
      "TableTell is a self-contained Data Catalog, automated Data Quality profiler, and local DuckDB analytics workspace. Upload CSV, Excel, or Parquet files, inspect and repair data quality issues with versioned Parquet storage, and query verified tables in plain language.",
  },
  {
    question: "How does TableTell handle messy or dirty datasets?",
    answer:
      "Before you analyze anything, TableTell profiles every column for nulls, duplicate primary keys, type mismatches, outliers, and correlations—assigning a clear health score out of 100. You can review a deterministic cleaning plan and publish a new cleaned Parquet version without ever overwriting your raw file.",
  },
  {
    question: "What file formats and storage engine does TableTell use?",
    answer:
      "You can ingest CSV, Excel (.xlsx), or Apache Parquet files. TableTell automatically infers strict schemas and stores every dataset version as compressed columnar Parquet queried directly inside DuckDB in milliseconds.",
  },
  {
    question: "Do my raw dataset rows get sent to third-party AI models?",
    answer:
      "No. TableTell grounds SQL generation on your schema digest and column metadata—not your raw table rows. Queries execute locally inside DuckDB in read-only mode, and you can also bring your own Gemini API key (BYOK) at any time.",
  },
  {
    question: "What makes TableTell different from traditional BI or chat tools?",
    answer:
      "Traditional BI assumes an engineering team already built clean ETL pipelines, while generic chat copilots compute answers over unverified spreadsheets. TableTell unites Data Catalog versioning, automated Data Quality cleaning, and transparent read-only DuckDB SQL in one workspace.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="w-full bg-white py-20 px-6 sm:py-24">
      <div className="mx-auto max-w-[800px]">
        <div className="mb-12 text-center">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
            FAQ
          </p>
          <h2 className="mt-3 text-[clamp(32px,4vw,46px)] font-normal tracking-[-0.025em] leading-[1.1] text-[#141210]">
            Common{" "}
            <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
              questions.
            </span>
          </h2>
        </div>

        <div className="divide-y divide-[#E7E5E4] border-y border-[#E7E5E4]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="group flex w-full cursor-pointer items-center justify-between gap-4 text-left focus:outline-none"
                >
                  <span className="text-[18px] font-medium leading-[1.45] text-[#141210]">
                    {item.question}
                  </span>

                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-200",
                      isOpen
                        ? "rotate-45 bg-[#D97706] text-white"
                        : "bg-[#F8F7F4] text-[#141210] group-hover:bg-[#D97706] group-hover:text-white"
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
                    <p className="pr-12 text-[15px] leading-[1.65] text-[#57534E]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
