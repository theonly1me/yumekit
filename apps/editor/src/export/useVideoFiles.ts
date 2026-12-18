import { useEffect, useRef, useState } from "react";
import type { EngineClient } from "../engine/engineClient.js";
import type { FileLink, ListedVideoFile } from "./videoFileSchemas.js";

export function uniqueVideoFilesOf(
  files: readonly ListedVideoFile[],
): ListedVideoFile[] {
  const chosen = new Map<string, ListedVideoFile>();
  for (const file of files) {
    const existing = chosen.get(file.fileName);
    if (existing === undefined) {
      chosen.set(file.fileName, file);
      continue;
    }
    if (existing.folder === "renders" && file.folder === "exports") {
      chosen.set(file.fileName, file);
    }
  }
  return [...chosen.values()];
}

export function useVideoFiles(client: EngineClient): {
  files: ListedVideoFile[];
  uniqueFiles: ListedVideoFile[];
  newVideoTick: number;
} {
  const [files, setFiles] = useState<ListedVideoFile[]>([]);
  const [newVideoTick, setNewVideoTick] = useState(0);
  const initialized = useRef(false);
  const latestKey = useRef<string | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const load = () => {
      client
        .videoFiles()
        .then((reply) => {
          if (!active || !reply.ok) return;
          const next = reply.value.files;
          const top = next[0];
          const topKey =
            top === undefined
              ? undefined
              : `${top.folder}/${top.fileName}:${top.modifiedAt}`;
          if (
            initialized.current &&
            topKey !== undefined &&
            topKey !== latestKey.current
          ) {
            setNewVideoTick((count) => count + 1);
          }
          initialized.current = true;
          latestKey.current = topKey;
          setFiles(next);
        })
        .catch(() => undefined);
    };
    load();
    const stop = client.events.listen((event) => {
      if (
        event.type === "exports-changed" ||
        event.type === "connection-opened" ||
        (event.type === "chat-changed" &&
          event.entry.kind === "export" &&
          event.entry.state === "done")
      ) {
        load();
      }
    });
    return () => {
      active = false;
      stop();
    };
  }, [client]);

  return { files, uniqueFiles: uniqueVideoFilesOf(files), newVideoTick };
}

export function useFileLink(options: {
  client: EngineClient;
  folder: "exports" | "renders" | undefined;
  fileName: string | undefined;
  version?: string | undefined;
}): FileLink | undefined {
  const { client, folder, fileName, version } = options;
  const [loaded, setLoaded] = useState<{
    key: string;
    link: FileLink;
  }>();
  const key =
    folder === undefined || fileName === undefined
      ? undefined
      : `${folder}/${fileName}:${version ?? ""}`;

  useEffect(() => {
    if (folder === undefined || fileName === undefined || key === undefined) {
      return;
    }
    let active = true;
    client
      .fileLink({ folder, fileName })
      .then((reply) => {
        if (!active || !reply.ok) return;
        setLoaded({ key, link: reply.value });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [client, folder, fileName, key]);

  return loaded !== undefined && loaded.key === key ? loaded.link : undefined;
}
