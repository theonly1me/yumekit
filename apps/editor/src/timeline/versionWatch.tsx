import { createContext, useContext, useState, type ReactNode } from "react";
import { z } from "zod";
import type { Chat } from "../chat/useChat.js";
import type { EngineClient } from "../engine/engineClient.js";
import { failureTextOf } from "../tools/requestText.js";

export interface WatchedVersion {
  changeId: string;
  summary: string;
}

export interface VersionWatch {
  watched: WatchedVersion | undefined;
  watch: (version: WatchedVersion) => void;
  stop: () => void;
  restore: () => Promise<string | undefined>;
}

const noWatch: VersionWatch = {
  watched: undefined,
  watch: () => undefined,
  stop: () => undefined,
  restore: () => Promise.resolve(undefined),
};

const VersionWatchContext = createContext<VersionWatch>(noWatch);

export function useVersionWatch(): VersionWatch {
  return useContext(VersionWatchContext);
}

export function VersionWatchProvider(props: {
  client: EngineClient;
  chat: Chat;
  revision: number;
  children: ReactNode;
}) {
  const { client, chat, revision } = props;
  const [shown, setShown] = useState<WatchedVersion & { revision: number }>();
  const watched = shown?.revision === revision ? shown : undefined;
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
      const restored = await client.readJson({
        path: `/api/chat/changes/${encodeURIComponent(watched.changeId)}/restore`,
        schema: z.object({ restored: z.literal(true) }),
        body: {},
      });
      if (!restored.ok) return failureTextOf(restored.failure);
      setShown(undefined);
      chat.reload();
      return undefined;
    },
  };
  return (
    <VersionWatchContext value={value}>{props.children}</VersionWatchContext>
  );
}
