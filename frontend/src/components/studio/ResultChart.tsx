"use client";

import type { ChatTableResult } from "@/lib/chatStream";

interface ResultChartProps {
  table: ChatTableResult;
}

function isNumericValue(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function formatNumber(val: number): string {
  if (Math.abs(val) >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (Math.abs(val) >= 10_000) return `${(val / 1_000).toFixed(1)}k`;
  if (Number.isInteger(val)) return val.toLocaleString();
  return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function ResultChart({ table }: ResultChartProps) {
  const { columns, rows } = table;
  if (!columns.length || !rows.length) return null;

  // 1. Single scalar KPI
  if (rows.length === 1 && columns.length <= 2) {
    const numCol = columns.find((c) => isNumericValue(rows[0][c]));
    if (numCol) {
      const val = rows[0][numCol] as number;
      return (
        <div className="rounded-xl border border-line bg-subtle/50 p-5">
          <div className="text-xs font-medium text-ink-muted">
            {numCol.replace(/_/g, " ")}
          </div>
          <div className="mt-1 font-mono text-3xl font-bold tracking-tight text-ink tabular-nums">
            {formatNumber(val)}
          </div>
        </div>
      );
    }
  }

  // 2. Find label column + first numeric metric column
  if (columns.length < 2) return null;
  const xCol = columns[0];
  const yCol = columns
    .slice(1)
    .find((col) => rows.slice(0, 20).some((r) => isNumericValue(r[col])));

  if (!yCol) return null;

  const chartRows = rows
    .slice(0, 12)
    .map((r) => ({
      label: r[xCol] === null || r[xCol] === undefined ? "null" : String(r[xCol]),
      value: isNumericValue(r[yCol]) ? (r[yCol] as number) : 0,
    }));

  const maxAbs = Math.max(
    1e-9,
    ...chartRows.map((d) => Math.abs(d.value))
  );

  return (
    <div className="rounded-xl border border-line bg-canvas p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="text-xs font-semibold text-ink">
          {yCol.replace(/_/g, " ")} by {xCol.replace(/_/g, " ")}
        </div>
        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
          Top {chartRows.length} of {rows.length} rows
        </span>
      </div>

      <div className="space-y-2.5">
        {chartRows.map((item, idx) => {
          const pct = Math.max(2, Math.round((Math.abs(item.value) / maxAbs) * 100));
          const isNegative = item.value < 0;
          return (
            <div key={`${item.label}-${idx}`} className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-medium text-ink">
                  {item.label}
                </span>
                <span
                  className={
                    isNegative
                      ? "shrink-0 font-mono font-semibold text-red-600 tabular-nums"
                      : "shrink-0 font-mono font-medium text-ink-secondary tabular-nums"
                  }
                >
                  {formatNumber(item.value)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className={
                    isNegative
                      ? "h-full rounded-full bg-red-500 transition-all duration-200"
                      : "h-full rounded-full bg-signal transition-all duration-200"
                  }
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
