import type { EditFailure } from "../edits/editFailure.js";
import type { ProjectState } from "../format/state.js";
import { changedLockedShots } from "./lockedChanges.js";

export const shotLockedFailureKind = "shot-is-locked";

export function lockedShotFailureOf(options: {
  before: ProjectState;
  after: ProjectState;
  editCount: number;
}): EditFailure | undefined {
  const shotIds = changedLockedShots(options);
  if (shotIds.length === 0) return undefined;
  return {
    kind: shotLockedFailureKind,
    editIndex: Math.max(0, options.editCount - 1),
    message: `The person locked ${shotIds.length === 1 ? "this shot" : "these shots"}: ${shotIds.join(", ")}. Only the person locks, unlocks, or changes a locked shot. Ask the person before you change it.`,
    shotIds,
  };
}
