import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

const targetStatusSchema = z.object({
  connected: z.boolean(),
  account: z.string().optional(),
  connectUrl: z.string().min(1),
});

const uploadResultSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    url: z.string().min(1),
    fileName: z.string().min(1),
  }),
  z.object({
    ok: z.literal(false),
    message: z.string().min(1),
    connectUrl: z.string().min(1).optional(),
  }),
]);

export type HostTargetStatus = z.infer<typeof targetStatusSchema>;
export type HostUploadResult = z.infer<typeof uploadResultSchema>;

export interface HostExportTarget {
  id: string;
  label: string;
  connectLabel: string;
  readStatus: () => Promise<HostTargetStatus | undefined>;
  upload: (options: {
    folder: "exports" | "renders";
    fileName: string;
  }) => Promise<HostUploadResult>;
}

export interface HostBridge {
  isRemote: boolean;
  exportTargets: HostExportTarget[];
}

declare global {
  interface Window {
    yumekitHost?: unknown;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseTarget(candidate: unknown): HostExportTarget | undefined {
  if (!isRecord(candidate)) return undefined;
  const { id, label, connectLabel, status, upload } = candidate;
  if (
    typeof id !== "string" ||
    typeof label !== "string" ||
    typeof connectLabel !== "string" ||
    typeof status !== "function" ||
    typeof upload !== "function"
  ) {
    return undefined;
  }
  const readRawStatus: unknown = status;
  const runRawUpload: unknown = upload;
  if (
    typeof readRawStatus !== "function" ||
    typeof runRawUpload !== "function"
  ) {
    return undefined;
  }
  return {
    id,
    label,
    connectLabel,
    readStatus: async () => {
      try {
        const raw: unknown = await Reflect.apply(readRawStatus, candidate, []);
        const parsed = targetStatusSchema.safeParse(raw);
        return parsed.success ? parsed.data : undefined;
      } catch {
        return undefined;
      }
    },
    upload: async (options) => {
      try {
        const raw: unknown = await Reflect.apply(runRawUpload, candidate, [
          options,
        ]);
        const parsed = uploadResultSchema.safeParse(raw);
        return parsed.success
          ? parsed.data
          : { ok: false, message: "Upload returned an unexpected response." };
      } catch (error: unknown) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}

export function readHostBridge(): HostBridge {
  const host = typeof window === "undefined" ? undefined : window.yumekitHost;
  if (!isRecord(host)) return { isRemote: false, exportTargets: [] };
  const rawTargets = Array.isArray(host["exportTargets"])
    ? host["exportTargets"]
    : [];
  const exportTargets: HostExportTarget[] = [];
  for (const item of rawTargets) {
    const parsed = parseTarget(item);
    if (parsed !== undefined) exportTargets.push(parsed);
  }
  return { isRemote: host["isRemote"] === true, exportTargets };
}

export function useHostBridge(): {
  isRemote: boolean;
  targets: HostExportTarget[];
  statuses: ReadonlyMap<string, HostTargetStatus>;
  refreshStatuses: () => void;
} {
  const [bridge, setBridge] = useState<HostBridge>(() => readHostBridge());
  const [statuses, setStatuses] = useState<
    ReadonlyMap<string, HostTargetStatus>
  >(() => new Map());

  const loadStatuses = useCallback((targets: HostExportTarget[]) => {
    Promise.all(
      targets.map(async (target) => {
        const status = await target.readStatus();
        return status === undefined
          ? undefined
          : ([target.id, status] as const);
      }),
    )
      .then((entries) => {
        const next = new Map<string, HostTargetStatus>();
        for (const entry of entries) {
          if (entry !== undefined) next.set(entry[0], entry[1]);
        }
        setStatuses(next);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const sync = () => {
      const next = readHostBridge();
      setBridge(next);
      if (next.exportTargets.length > 0) loadStatuses(next.exportTargets);
    };
    sync();
    window.addEventListener("focus", sync);
    window.addEventListener("yumekit-host-ready", sync);
    return () => {
      window.removeEventListener("focus", sync);
      window.removeEventListener("yumekit-host-ready", sync);
    };
  }, [loadStatuses]);

  return {
    isRemote: bridge.isRemote,
    targets: bridge.exportTargets,
    statuses,
    refreshStatuses: () => {
      loadStatuses(bridge.exportTargets);
    },
  };
}
