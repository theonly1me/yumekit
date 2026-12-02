import type { Outcome } from "../engineTypes.js";
import type { ChatLog } from "./chatLog.js";
import type { ChangeEntry, ChatFailure } from "./chatTypes.js";
import type { TrackedStore } from "./trackedStore.js";
import { stepsBeforeChangeOf } from "./undoChange.js";

const versionNotKept: ChatFailure = {
  kind: "version-not-kept",
  message:
    "The project history no longer keeps the version before this change.",
};

export function restoreSummaryOf(summary: string): string {
  return `Went back to the version before: ${summary}`;
}

export async function restoreChangeWith(options: {
  changeId: string;
  log: ChatLog;
  tracked: TrackedStore;
}): Promise<Outcome<{ restored: true }, ChatFailure>> {
  const { changeId, log, tracked } = options;
  const steps = stepsBeforeChangeOf(options);
  if (!steps.ok) return steps;
  const change = log
    .entries()
    .find(
      (entry): entry is ChangeEntry =>
        entry.kind === "change" && entry.id === changeId,
    );
  const restored = await tracked.runCall({
    caller: {
      by: "person",
      tool: "restore_version",
      summary: restoreSummaryOf(change?.summary ?? "a change"),
    },
    call: () => tracked.store.restoreEarlier(steps.value),
  });
  return restored.ok
    ? { ok: true, value: { restored: true } }
    : { ok: false, failure: versionNotKept };
}
