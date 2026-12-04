import type {
  CleaningPlan,
  CleaningResult,
  DatasetAuditReport,
  DatasetPreview,
  DatasetSummary,
  DatasetVersion,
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
  format: "csv" | "parquet" | "json" = "csv"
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
