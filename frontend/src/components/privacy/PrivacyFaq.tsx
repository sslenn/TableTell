"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface PrivacyFaqItem {
  question: string;
  answer: string;
}

const PRIVACY_FAQ_ITEMS: PrivacyFaqItem[] = [
  {
    question:
      "Does TableTell send my raw CSV or Parquet rows to Gemini or other LLMs?",
    answer:
      "No. TableTell separates storage and query execution from AI synthesis. When you ask a question in Ask & Analyze, only a lightweight schema digest—table names, column names, inferred types, and compact profile metadata—is sent to generate SQL. Your raw dataset rows stay strictly inside your local Parquet lakehouse and DuckDB engine.",
  },
  {
    question:
      "Can I use TableTell completely offline / without any AI API key?",
    answer:
      "Yes. Data Catalog ingestion, versioned Parquet storage, column distribution profiling, data quality health scoring, deterministic cleaning plans, and direct DuckDB SQL queries all run 100% locally with zero external LLM calls.",
  },
  {
    question: "How does the read-only SQL guard protect my tables?",
    answer:
      "Before any generated or user-submitted query touches DuckDB, TableTell parses and validates the statement to permit read-only SELECT queries only. Destructive or mutating operations—including DROP, DELETE, UPDATE, INSERT, ALTER, COPY, and file-system writes—are rejected outright, and every dataset version remains immutable on disk.",
  },
  {
    question: "How does Bring Your Own Key (BYOK) for Gemini work?",
    answer:
      "If you prefer to route natural-language SQL generation through your own Google AI account, you can supply a personal Gemini API key in workspace settings. Your key is used solely to authorize requests you initiate, is subject to your own Google AI privacy terms and quotas, and is never stored inside datasets or exported logs.",
  },
  {
    question: "How is authentication handled with Clerk?",
    answer:
      "When authentication is enabled, TableTell delegates sign-in, session tokens, and optional MFA to Clerk over TLS 1.2+. Clerk stores only identity claims (such as your email address and session state)—it never receives or accesses your uploaded Parquet files, schemas, or query outputs.",
  },
  {
    question: "How do I delete my datasets and version history?",
    answer:
      "You maintain full ownership of every table you upload. Deleting a dataset from the Data Catalog immediately removes its local Parquet version directories, cached schema digests, and quality audit metadata with no residual copies retained.",
  },
];

export function PrivacyFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="w-full bg-[#F8F7F4] py-20 px-6 sm:py-24 sm:px-8">
      <div className="mx-auto max-w-[760px]">
        <div className="mb-10">
          <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
            FAQ
          </p>
          <h2 className="text-[clamp(30px,4vw,46px)] font-normal leading-[1.1] tracking-[-0.02em] text-[#141210]">
            Common{" "}
            <em className="not-italic bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
              questions.
            </em>
          </h2>
        </div>

        <div className="divide-y divide-[#E7E5E4] border-y border-[#E7E5E4]">
          {PRIVACY_FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="group flex w-full cursor-pointer items-center justify-between gap-4 text-left focus:outline-none"
                >
                  <span className="text-[17px] font-medium leading-[1.45] text-[#141210] sm:text-[18px]">
                    {item.question}
                  </span>

                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
                      isOpen
                        ? "rotate-45 border-[#D97706] bg-[#D97706] text-white"
                        : "border-[#E7E5E4] bg-white text-[#141210] group-hover:border-[#D97706] group-hover:bg-[#D97706] group-hover:text-white"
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
                    <p className="pr-10 text-[15px] leading-[1.68] text-[#57534E]">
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
