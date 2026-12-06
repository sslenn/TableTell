import type {
  CleaningPlan,
  CleaningResult,
  DatasetAuditReport,
  DatasetPreview,
  DatasetSummary,
  DatasetVersion,
  HubDatasetItem,
  HubHealthPeek,
  HubImportProgressEvent,
} from "@/types/dataset";

const BASE_URL = "/api";
const DEFAULT_TIMEOUT_MS = 30_000;
const LONG_TIMEOUT_MS = 180_000;

export type AuthTokenGetter = () => Promise<string | null>;

let authTokenGetter: AuthTokenGetter | null = null;

export function setAuthTokenGetter(getter: AuthTokenGetter | null): void {
  authTokenGetter = getter;
}

export async function getAuthToken(): Promise<string | null> {
  if (!authTokenGetter) return null;
  try {
    const token = await authTokenGetter();
    return token?.trim() || null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly kind: "http" | "network" | "timeout" | "aborted";

  constructor(
    message: string,
    kind: ApiError["kind"],
    status: number | null = null
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

function describeStatus(status: number): string {
  if (status === 401) return "Session expired. Sign in again to continue.";
  if (status === 403) return "You do not have permission for this action.";
  if (status === 404) return "The requested dataset or resource was not found.";
  if (status === 413) return "File is too large to upload.";
  if (status === 429) return "Too many requests. Wait a moment and try again.";
  if (status >= 500) {
    return "Cannot reach the FastAPI backend on port 8000 (or it returned HTTP 500). Make sure `cd backend && python run.py` is running.";
  }
  return `Request failed (HTTP ${status}).`;
}

async function readErrorMessage(
  res: Response,
  fallbackPrefix?: string
): Promise<string> {
  let detail: unknown;
  try {
    const body = await res.clone().json();
    detail = body?.detail ?? body?.message ?? body?.error;
  } catch {
    // Non-JSON error body
  }

  let text: string | null = null;
  if (typeof detail === "string" && detail.trim()) {
    text = detail.trim();
  } else if (Array.isArray(detail) && detail.length > 0) {
    text = detail
      .map((d) => (typeof d?.msg === "string" ? d.msg : null))
      .filter(Boolean)
      .join("; ");
  }

  const base = text || describeStatus(res.status);
  return fallbackPrefix && !text ? `${fallbackPrefix}: ${base}` : base;
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  errorContext?: string;
}

async function request(
  path: string,
  options: RequestOptions = {}
): Promise<Response> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    errorContext,
    signal: callerSignal,
    ...init
  } = options;

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = callerSignal
    ? AbortSignal.any([callerSignal, timeoutSignal])
    : timeoutSignal;

  const headers = new Headers(init.headers);
  if (!headers.has("Authorization")) {
    const token = await getAuthToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let res: Response;
  try {
    res = await fetch(path, { ...init, headers, signal });
  } catch {
    if (callerSignal?.aborted) {
      throw new ApiError("Request cancelled.", "aborted");
    }
    if (timeoutSignal.aborted) {
      throw new ApiError(
        "The FastAPI backend took too long to respond. Try again.",
        "timeout"
      );
    }
    throw new ApiError(
      "Could not reach the FastAPI backend at /api. Make sure the backend server is running on port 8000.",
      "network"
    );
  }

  if (!res.ok) {
    throw new ApiError(
      await readErrorMessage(res, errorContext),
      "http",
      res.status
    );
  }

  return res;
}

async function requestJson<T>(
  path: string,
  options?: RequestOptions
): Promise<T> {
  const res = await request(path, options);
  return (await res.json()) as T;
}

export async function fetchDatasets(): Promise<DatasetSummary[]> {
  const data = await requestJson<{ datasets?: DatasetSummary[] }>(
    `${BASE_URL}/datasets`,
    { errorContext: "Could not load datasets" }
  );
  return data.datasets || [];
}

export async function uploadDataset(
  file: File,
  datasetName?: string
): Promise<{ dataset_id: string; message: string }> {
  const formData = new FormData();
  formData.append("file", file);
  if (datasetName?.trim()) {
    formData.append("dataset_name", datasetName.trim());
  }

  const data = await requestJson<{
    data?: { dataset_id?: string };
    message?: string;
  }>(`${BASE_URL}/datasets/upload`, {
    method: "POST",
    body: formData,
    timeoutMs: LONG_TIMEOUT_MS,
    errorContext: "Upload failed",
  });

  return {
    dataset_id: data.data?.dataset_id || file.name.replace(/\.[^.]+$/, ""),
    message: data.message || "Dataset uploaded.",
  };
}

export async function fetchDatasetPreview(
  datasetId: string,
  limit = 25
): Promise<DatasetPreview> {
  const data = await requestJson<{
    data?: {
      columns?: string[];
      rows?: Record<string, unknown>[];
      total_rows?: number;
    };
  }>(`${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/preview?limit=${limit}`, {
    errorContext: "Could not load preview rows",
  });
  return {
    columns: data.data?.columns || [],
    rows: data.data?.rows || [],
    total_rows: data.data?.total_rows,
  };
}

export async function fetchDatasetVersions(
  datasetId: string
): Promise<DatasetVersion[]> {
  const data = await requestJson<{ data?: DatasetVersion[] }>(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/versions`,
    { errorContext: "Could not load version history" }
  );
  return data.data || [];
}

export async function renameDataset(
  datasetId: string,
  newName: string
): Promise<{ old_dataset_id: string; new_dataset_id: string; message: string }> {
  return requestJson(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/rename`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ new_name: newName }),
      errorContext: "Could not rename dataset",
    }
  );
}

