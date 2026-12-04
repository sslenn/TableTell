import { getAuthToken } from "@/lib/api";

export interface ChatTableResult {
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
  duration_ms: number;
}

export interface ChatResponsePayload {
  status: string;
  summary: string | null;
  sql: string | null;
  plotly_spec?: Record<string, unknown> | null;
  table: ChatTableResult;
  self_healed: boolean;
  retries: number;
  dataset_id: string;
  version: number;
  run_id?: string | null;
}

export interface StreamCallbacks {
  onStatus?: (step: string, message: string) => void;
  onSql?: (sql: string) => void;
  onSelfHeal?: (message: string, repairedSql: string) => void;
  onComplete: (payload: ChatResponsePayload) => void;
  onError: (message: string) => void;
}

const BYOK_STORAGE_KEY = "tabletell.customGeminiKey";
const keyListeners = new Set<() => void>();

export function subscribeStoredApiKey(listener: () => void): () => void {
  keyListeners.add(listener);
  return () => {
    keyListeners.delete(listener);
  };
}

export function getStoredApiKey(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(BYOK_STORAGE_KEY) || "";
}

export function setStoredApiKey(key: string): void {
  if (typeof window === "undefined") return;
  const trimmed = key.trim();
  if (trimmed) {
    window.localStorage.setItem(BYOK_STORAGE_KEY, trimmed);
  } else {
    window.localStorage.removeItem(BYOK_STORAGE_KEY);
  }
  keyListeners.forEach((listener) => listener());
}

export async function streamChatAnalysis(
  params: { datasetId: string; query: string; maxRetries?: number },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  const authToken = await getAuthToken();
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }
  const customKey = getStoredApiKey();
  if (customKey) {
    headers["X-Custom-AI-Key"] = customKey;
  }

  let res: Response;
  try {
    res = await fetch("/api/chat/stream", {
      method: "POST",
      headers,
      body: JSON.stringify({
        dataset_id: params.datasetId,
        query: params.query,
        max_retries: params.maxRetries ?? 2,
      }),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) return;
    callbacks.onError(
      err instanceof Error
        ? "Could not connect to FastAPI at /api/chat/stream. Ensure the backend is running on port 8000."
        : "Network error while starting analysis."
    );
    return;
  }

  if (!res.ok) {
    let detail = `Analysis request failed (HTTP ${res.status}).`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // Non-JSON error body
    }
    if (res.status === 429) {
      detail =
        "Daily AI quota reached or Gemini rate limit hit. Add your own Gemini API key in the top bar to continue.";
    }
    callbacks.onError(detail);
    return;
  }

  if (!res.body) {
    callbacks.onError("The server returned an empty stream.");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;

  const dispatchEvent = (rawBlock: string) => {
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of rawBlock.split(/\r?\n/)) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    const rawData = dataLines.join("\n");
    if (!rawData || eventName === "ping") return;

    try {
      const parsed = JSON.parse(rawData);
      if (eventName === "status") {
        callbacks.onStatus?.(parsed.step || "working", parsed.message || "");
      } else if (eventName === "sql" && parsed.sql) {
        callbacks.onSql?.(parsed.sql);
      } else if (eventName === "self_heal") {
        callbacks.onSelfHeal?.(
          parsed.message || "Repairing SQL query...",
          parsed.repaired_sql || ""
        );
      } else if (eventName === "complete") {
        completed = true;
        callbacks.onComplete(parsed as ChatResponsePayload);
      } else if (eventName === "error") {
        completed = true;
        callbacks.onError(parsed.error || "Analysis failed on the backend.");
      }
    } catch {
      // Ignore partial or malformed keepalive chunks
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";

      for (const block of blocks) {
        if (block.trim()) dispatchEvent(block);
      }
    }

    if (buffer.trim()) {
      dispatchEvent(buffer);
    }

    if (!completed && !signal?.aborted) {
      callbacks.onError(
        "The analysis stream ended before returning results. Try running the query again."
      );
    }
  } catch (err) {
    if (signal?.aborted) return;
    callbacks.onError(
      err instanceof Error ? err.message : "Stream interrupted unexpectedly."
    );
  }
}
