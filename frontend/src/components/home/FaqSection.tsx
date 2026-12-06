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
      "TableTell is a Universal Data Health, Cleaning, and DuckDB Analytics Studio built for students, NGOs, and AI builders. Upload tabular or semi-structured files—or browse Hugging Face, Kaggle, and GitHub URLs directly—audit data health, scrub PII and noise, query insights in plain English, and export clean data with reproducible Python scripts.",
  },
  {
    question: "What file formats and open data hubs does TableTell support?",
    answer:
      "TableTell ingests CSV, TSV, Excel (.xlsx/.xls), Apache Parquet, JSON, JSONL/NDJSON, XML, and Log files into versioned Parquet. Inside Data Catalog -> Discover Hubs, you can also search Hugging Face (with a 2-second pre-import Quick Health Peek), connect Kaggle via optional BYOK credentials, or fetch any public HTTPS / GitHub Raw dataset URL.",
  },
  {
    question: "How does TableTell clean messy semi-structured, text, and survey data?",
    answer:
      "TableTell profiles every column for nulls, exact & near-duplicate text, nested JSON schema drift, mixed-type strings ('N/A', '-'), stray HTML/encoding noise, and regex-detected PII (emails, phone numbers, IPs). You review a deterministic cleaning plan and publish a verified v2 snapshot without ever overwriting your raw file.",
  },
  {
    question: "Can I use TableTell outputs in Jupyter, Colab, or NGO reports?",
    answer:
      "Yes. From Data Quality, you can export your cleaned dataset as Parquet, CSV, TSV, JSON, or JSONL—plus download a standalone reproducible Python cleaning script (.py) for Colab/GitHub and a shareable Markdown Data Health Report (.md) for academic or donor documentation.",
  },
  {
    question: "Do my raw dataset rows or Kaggle keys get leaked to third parties?",
    answer:
      "No. SQL generation is grounded on your schema digest rather than raw rows, queries run in read-only DuckDB with strict memory/timeout limits, and optional Kaggle BYOK credentials stay in your browser localStorage and are never persisted on the server.",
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
