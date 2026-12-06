import Link from "next/link";

export function CategoryCalloutSection() {
  return (
    <section className="w-full bg-white py-16 px-6 sm:px-8">
      <div className="mx-auto max-w-[1100px] text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
          THE CATEGORY
        </p>

        <h2 className="mt-3 text-[clamp(32px,4vw,48px)] font-normal tracking-[-0.025em] leading-[1.1] text-[#141210]">
          What is{" "}
          <span className="bg-[linear-gradient(135deg,#141210_20%,#B45309_100%)] bg-clip-text text-transparent">
            quality-first analytics?
          </span>
        </h2>

        <div className="mx-auto mt-8 max-w-[760px] rounded-[20px] border border-[#E7E5E4] bg-[#F8F7F4] px-7 py-8 sm:px-10">
          <p className="text-[19px] font-medium leading-[1.6] text-[#141210] sm:text-[21px]">
            Quality-first analytics treats data integrity as the prerequisite to
            every insight—auditing tables, JSONL corpora, logs, and open hub
            datasets for PII, schema drift, and noise before a single model or
            chart runs.
          </p>
        </div>

        <p className="mx-auto mt-6 max-w-[680px] text-[16px] leading-[1.65] text-[#57534E]">
          Whether you are a student cleaning a Kaggle or Hugging Face dataset,
          or an NGO anonymizing field survey exports, TableTell starts with an{" "}
          <Link
            href="/audit"
            className="font-semibold text-[#B45309] underline decoration-[#D97706]/40 underline-offset-4 transition-colors hover:text-[#D97706] hover:decoration-[#D97706]"
          >
            automated quality audit
          </Link>{" "}
          and pairs every cleaned snapshot with{" "}
          <Link
            href="/studio"
            className="font-semibold text-[#B45309] underline decoration-[#D97706]/40 underline-offset-4 transition-colors hover:text-[#D97706] hover:decoration-[#D97706]"
          >
            transparent DuckDB SQL
          </Link>{" "}
          and reproducible Python &amp; Markdown exports.
        </p>
      </div>
    </section>
  );
}
