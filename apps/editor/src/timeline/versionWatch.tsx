import { createContext, useContext, useState, type ReactNode } from "react";
import { z } from "zod";
import type { Chat } from "../chat/useChat.js";
import type { EngineClient } from "../engine/engineClient.js";
import { failureTextOf } from "../tools/requestText.js";
import {
  ChangedClips,
  newestLeadChangeOf,
  type ChangeEntry,
} from "./changedClips.js";

export const changeViews = ["highlights", "compare", "suggestions"] as const;
export type ChangeView = (typeof changeViews)[number];

export interface WatchedVersion {
  changeId: string;
  summary: string;
}

export interface VersionWatch {
  watched: WatchedVersion | undefined;
  watch: (version: WatchedVersion) => void;
  stop: () => void;
  restore: () => Promise<string | undefined>;
  view: ChangeView;
  setView: (view: ChangeView) => void;
  compared: ChangeEntry | undefined;
  suggestedClipIds: readonly string[];
  keep: (clipIds: readonly string[]) => void;
  reject: (clipId: string) => Promise<string | undefined>;
}

const nothingDone = () => Promise.resolve(undefined);

const noWatch: VersionWatch = {
  watched: undefined,
  watch: () => undefined,
  stop: () => undefined,
  restore: nothingDone,
  view: "highlights",
  setView: () => undefined,
  compared: undefined,
  suggestedClipIds: [],
  keep: () => undefined,
  reject: nothingDone,
};

const VersionWatchContext = createContext<VersionWatch>(noWatch);

export function useVersionWatch(): VersionWatch {
  return useContext(VersionWatchContext);
}

export function useChangedClips(): ReadonlySet<string> {
  const changed = useContext(ChangedClips);
  const watch = useVersionWatch();
  return watch.view === "suggestions"
    ? new Set(watch.suggestedClipIds)
    : changed;
}

export function VersionWatchProvider(props: {
  client: EngineClient;
  chat: Chat;
  revision: number;
  children: ReactNode;
}) {
  const { client, chat, revision } = props;
  const [shown, setShown] = useState<WatchedVersion & { revision: number }>();
  const [view, setView] = useState<ChangeView>("highlights");
  const [kept, setKept] = useState<{ changeId: string; clipIds: string[] }>();
  const watched = shown?.revision === revision ? shown : undefined;
  const newest = newestLeadChangeOf(chat.entries);
  const keptNow =
    kept !== undefined && kept.changeId === newest?.id ? kept.clipIds : [];
  const post = async (path: string) => {
    const done = await client.readJson({
      path,
      schema: z.object({}).loose(),
      body: {},
    });
    if (!done.ok) return failureTextOf(done.failure);
    chat.reload();
    return undefined;
  };
  const keep = (clipIds: readonly string[]) => {
    if (newest === undefined) return;
    const changeId = newest.id;
    setKept((current) => ({
      changeId,
      clipIds: [
        ...(current?.changeId === changeId ? current.clipIds : []),
        ...clipIds,
      ],
    }));
  };
  const value: VersionWatch = {
    watched,
    watch: (version) => {
      setShown({ ...version, revision });
    },
    stop: () => {
      setShown(undefined);
    },
    restore: async () => {
      if (watched === undefined) return undefined;
      const failure = await post(
        `/api/chat/changes/${encodeURIComponent(watched.changeId)}/restore`,
      );
      if (failure === undefined) setShown(undefined);
      return failure;
    },
    view,
    setView,
    compared: view === "compare" ? newest : undefined,
    suggestedClipIds:
      view === "suggestions" && newest !== undefined
        ? (newest.clipIds ?? []).filter((clipId) => !keptNow.includes(clipId))
        : [],
    keep,
    reject: async (clipId) => {
      if (newest === undefined) return undefined;
      const failure = await post(
        `/api/chat/changes/${encodeURIComponent(newest.id)}/clips/${encodeURIComponent(clipId)}/reject`,
      );
      if (failure === undefined) keep([clipId]);
      return failure;
    },
  };
  return (
    <VersionWatchContext value={value}>{props.children}</VersionWatchContext>
  );
}