export async function deleteDataset(
  datasetId: string
): Promise<{ status: string; dataset_id: string; message: string }> {
  return requestJson(`${BASE_URL}/datasets/${encodeURIComponent(datasetId)}`, {
    method: "DELETE",
    errorContext: "Could not delete dataset",
  });
}

export async function downloadDatasetExport(
  datasetId: string,
  format: "csv" | "tsv" | "parquet" | "json" | "jsonl" = "csv"
): Promise<void> {
  const res = await request(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/export?format=${format}`,
    { timeoutMs: LONG_TIMEOUT_MS, errorContext: "Export failed" }
  );
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${datasetId}.${format}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export async function downloadCleaningRecipe(
  datasetId: string,
  format: "python" | "markdown" = "python"
): Promise<void> {
  const res = await request(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/export-recipe?format=${format}`,
    { timeoutMs: LONG_TIMEOUT_MS, errorContext: "Recipe export failed" }
  );
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    format === "python"
      ? `clean_${datasetId}.py`
      : `health_report_${datasetId}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export async function fetchAuditReport(
  datasetId: string,
  refresh = false
): Promise<DatasetAuditReport> {
  const qs = refresh ? "?refresh=true" : "";
  const data = await requestJson<{ data: DatasetAuditReport }>(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/audit${qs}`,
    { timeoutMs: LONG_TIMEOUT_MS, errorContext: "Quality audit failed" }
  );
  return data.data;
}

export async function fetchCleaningPlan(
  datasetId: string
): Promise<CleaningPlan> {
  const data = await requestJson<{ data: CleaningPlan }>(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/cleaning-plans`,
    {
      method: "POST",
      timeoutMs: LONG_TIMEOUT_MS,
      errorContext: "Could not generate cleaning plan",
    }
  );
  return data.data;
}

export async function executeApprovedCleaning(
  datasetId: string,
  approvedIds?: string[],
  description?: string
): Promise<CleaningResult> {
  const data = await requestJson<{ data: CleaningResult }>(
    `${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/cleaning-runs`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        approved_recommendation_ids: approvedIds,
        target_version_description: description,
      }),
      timeoutMs: LONG_TIMEOUT_MS,
      errorContext: "Cleaning run failed",
    }
  );
  return data.data;
}


export async function searchHubDatasets(
  provider: "huggingface" | "kaggle",
  query: string,
  options?: { limit?: number; kaggleUsername?: string; kaggleKey?: string }
): Promise<HubDatasetItem[]> {
  const params = new URLSearchParams({
    provider,
    q: query,
    limit: String(options?.limit ?? 18),
  });
  const headers: Record<string, string> = {};
  if (provider === "kaggle" && options?.kaggleUsername && options?.kaggleKey) {
    headers["X-Kaggle-Username"] = options.kaggleUsername;
    headers["X-Kaggle-Key"] = options.kaggleKey;
  }
  const data = await requestJson<{ items?: HubDatasetItem[] }>(
    `${BASE_URL}/hubs/search?${params.toString()}`,
    { headers, errorContext: `Could not search ${provider} datasets` }
  );
  return data.items || [];
}

export async function peekHuggingFaceHealth(
  repoId: string
): Promise<HubHealthPeek> {
  const encodedPath = repoId
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  const data = await requestJson<{ data: HubHealthPeek }>(
    `${BASE_URL}/hubs/huggingface/${encodedPath}/peek`,
    { errorContext: "Quick Health Peek failed" }
  );
  return data.data;
}

export async function importFromHubStream(
  payload: {
    provider: "huggingface" | "kaggle" | "url";
    source_id?: string;
    url?: string;
    config?: string;
    split?: string;
    max_rows?: number;
  },
  onProgress: (ev: HubImportProgressEvent) => void,
  kaggleCreds?: { username: string; key: string }
): Promise<HubImportProgressEvent> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (kaggleCreds?.username && kaggleCreds?.key) {
    headers["X-Kaggle-Username"] = kaggleCreds.username;
    headers["X-Kaggle-Key"] = kaggleCreds.key;
  }

  const res = await fetch(`${BASE_URL}/hubs/import/stream`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || `Import failed (HTTP ${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalEvent: HubImportProgressEvent | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() || "";

    for (const block of parts) {
      const dataLines = block
        .split(/\r?\n/)
        .filter((ln) => ln.startsWith("data:"))
        .map((ln) => ln.slice(5).trim());
      if (!dataLines.length) continue;
      try {
        const parsed = JSON.parse(dataLines.join("\n")) as HubImportProgressEvent;
        onProgress(parsed);
        if (parsed.stage === "error") {
          throw new Error(parsed.message || "Hub import failed.");
        }
        if (parsed.stage === "ready") {
          finalEvent = parsed;
        }
      } catch (e) {
        if (e instanceof Error && e.message !== "Unexpected end of JSON input") {
          throw e;
        }
      }
    }
  }

  if (!finalEvent) {
    throw new Error("Import stream closed before completion.");
  }
  return finalEvent;
}

export async function togglePinDataset(
  datasetId: string,
  pinned: boolean
): Promise<{ dataset_id: string; is_pinned: boolean; expires_at?: string | null }> {
  return requestJson(`${BASE_URL}/datasets/${encodeURIComponent(datasetId)}/pin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pinned }),
    errorContext: "Could not update pin status",
  });
}
