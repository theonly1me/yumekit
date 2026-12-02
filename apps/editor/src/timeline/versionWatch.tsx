import { createContext, useContext, useState, type ReactNode } from "react";
import { z } from "zod";
import type { Chat } from "../chat/useChat.js";
import type { EngineClient } from "../engine/engineClient.js";
import { failureTextOf } from "../tools/requestText.js";
import {
  clipIdsOn,
  CutOutput,
  keysOn,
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
  newest: ChangeEntry | undefined;
  compared: ChangeEntry | undefined;
  suggestedKeys: readonly string[];
  keep: (keys: readonly string[]) => void;
  reject: (key: string) => Promise<string | undefined>;
}

const nothingDone = () => Promise.resolve(undefined);

const noWatch: VersionWatch = {
  watched: undefined,
  watch: () => undefined,
  stop: () => undefined,
  restore: nothingDone,
  view: "highlights",
  setView: () => undefined,
  newest: undefined,
  compared: undefined,
  suggestedKeys: [],
  keep: () => undefined,
  reject: nothingDone,
};

const VersionWatchContext = createContext<VersionWatch>(noWatch);

export function useVersionWatch(): VersionWatch {
  return useContext(VersionWatchContext);
}

export function useCutOutput(): string {
  return useContext(CutOutput);
}

export function useSuggestedKeys(): string[] {
  const outputId = useCutOutput();
  return keysOn({ keys: useVersionWatch().suggestedKeys, outputId });
}

export function useChangedClips(): ReadonlySet<string> {
  const outputId = useCutOutput();
  const watch = useVersionWatch();
  const keys =
    watch.view === "suggestions"
      ? watch.suggestedKeys
      : (watch.newest?.clipIds ?? []);
  return new Set(clipIdsOn({ keys, outputId }));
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
  const [kept, setKept] = useState<{ changeId: string; keys: string[] }>();
  const watched = shown?.revision === revision ? shown : undefined;
  const newest = newestLeadChangeOf(chat.entries);
  const keptNow =
    kept !== undefined && kept.changeId === newest?.id ? kept.keys : [];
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
  const keep = (keys: readonly string[]) => {
    if (newest === undefined) return;
    const changeId = newest.id;
    setKept((current) => ({
      changeId,
      keys: [...(current?.changeId === changeId ? current.keys : []), ...keys],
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
    newest,
    compared: view === "compare" ? newest : undefined,
    suggestedKeys:
      view === "suggestions" && newest !== undefined
        ? (newest.clipIds ?? []).filter((key) => !keptNow.includes(key))
        : [],
    keep,
    reject: async (key) => {
      const clipId = key.split("/").at(-1) ?? key;
      if (newest === undefined) return undefined;
      const failure = await post(
        `/api/chat/changes/${encodeURIComponent(newest.id)}/clips/${encodeURIComponent(clipId)}/reject`,
      );
      if (failure === undefined) keep([key]);
      return failure;
    },
  };
  return (
    <VersionWatchContext value={value}>{props.children}</VersionWatchContext>
  );
}
