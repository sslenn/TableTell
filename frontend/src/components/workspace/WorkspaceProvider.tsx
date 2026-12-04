"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { fetchDatasets } from "@/lib/api";
import type { DatasetSummary } from "@/types/dataset";

interface WorkspaceContextValue {
  datasets: DatasetSummary[];
  loading: boolean;
  error: string | null;
  activeDatasetId: string | null;
  activeDataset: DatasetSummary | null;
  setActiveDatasetId: (id: string) => void;
  refreshDatasets: (selectId?: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_KEY = "tabletell.activeDatasetId";

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeDatasetId, setActiveDatasetIdState] = useState<string | null>(
    null
  );

  const setActiveDatasetId = useCallback((id: string) => {
    setActiveDatasetIdState(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  const applyDatasets = useCallback(
    (list: DatasetSummary[], selectId?: string) => {
      setDatasets(list);

      if (selectId && list.some((d) => d.dataset_id === selectId)) {
        setActiveDatasetId(selectId);
      } else {
        setActiveDatasetIdState((prev) => {
          if (prev && list.some((d) => d.dataset_id === prev)) return prev;
          const saved =
            typeof window !== "undefined"
              ? window.localStorage.getItem(STORAGE_KEY)
              : null;
          if (saved && list.some((d) => d.dataset_id === saved)) return saved;
          return list[0]?.dataset_id ?? null;
        });
      }
    },
    [setActiveDatasetId]
  );

  const refreshDatasets = useCallback(
    async (selectId?: string) => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchDatasets();
        applyDatasets(list, selectId);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load datasets from the backend."
        );
      } finally {
        setLoading(false);
      }
    },
    [applyDatasets]
  );

  useEffect(() => {
    let cancelled = false;
    fetchDatasets()
      .then((list) => {
        if (cancelled) return;
        applyDatasets(list);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load datasets from the backend."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applyDatasets]);

  const activeDataset =
    datasets.find((d) => d.dataset_id === activeDatasetId) ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        datasets,
        loading,
        error,
        activeDatasetId,
        activeDataset,
        setActiveDatasetId,
        refreshDatasets,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
