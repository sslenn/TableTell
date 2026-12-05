"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ColumnStat } from "@/types/dataset";
import { cn } from "@/lib/utils";

interface ColumnProfileTableProps {
  columns: ColumnStat[];
}

function fmtNum(val: number | null | undefined) {
  if (val === null || val === undefined || Number.isNaN(val)) return "—";
  if (Math.abs(val) >= 1000) {
    return val.toLocaleString(undefined, { maximumFractionDigits: 1 });
  }
  return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function ColumnProfileTable({ columns }: ColumnProfileTableProps) {
  const [expandedCol, setExpandedCol] = useState<string | null>(
    columns[0]?.column_name ?? null
  );

  return (
    <section className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white">
      <div className="flex items-center justify-between border-b border-[#E7E5E4] bg-[#F8F7F4]/70 px-5 py-3">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
          Column Profiler &amp; Distributions
        </h2>
        <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] tabular-nums">
          {columns.length} columns
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E7E5E4] bg-[#F8F7F4]/40 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
              <th className="w-8 px-3 py-3" />
              <th className="px-3 py-3">Column</th>
              <th className="px-3 py-3">Type</th>
              <th className="px-3 py-3 text-right">Nulls</th>
              <th className="px-3 py-3 text-right">Distinct</th>
              <th className="px-3 py-3 text-right">Outliers</th>
              <th className="px-4 py-3">Distribution / Top Values</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7E5E4]">
            {columns.map((col) => {
              const isOpen = expandedCol === col.column_name;
              const bins = col.distribution?.bins ?? [];
              const maxBin = Math.max(1, ...bins.map((b) => b.count));

              return (
                <FragmentRow
                  key={col.column_name}
                  col={col}
                  isOpen={isOpen}
                  bins={bins}
                  maxBin={maxBin}
                  onToggle={() =>
                    setExpandedCol(isOpen ? null : col.column_name)
                  }
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface FragmentRowProps {
  col: ColumnStat;
  isOpen: boolean;
  bins: { bin_label: string; count: number; pct: number }[];
  maxBin: number;
  onToggle: () => void;
}

function FragmentRow({
  col,
  isOpen,
  bins,
  maxBin,
  onToggle,
}: FragmentRowProps) {
  const highNulls = col.null_pct >= 5;
  const hasOutliers = (col.outlier_count ?? 0) > 0;
  const topCats = col.categorical_stats?.top_values?.slice(0, 4) ?? [];

  return (
    <>
      <tr
        onClick={onToggle}
        className={cn(
          "cursor-pointer transition-colors duration-150",
          isOpen ? "bg-[#FFFBEB]" : "hover:bg-[#F8F7F4]/70"
        )}
      >
        <td className="px-3 py-3 text-[#78716C]">
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-[#B45309]" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </td>
        <td className="px-3 py-3">
          <div className="font-mono text-[13px] font-semibold text-[#141210]">
            {col.column_name}
          </div>
          {col.semantic_type && (
            <div className="text-[11px] text-[#78716C]">
              {col.semantic_type}
            </div>
          )}
        </td>
        <td className="px-3 py-3">
          <span className="rounded-md border border-[#E7E5E4] bg-[#F8F7F4] px-2 py-0.5 font-mono text-[11px] text-[#57534E]">
            {col.data_type}
          </span>
        </td>
        <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">
          <span
            className={cn(
              highNulls ? "font-semibold text-[#B45309]" : "text-[#57534E]"
            )}
          >
            {col.null_pct.toFixed(1)}%
          </span>
        </td>
        <td className="px-3 py-3 text-right font-mono text-xs text-[#57534E] tabular-nums">
          {col.distinct_count.toLocaleString()}
        </td>
        <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">
          {hasOutliers ? (
            <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 font-semibold text-[#B45309]">
              {col.outlier_count}
            </span>
          ) : (
            <span className="text-[#78716C]">0</span>
          )}
        </td>
        <td className="px-4 py-3">
          {bins.length > 0 ? (
            <div className="flex h-6 w-32 items-end gap-0.5">
              {bins.slice(0, 14).map((b, i) => (
                <div
                  key={i}
                  title={`${b.bin_label}: ${b.count}`}
                  className="flex-1 rounded-t-[2px] bg-[#D97706]/80"
                  style={{
                    height: `${Math.max(10, Math.round((b.count / maxBin) * 100))}%`,
                  }}
                />
              ))}
            </div>
          ) : topCats.length > 0 ? (
            <span className="block max-w-[200px] truncate font-mono text-xs text-[#78716C]">
              {topCats.map((t) => t.value).join(", ")}
            </span>
          ) : (
            <span className="font-mono text-xs text-[#78716C]">—</span>
          )}
        </td>
      </tr>

      {isOpen && (
        <tr className="bg-[#F8F7F4]/60">
          <td colSpan={7} className="px-6 py-5">
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left: Stats & Summary */}
              <div className="space-y-4 lg:col-span-5">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Min
                    </div>
                    <div className="mt-1 font-mono font-semibold text-[#141210] tabular-nums">
                      {fmtNum(col.min_val)}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Mean
                    </div>
                    <div className="mt-1 font-mono font-semibold text-[#141210] tabular-nums">
                      {fmtNum(col.mean_val)}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                      Max
                    </div>
                    <div className="mt-1 font-mono font-semibold text-[#141210] tabular-nums">
                      {fmtNum(col.max_val)}
                    </div>
                  </div>
                </div>

                {col.distribution?.summary && (
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-3.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#141210]">
                      <span>
                        Distribution: {col.distribution.distribution_type}
                      </span>
                      {col.distribution.skewness !== null &&
                        col.distribution.skewness !== undefined && (
                          <span className="font-mono text-[#78716C] tabular-nums">
                            skew {col.distribution.skewness.toFixed(2)}
                          </span>
                        )}
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#57534E]">
                      {col.distribution.summary}
                    </p>
                  </div>
                )}

                {col.sample_values.length > 0 && (
                  <div>
                    <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#78716C]">
                      Sample Values
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {col.sample_values.slice(0, 6).map((v, i) => (
                        <span
                          key={i}
                          className="rounded-full border border-[#E7E5E4] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#57534E]"
                        >
                          {v === null ? "null" : String(v)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Larger Histogram or Top Categories */}
              <div className="lg:col-span-7">
                {bins.length > 0 ? (
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-4">
                    <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-[#78716C]">
                      <span>Histogram ({bins.length} bins)</span>
                      <span className="rounded-full bg-[#F8F7F4] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]">
                        {col.distribution?.modality || "unimodal"}
                      </span>
                    </div>
                    <div className="flex h-32 items-end gap-1">
                      {bins.map((b, i) => (
                        <div
                          key={i}
                          title={`${b.bin_label}: ${b.count.toLocaleString()} (${b.pct.toFixed(1)}%)`}
                          className="flex-1 rounded-t bg-[#D97706]/85 transition-colors hover:bg-[#D97706]"
                          style={{
                            height: `${Math.max(6, Math.round((b.count / maxBin) * 100))}%`,
                          }}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between font-mono text-[10px] text-[#78716C]">
                      <span>{bins[0]?.bin_label}</span>
                      <span>{bins[bins.length - 1]?.bin_label}</span>
                    </div>
                  </div>
                ) : topCats.length > 0 ? (
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-4">
                    <div className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#78716C]">
                      Most Frequent Values
                    </div>
                    <div className="space-y-2.5">
                      {topCats.map((cat) => (
                        <div key={cat.value} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-mono text-[#141210]">
                              {cat.value}
                            </span>
                            <span className="font-mono text-[#78716C] tabular-nums">
                              {cat.count.toLocaleString()} ({cat.pct.toFixed(1)}
                              %)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F8F7F4]">
                            <div
                              className="h-full rounded-full bg-[#D97706]"
                              style={{ width: `${Math.min(100, cat.pct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[12px] border border-[#E7E5E4] bg-white p-4 text-xs text-[#78716C]">
                    No distribution histogram available for this column type.
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
