"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileUp,
  History,
  MessageSquareCode,
  Pencil,
  Search,
  ShieldCheck,
  Table2,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  deleteDataset,
  downloadDatasetExport,
  fetchDatasetPreview,
  fetchDatasetVersions,
  renameDataset,
  uploadDataset,
} from "@/lib/api";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { HubBrowserPanel } from "@/components/catalog/HubBrowserPanel";
import type { DatasetPreview, DatasetVersion } from "@/types/dataset";
import { cn } from "@/lib/utils";

type HealthFilter = "all" | "healthy" | "attention";
type DiscoveryMode = "catalog" | "samples" | "hubs";

const BACKEND_START_CMD = "cd backend; .\\.venv\\Scripts\\python.exe run.py";
const ACCEPTED_EXTENSIONS = [
  ".csv",
  ".tsv",
  ".xlsx",
  ".xls",
  ".parquet",
  ".json",
  ".jsonl",
  ".ndjson",
  ".xml",
  ".log",
];

function isAcceptedFile(filename: string) {
  const lower = filename.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function formatSize(kb: number) {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

function healthBadge(score: number) {
  if (score >= 85) return "bg-[#ECFDF5] text-[#059669]";
  if (score >= 65) return "bg-[#FEF3C7] text-[#B45309]";
  return "bg-red-50 text-red-700";
}

function healthDotClass(score: number) {
  if (score >= 85) {
    return "bg-[#059669] shadow-[0_0_0_3px_rgba(5,150,105,0.15)]";
  }
  if (score >= 65) {
    return "bg-[#D97706] shadow-[0_0_0_3px_rgba(217,119,6,0.15)]";
  }
  return "bg-red-500 shadow-[0_0_0_3px_rgba(239,68,68,0.15)]";
}

export function CatalogView() {
  const {
    datasets,
    loading,
    error,
    activeDatasetId,
    activeDataset,
    setActiveDatasetId,
    refreshDatasets,
  } = useWorkspace();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [discoveryMode, setDiscoveryMode] = useState<DiscoveryMode>("catalog");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HealthFilter>("all");
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [banner, setBanner] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);

  // Inline rename & delete confirmation state (no modal interruption)
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Bottom inspector panel: Preview rows vs Version history
  const [inspectorTab, setInspectorTab] = useState<"preview" | "versions">(
    "preview"
  );
  const [inspectorData, setInspectorData] = useState<{
    datasetId: string;
    preview: DatasetPreview | null;
    versions: DatasetVersion[];
  } | null>(null);

  useEffect(() => {
    if (!activeDatasetId) return;

    let cancelled = false;

    Promise.all([
      fetchDatasetPreview(activeDatasetId, 20).catch(() => null),
      fetchDatasetVersions(activeDatasetId).catch(() => []),
    ]).then(([prevData, verData]) => {
      if (cancelled) return;
      setInspectorData({
        datasetId: activeDatasetId,
        preview: prevData,
        versions: verData,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [activeDatasetId]);

  const hasCurrentInspector =
    activeDatasetId !== null && inspectorData?.datasetId === activeDatasetId;
  const preview = hasCurrentInspector ? inspectorData.preview : null;
  const versions = hasCurrentInspector ? inspectorData.versions : [];
  const inspectorLoading = Boolean(activeDatasetId) && !hasCurrentInspector;

  const sampleDatasets = datasets.filter((ds) => ds.is_sample);
  const sourceDatasets =
    discoveryMode === "samples" ? sampleDatasets : datasets;

  const filtered = sourceDatasets.filter((ds) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ds.dataset_id.toLowerCase().includes(q) ||
      ds.filename.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filter === "healthy") return ds.data_health_score >= 85;
    if (filter === "attention") return ds.data_health_score < 85;
    return true;
  });

  // Top 4-Metric Stat Strip aggregates
  const totalRows = datasets.reduce((sum, ds) => sum + ds.total_rows, 0);
  const avgHealth =
    datasets.length > 0
      ? Math.round(
          datasets.reduce((sum, ds) => sum + ds.data_health_score, 0) /
            datasets.length
        )
      : null;
  const totalVersions = datasets.reduce(
    (sum, ds) => sum + (ds.current_version ?? 1),
    0
  );

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!isAcceptedFile(file.name)) {
      setBanner({
        tone: "err",
        text: "Unsupported file format. Upload a CSV, Excel (.xlsx/.xls), or Parquet file.",
      });
      return;
    }
    setUploading(true);
    setBanner(null);
    try {
      const res = await uploadDataset(file);
      await refreshDatasets(res.dataset_id);
      setBanner({
        tone: "ok",
        text: `Uploaded ${res.dataset_id} into Parquet storage.`,
      });
    } catch (err) {
      setBanner({
        tone: "err",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (uploading) return;
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      void handleUpload(droppedFile);
    }
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(BACKEND_START_CMD);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
  };

  const handleRename = async (datasetId: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === datasetId) {
      setRenamingId(null);
      return;
    }
    setBusyId(datasetId);
    setBanner(null);
    try {
      const res = await renameDataset(datasetId, trimmed);
      setRenamingId(null);
      await refreshDatasets(res.new_dataset_id);
      setBanner({
        tone: "ok",
        text: `Renamed table to ${res.new_dataset_id}.`,
      });
    } catch (err) {
      setBanner({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not rename dataset.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (datasetId: string) => {
    setBusyId(datasetId);
    setBanner(null);
    try {
      await deleteDataset(datasetId);
      setConfirmDeleteId(null);
      await refreshDatasets();
      setBanner({ tone: "ok", text: `Deleted ${datasetId}.` });
    } catch (err) {
      setBanner({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not delete dataset.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = async (
    datasetId: string,
    format: "csv" | "parquet"
  ) => {
    setBusyId(datasetId);
    setBanner(null);
    try {
      await downloadDatasetExport(datasetId, format);
    } catch (err) {
      setBanner({
        tone: "err",
        text: err instanceof Error ? err.message : "Export failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Editorial Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0F172A]">
            Data Catalog
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Upload messy files, browse Hugging Face &amp; Kaggle, or open your
            verified tables.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls,.parquet,.json,.jsonl,.ndjson,.xml,.log"
            className="hidden"
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>{uploading ? "Uploading…" : "Upload Dataset"}</span>
          </button>
        </div>
      </div>

      {/* Dataset discovery modes */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-center gap-3 px-2 py-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706]">
            <Search className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0F172A]">
              Choose a data source
            </p>
            <p className="truncate text-xs text-[#475569]">
              Inspect your own tables, load a sample, or browse open hubs.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1 text-xs font-medium sm:w-auto">
          {(
            [
              ["catalog", "My catalog"],
              ["samples", "Sample library"],
              ["hubs", "Discover Hubs"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setDiscoveryMode(id);
                setSearch("");
              }}
              className={cn(
                "cursor-pointer rounded-md px-3.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                discoveryMode === id
                  ? "bg-[#0F172A] font-semibold text-white"
                  : "text-[#334155] hover:text-[#0F172A]"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {discoveryMode === "hubs" && (
        <HubBrowserPanel
          onImported={async (newDatasetId) => {
            await refreshDatasets(newDatasetId);
            setActiveDatasetId(newDatasetId);
            setBanner({
              tone: "ok",
              text: `Imported '${newDatasetId}' from Open Data Hub and completed initial health audit.`,
            });
          }}
        />
      )}

      {/* Top 4-Metric Stat Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[20px] border border-[#E7E5E4] bg-white p-5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Tables
          </div>
          <div className="mt-2 font-mono text-[28px] font-normal leading-none text-[#141210] tabular-nums">
            {datasets.length}
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E7E5E4] bg-white p-5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Total Rows
          </div>
          <div className="mt-2 font-mono text-[28px] font-normal leading-none text-[#141210] tabular-nums">
            {totalRows.toLocaleString()}
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E7E5E4] bg-white p-5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Avg Health Score
          </div>
          <div
            className={cn(
              "mt-2 font-mono text-[28px] font-normal leading-none tabular-nums",
              avgHealth === null
                ? "text-[#78716C]"
                : avgHealth >= 85
                  ? "text-[#059669]"
                  : avgHealth >= 65
                    ? "text-[#D97706]"
                    : "text-red-600"
            )}
          >
            {avgHealth === null ? "—" : `${avgHealth}/100`}
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E7E5E4] bg-white p-5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
            Parquet Versions
          </div>
          <div className="mt-2 font-mono text-[28px] font-normal leading-none text-[#141210] tabular-nums">
            {totalVersions}
          </div>
        </div>
      </div>

      {/* Inline Status / Backend Error Banner */}
      {(error || banner) && (
        <div
          role="status"
          className={cn(
            "flex flex-col gap-3 rounded-[16px] border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
            error || banner?.tone === "err"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-[#ECFDF5] text-emerald-900"
          )}
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error || banner?.text}</span>
            </div>
            {error && (
              <div className="flex flex-wrap items-center gap-2 pl-6 text-xs text-red-700/90">
                <span className="inline-flex items-center gap-1">
                  <Terminal className="h-3.5 w-3.5 shrink-0" />
                  Start the local backend:
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200/80 bg-white/90 px-2 py-0.5 font-mono text-[11px] text-[#141210]">
                  <code>{BACKEND_START_CMD}</code>
                  <button
                    type="button"
                    onClick={() => void handleCopyCommand()}
                    aria-label="Copy backend start command"
                    className="inline-flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 font-sans text-[11px] font-medium text-[#57534E] transition-colors hover:bg-[#F8F7F4] hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3 w-3 text-[#059669]" />
                        <span className="text-[#059669]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </span>
              </div>
            )}
          </div>
          {error ? (
            <button
              type="button"
              onClick={() => void refreshDatasets()}
              className="shrink-0 cursor-pointer self-start rounded-full border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 sm:self-center"
            >
              Retry
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="cursor-pointer self-end rounded-full p-1 transition-colors hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 sm:self-center"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              discoveryMode === "samples"
                ? "Search samples by name or file…"
                : "Search your tables by name or file…"
            }
            className="w-full rounded-full border border-[#E7E5E4] bg-white py-2 pr-4 pl-10 text-sm text-[#141210] placeholder:text-[#78716C] focus:border-[#D97706] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
          />
        </div>

        <div className="inline-flex rounded-full border border-[#E7E5E4] bg-[#F8F7F4] p-1 text-xs font-medium">
          {(
            [
              ["all", "All tables"],
              ["healthy", "Healthy 85+"],
              ["attention", "Needs review"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                filter === id
                  ? "bg-white font-semibold text-[#141210] shadow-2xs"
                  : "text-[#57534E] hover:text-[#141210]"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Catalog Table / Drag-and-Drop Upload Zone */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative overflow-hidden rounded-[20px] border bg-white transition-colors",
          isDragging
            ? "border-[#D97706] bg-[#FFFBEB]/40 ring-2 ring-[#D97706]/25"
            : "border-[#E7E5E4]"
        )}
      >
        {isDragging && sourceDatasets.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/90 backdrop-blur-[1px]">
            <div className="flex flex-col items-center gap-2 rounded-[20px] border-2 border-dashed border-[#D97706] bg-[#FEF3C7]/45 px-8 py-6 text-center">
              <FileUp className="h-7 w-7 text-[#D97706]" />
              <p className="text-sm font-semibold text-[#141210]">
                Drop file to upload into Parquet lakehouse
              </p>
              <p className="text-xs text-[#57534E]">
                Supports CSV, Excel (.xlsx, .xls), and Parquet
              </p>
            </div>
          </div>
        )}

        {loading && datasets.length === 0 ? (
          <div className="divide-y divide-[#E7E5E4]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="h-4 w-48 animate-pulse rounded bg-[#E7E5E4]/70" />
                <div className="ml-auto h-4 w-24 animate-pulse rounded bg-[#E7E5E4]/60" />
                <div className="h-4 w-16 animate-pulse rounded bg-[#E7E5E4]/60" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          sourceDatasets.length === 0 ? (
            <div className="p-6">
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (discoveryMode === "samples") {
                    setDiscoveryMode("catalog");
                    return;
                  }
                  if (!uploading) fileInputRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !uploading) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-12 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                  isDragging
                    ? "border-[#D97706] bg-[#FEF3C7]/45"
                    : "border-[#D6D3D1] bg-[#F8F7F4]/60 hover:border-[#D97706]/60 hover:bg-[#FFFBEB]/40"
                )}
              >
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                    isDragging
                      ? "border-[#D97706]/30 bg-[#FEF3C7] text-[#D97706]"
                      : "border-[#E7E5E4] bg-white text-[#78716C]"
                  )}
                >
                  <FileUp className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#141210]">
                  {isDragging
                    ? "Drop your dataset to upload"
                    : discoveryMode === "samples"
                      ? "No sample datasets are available yet"
                      : "No datasets in your lakehouse yet"}
                </p>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-[#78716C]">
                  {discoveryMode === "samples"
                    ? "Switch back to My catalog to upload a file, or seed the sample library with benchmark datasets."
                    : "Drag and drop a CSV, Excel, or Parquet file here, or click to browse. TableTell will infer its schema and run a Data Quality audit."}
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#292524]">
                  {discoveryMode === "samples" ? null : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {discoveryMode === "samples"
                    ? "Back to my catalog"
                    : uploading
                      ? "Uploading…"
                      : "Upload first dataset"}
                </span>
              </div>
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-[#141210]">
                No tables match your filter
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                Try clearing the search query or switching back to All tables.
              </p>
            </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] bg-[#F8F7F4]/70 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                  <th className="px-5 py-3.5">Table</th>
                  <th className="px-4 py-3.5 text-right">Rows</th>
                  <th className="px-4 py-3.5 text-right">Cols</th>
                  <th className="px-4 py-3.5 text-right">Size</th>
                  <th className="px-4 py-3.5 text-center">Version</th>
                  <th className="px-4 py-3.5 text-center">Quality</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {filtered.map((ds) => {
                  const selected = ds.dataset_id === activeDatasetId;
                  const isRenaming = renamingId === ds.dataset_id;
                  const isConfirmingDelete = confirmDeleteId === ds.dataset_id;
                  const isBusy = busyId === ds.dataset_id;

                  return (
                    <tr
                      key={ds.dataset_id}
                      onClick={() => setActiveDatasetId(ds.dataset_id)}
                      className={cn(
                        "cursor-pointer transition-colors duration-150",
                        selected ? "bg-[#FFFBEB]" : "hover:bg-[#F8F7F4]/70"
                      )}
                    >
                      <td className="px-5 py-3.5">
                        {isRenaming ? (
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter")
                                  void handleRename(ds.dataset_id);
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              autoFocus
                              className="w-48 rounded-[10px] border border-[#D97706] bg-white px-2.5 py-1 font-mono text-xs text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRename(ds.dataset_id)}
                              className="cursor-pointer rounded-full bg-[#1C1917] p-1.5 text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                              aria-label="Save name"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="cursor-pointer rounded-full border border-[#E7E5E4] bg-white p-1.5 text-[#78716C] transition-colors hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                              aria-label="Cancel rename"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                                healthDotClass(ds.data_health_score)
                              )}
                            />
                            <div>
                              <div className="font-mono text-[13px] font-semibold text-[#141210]">
                                {ds.dataset_id}
                              </div>
                              <div className="mt-0.5 text-xs text-[#78716C]">
                                {ds.filename}
                              </div>
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono text-xs text-[#141210] tabular-nums">
                        {ds.total_rows.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-[#57534E] tabular-nums">
                        {ds.total_cols}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-[#57534E] tabular-nums">
                        {formatSize(ds.size_kb)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#57534E] tabular-nums">
                          v{ds.current_version ?? 1}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums",
                            healthBadge(ds.data_health_score)
                          )}
                        >
                          {Math.round(ds.data_health_score)}/100
                        </span>
                      </td>

                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs font-medium text-red-700">
                              Delete?
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(ds.dataset_id)}
                              className="cursor-pointer rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-full border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs text-[#57534E] transition-colors hover:bg-[#F8F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href="/audit"
                              onClick={() => setActiveDatasetId(ds.dataset_id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs font-medium text-[#141210] transition-colors hover:border-[#D6D3D1] hover:bg-[#F8F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                              Audit
                            </Link>
                            <Link
                              href="/studio"
                              onClick={() => setActiveDatasetId(ds.dataset_id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs font-medium text-[#141210] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              <MessageSquareCode className="h-3.5 w-3.5 text-[#D97706]" />
                              Ask
                            </Link>
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Export CSV"
                              onClick={() =>
                                void handleExport(ds.dataset_id, "csv")
                              }
                              className="cursor-pointer rounded-full p-1.5 text-[#78716C] transition-colors hover:bg-[#F8F7F4] hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Rename table"
                              onClick={() => {
                                setRenamingId(ds.dataset_id);
                                setRenameValue(ds.dataset_id);
                              }}
                              className="cursor-pointer rounded-full p-1.5 text-[#78716C] transition-colors hover:bg-[#F8F7F4] hover:text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Delete table"
                              onClick={() => setConfirmDeleteId(ds.dataset_id)}
                              className="cursor-pointer rounded-full p-1.5 text-[#78716C] transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Table Inspector: Sample Rows + Version Lineage */}
      {activeDataset && (
        <section className="overflow-hidden rounded-[20px] border border-[#E7E5E4] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] bg-[#F8F7F4]/70 px-5 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#141210]">
                {activeDataset.dataset_id}
              </span>
              <div className="inline-flex rounded-full border border-[#E7E5E4] bg-white p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setInspectorTab("preview")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                    inspectorTab === "preview"
                      ? "bg-[#FEF3C7] font-semibold text-[#B45309]"
                      : "text-[#78716C] hover:text-[#141210]"
                  )}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Sample Rows
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("versions")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40",
                    inspectorTab === "versions"
                      ? "bg-[#FEF3C7] font-semibold text-[#B45309]"
                      : "text-[#78716C] hover:text-[#141210]"
                  )}
                >
                  <History className="h-3.5 w-3.5" />
                  Versions ({versions.length})
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void handleExport(activeDataset.dataset_id, "parquet")
              }
              className="cursor-pointer rounded-full bg-[#FEF3C7] px-3 py-1 font-mono text-[11px] font-semibold text-[#B45309] transition-colors hover:bg-[#D97706] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
            >
              Download Parquet
            </button>
          </div>

          {inspectorLoading ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-6 animate-pulse rounded bg-[#E7E5E4]/60"
                />
              ))}
            </div>
          ) : inspectorTab === "preview" ? (
            preview && preview.columns.length > 0 ? (
              <div className="max-h-80 overflow-auto">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="sticky top-0 bg-[#F8F7F4]">
                    <tr className="border-b border-[#E7E5E4] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#78716C]">
                      {preview.columns.map((col) => (
                        <th
                          key={col}
                          className="whitespace-nowrap px-4 py-2.5"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5E4]">
                    {preview.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#F8F7F4]/50">
                        {preview.columns.map((col) => {
                          const val = row[col];
                          return (
                            <td
                              key={col}
                              className="max-w-[220px] truncate whitespace-nowrap px-4 py-2 text-[#57534E] tabular-nums"
                            >
                              {val === null || val === undefined ? (
                                <span className="text-[#78716C]/60">null</span>
                              ) : (
                                String(val)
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
              <div className="p-6 text-xs text-[#78716C]">
                No sample rows returned for this table.
              </div>
            )
          ) : versions.length > 0 ? (
            <div className="divide-y divide-[#E7E5E4]">
              {versions.map((ver, i) => (
                <div
                  key={ver.version ?? i}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-2.5 py-0.5 font-mono font-semibold text-[#141210]">
                      v{ver.version}
                    </span>
                    <span className="text-[#57534E]">
                      {ver.description || "Parquet snapshot"}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-[#78716C] tabular-nums">
                    {ver.row_count !== undefined && (
                      <span>{ver.row_count.toLocaleString()} rows</span>
                    )}
                    {ver.health_score !== undefined && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-semibold",
                          healthBadge(ver.health_score)
                        )}
                      >
                        Health {Math.round(ver.health_score)}/100
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-xs text-[#78716C]">
              Only the initial version exists. Run a Data Quality cleaning plan
              to create a new cleaned Parquet snapshot.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
