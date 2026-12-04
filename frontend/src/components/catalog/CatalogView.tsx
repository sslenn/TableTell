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
import type { DatasetPreview, DatasetVersion } from "@/types/dataset";
import { cn } from "@/lib/utils";

type HealthFilter = "all" | "healthy" | "attention";

const BACKEND_START_CMD = "cd backend; .\\.venv\\Scripts\\python.exe run.py";
const ACCEPTED_EXTENSIONS = [".csv", ".xlsx", ".xls", ".parquet"];

function isAcceptedFile(filename: string) {
  const lower = filename.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function formatSize(kb: number) {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

function healthBadge(score: number) {
  if (score >= 85) return "bg-verified-soft text-verified";
  if (score >= 65) return "bg-accent-soft/70 text-signal-strong";
  return "bg-red-50 text-red-700";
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

  const filtered = datasets.filter((ds) => {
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
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Data Catalog
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage versioned Parquet tables, inspect sample rows, and launch
            quality audits.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.parquet"
            className="hidden"
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:opacity-60 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>{uploading ? "Uploading…" : "Upload dataset"}</span>
          </button>
        </div>
      </div>

      {/* Inline Status / Backend Error Banner */}
      {(error || banner) && (
        <div
          role="status"
          className={cn(
            "flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
            error || banner?.tone === "err"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-verified-soft text-emerald-900"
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
                <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200/80 bg-white/90 px-2 py-0.5 font-mono text-[11px] text-ink">
                  <code>{BACKEND_START_CMD}</code>
                  <button
                    type="button"
                    onClick={() => void handleCopyCommand()}
                    aria-label="Copy backend start command"
                    className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11px] font-sans font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3 w-3 text-verified" />
                        <span className="text-verified">Copied</span>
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
              className="shrink-0 self-start rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 sm:self-center cursor-pointer"
            >
              Retry
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="self-end rounded p-1 transition-colors hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 sm:self-center cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tables by name or file…"
            className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/25"
          />
        </div>

        <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5 text-xs font-medium">
          {(
            [
              ["all", "All tables"],
              ["healthy", "Healthy (85+)"],
              ["attention", "Needs review"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer",
                filter === id
                  ? "bg-canvas text-ink shadow-2xs"
                  : "text-ink-secondary hover:text-ink"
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
          "relative overflow-hidden rounded-xl border bg-canvas transition-colors",
          isDragging
            ? "border-signal ring-2 ring-signal/25 bg-accent-soft/20"
            : "border-line"
        )}
      >
        {isDragging && datasets.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-canvas/90 backdrop-blur-[1px]">
            <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-signal bg-accent-soft/45 px-8 py-6 text-center">
              <FileUp className="h-7 w-7 text-signal" />
              <p className="text-sm font-semibold text-ink">
                Drop file to upload into Parquet lakehouse
              </p>
              <p className="text-xs text-ink-secondary">
                Supports CSV, Excel (.xlsx, .xls), and Parquet
              </p>
            </div>
          </div>
        )}
        {loading && datasets.length === 0 ? (
          <div className="divide-y divide-line">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="h-4 w-48 rounded bg-line/70 animate-pulse" />
                <div className="ml-auto h-4 w-24 rounded bg-line/60 animate-pulse" />
                <div className="h-4 w-16 rounded bg-line/60 animate-pulse" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          datasets.length === 0 ? (
            <div className="p-6">
              <div
                role="button"
                tabIndex={0}
                onClick={() => !uploading && fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !uploading) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer",
                  isDragging
                    ? "border-signal bg-accent-soft/45"
                    : "border-line-strong bg-subtle/50 hover:border-signal/60 hover:bg-subtle"
                )}
              >
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                    isDragging
                      ? "border-signal/30 bg-accent-soft text-signal"
                      : "border-line bg-canvas text-ink-muted"
                  )}
                >
                  <FileUp className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-ink">
                  {isDragging
                    ? "Drop your dataset to upload"
                    : "No datasets in your lakehouse yet"}
                </p>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
                  Drag and drop a CSV, Excel, or Parquet file here, or click to
                  browse. TableTell will infer its schema and run a Data Quality
                  audit.
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Uploading…" : "Upload first dataset"}
                </span>
              </div>
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-ink">
                No tables match your filter
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Try clearing the search query or switching back to All tables.
              </p>
            </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-subtle text-xs font-medium text-ink-muted">
                  <th className="px-5 py-3">Table</th>
                  <th className="px-4 py-3 text-right">Rows</th>
                  <th className="px-4 py-3 text-right">Cols</th>
                  <th className="px-4 py-3 text-right">Size</th>
                  <th className="px-4 py-3 text-center">Version</th>
                  <th className="px-4 py-3 text-center">Quality</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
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
                        "transition-colors duration-150 cursor-pointer",
                        selected ? "bg-accent-soft/45" : "hover:bg-subtle/60"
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
                              className="w-48 rounded border border-signal bg-canvas px-2 py-1 font-mono text-xs text-ink focus:outline-none focus:ring-2 focus:ring-signal/25"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRename(ds.dataset_id)}
                              className="rounded bg-accent p-1 text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                              aria-label="Save name"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="rounded border border-line p-1 text-ink-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                              aria-label="Cancel rename"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div>
                            <div className="font-mono text-[13px] font-semibold text-ink">
                              {ds.dataset_id}
                            </div>
                            <div className="mt-0.5 text-xs text-ink-muted">
                              {ds.filename}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono text-xs text-ink tabular-nums">
                        {ds.total_rows.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-ink-secondary tabular-nums">
                        {ds.total_cols}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-ink-secondary tabular-nums">
                        {formatSize(ds.size_kb)}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs text-ink-secondary tabular-nums">
                        v{ds.current_version ?? 1}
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
                            <span className="text-xs text-red-700">Delete?</span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(ds.dataset_id)}
                              className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-line px-2 py-1 text-xs text-ink-secondary transition-colors hover:bg-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <Link
                              href="/audit"
                              onClick={() => setActiveDatasetId(ds.dataset_id)}
                              className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-verified" />
                              Audit
                            </Link>
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Export CSV"
                              onClick={() =>
                                void handleExport(ds.dataset_id, "csv")
                              }
                              className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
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
                              className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              title="Delete table"
                              onClick={() => setConfirmDeleteId(ds.dataset_id)}
                              className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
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
        <section className="overflow-hidden rounded-xl border border-line bg-canvas">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-ink">
                {activeDataset.dataset_id}
              </span>
              <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setInspectorTab("preview")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer",
                    inspectorTab === "preview"
                      ? "bg-subtle text-ink"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Sample rows
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("versions")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer",
                    inspectorTab === "versions"
                      ? "bg-subtle text-ink"
                      : "text-ink-muted hover:text-ink"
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
              className="rounded px-1.5 py-0.5 text-xs font-medium text-signal-strong transition-colors hover:text-signal hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 cursor-pointer"
            >
              Download Parquet
            </button>
          </div>

          {inspectorLoading ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-6 rounded bg-line/60 animate-pulse" />
              ))}
            </div>
          ) : inspectorTab === "preview" ? (
            preview && preview.columns.length > 0 ? (
              <div className="max-h-80 overflow-auto">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="sticky top-0 bg-subtle">
                    <tr className="border-b border-line text-[11px] text-ink-muted">
                      {preview.columns.map((col) => (
                        <th
                          key={col}
                          className="whitespace-nowrap px-4 py-2 font-medium"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {preview.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-subtle/40">
                        {preview.columns.map((col) => {
                          const val = row[col];
                          return (
                            <td
                              key={col}
                              className="max-w-[220px] truncate whitespace-nowrap px-4 py-2 text-ink-secondary tabular-nums"
                            >
                              {val === null || val === undefined ? (
                                <span className="text-ink-muted/60">null</span>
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
              <div className="p-6 text-xs text-ink-muted">
                No sample rows returned for this table.
              </div>
            )
          ) : versions.length > 0 ? (
            <div className="divide-y divide-line">
              {versions.map((ver, i) => (
                <div
                  key={ver.version ?? i}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded bg-subtle px-2 py-0.5 font-mono font-semibold text-ink border border-line">
                      v{ver.version}
                    </span>
                    <span className="text-ink-secondary">
                      {ver.description || "Parquet snapshot"}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-ink-muted tabular-nums">
                    {ver.row_count !== undefined && (
                      <span>{ver.row_count.toLocaleString()} rows</span>
                    )}
                    {ver.health_score !== undefined && (
                      <span
                        className={cn(
                          ver.health_score >= 85
                            ? "text-verified"
                            : ver.health_score >= 65
                              ? "text-signal-strong"
                              : "text-red-600"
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
            <div className="p-6 text-xs text-ink-muted">
              Only the initial version exists. Run a Data Quality cleaning plan
              to create a new cleaned Parquet snapshot.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
