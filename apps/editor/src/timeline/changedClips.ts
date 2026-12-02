import { createContext, useContext } from "react";
import type { ChatEntry } from "../chat/chatSchemas.js";

type ChangeEntry = Extract<ChatEntry, { kind: "change" }>;

export function changeEntriesOf(entries: readonly ChatEntry[]): ChangeEntry[] {
  return entries.filter(
    (entry): entry is ChangeEntry => entry.kind === "change",
  );
}

export function newestLeadChangeOf(
  entries: readonly ChatEntry[],
): ChangeEntry | undefined {
  return changeEntriesOf(entries).findLast(
    (entry) =>
      entry.by === "ai" && !entry.undone && (entry.clipIds ?? []).length > 0,
  );
}

export const ChangedClips = createContext<ReadonlySet<string>>(new Set());

export function useChangedClips(): ReadonlySet<string> {
  return useContext(ChangedClips);
}
