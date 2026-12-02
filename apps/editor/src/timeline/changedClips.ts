import { createContext } from "react";
import type { ChatEntry } from "../chat/chatSchemas.js";

export type ChangeEntry = Extract<ChatEntry, { kind: "change" }>;

export const CutOutput = createContext("");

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

export function clipIdOfKey(options: {
  key: string;
  outputId: string;
}): string | undefined {
  const [first, second] = options.key.split("/");
  if (second === undefined) return first;
  return first === options.outputId ? second : undefined;
}

export function keysOn(options: {
  keys: readonly string[];
  outputId: string;
}): string[] {
  return options.keys.filter(
    (key) => clipIdOfKey({ key, outputId: options.outputId }) !== undefined,
  );
}

export function clipIdsOn(options: {
  keys: readonly string[];
  outputId: string;
}): string[] {
  return keysOn(options).flatMap((key) => {
    const clipId = clipIdOfKey({ key, outputId: options.outputId });
    return clipId === undefined ? [] : [clipId];
  });
}
