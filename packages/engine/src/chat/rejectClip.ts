import type { Edit, ProjectSnapshot } from "@yumekit/project";
import type { Outcome } from "../engineTypes.js";
import type { ChatLog } from "./chatLog.js";
import type { ChatFailure } from "./chatTypes.js";
import type { TrackedStore } from "./trackedStore.js";
import { stepsBeforeChangeOf } from "./undoChange.js";

export const rejectSummary = "You rejected the lead's change to one clip.";

function placeOf(options: {
  snapshot: ProjectSnapshot;
  outputId: string;
  clipId: string;
}) {
  const timeline = options.snapshot.timelines.find(
    (each) => each.outputId === options.outputId,
  );
  for (const track of timeline?.tracks ?? []) {
    const clip = track.clips.find((each) => each.id === options.clipId);
    if (clip !== undefined) return { trackId: track.id, clip };
  }
  return undefined;
}

export function rejectEditsOf(options: {
  earlier: ProjectSnapshot;
  current: ProjectSnapshot;
  clipId: string;
}): Edit[] {
  const { earlier, current, clipId } = options;
  return current.timelines.flatMap(({ outputId }) => {
    const now = placeOf({ snapshot: current, outputId, clipId });
    const was = placeOf({ snapshot: earlier, outputId, clipId });
    if (now === undefined) return [];
    if (JSON.stringify(now) === JSON.stringify(was)) return [];
    const removed: Edit = { kind: "removeClip", outputId, clipId };
    return was === undefined
      ? [removed]
      : [
          removed,
          { kind: "addClip", outputId, trackId: was.trackId, clip: was.clip },
        ];
  });
}

function failure(message: string): Outcome<never, ChatFailure> {
  return { ok: false, failure: { kind: "reject-blocked", message } };
}

export async function rejectClipWith(options: {
  changeId: string;
  clipId: string;
  log: ChatLog;
  tracked: TrackedStore;
}): Promise<Outcome<{ rejected: true }, ChatFailure>> {
  const { tracked, clipId } = options;
  const steps = stepsBeforeChangeOf(options);
  if (!steps.ok) return steps;
  const earlier = await tracked.store.readEarlier(steps.value);
  if (!earlier.ok) {
    return failure("The project history no longer keeps this change.");
  }
  const edits = rejectEditsOf({
    earlier: earlier.value,
    current: tracked.store.read(),
    clipId,
  });
  if (edits.length === 0) {
    return failure("This clip is the same as before the change.");
  }
  const applied = await tracked.runCall({
    caller: { by: "person", tool: "reject_clip", summary: rejectSummary },
    call: () => tracked.store.applyEdits(edits),
  });
  return applied.ok
    ? { ok: true, value: { rejected: true } }
    : failure(
        `The clip cannot go back to where it was: ${applied.failure.message}`,
      );
}
