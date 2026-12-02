import type { Edit, EditFailure } from "../edits/index.js";
import { projectFilesOf } from "../folder/projectFiles.js";
import { syncFiles } from "../folder/syncFiles.js";
import type { WordTimings } from "../format/asset.js";
import type { ProjectSnapshot, ProjectState } from "../format/state.js";
import {
  deleteSteps,
  saveHistory,
  saveStep,
  stepsKept,
  type History,
} from "../history/history.js";
import { stateOfStep } from "../history/stepState.js";
import { fail, succeed, type Outcome } from "../outcome.js";
import {
  changedState,
  haveSameContent,
  type ProjectChange,
} from "./changedState.js";
import { createSerialQueue } from "./serialize.js";
import { snapshotOf } from "./snapshot.js";

export type { ProjectChange } from "./changedState.js";

export interface ProjectStore {
  folder: string;
  read: () => ProjectSnapshot;
  applyEdits: (
    edits: Edit[],
  ) => Promise<Outcome<{ revision: number }, EditFailure>>;
  applyChange: (
    change: ProjectChange,
  ) => Promise<Outcome<{ revision: number }, EditFailure>>;
  undo: () => Promise<Outcome<{ revision: number }, "nothing-to-undo">>;
  redo: () => Promise<Outcome<{ revision: number }, "nothing-to-redo">>;
  readEarlier: (
    stepsBack: number,
  ) => Promise<Outcome<ProjectSnapshot, "not-kept">>;
  restoreEarlier: (
    stepsBack: number,
  ) => Promise<Outcome<{ revision: number }, "not-kept">>;
  readAssetWords: (
    assetId: string,
  ) => Promise<Outcome<WordTimings, "not-found">>;
  subscribe: (listener: (snapshot: ProjectSnapshot) => void) => () => void;
}

export function createProjectStore(options: {
  folder: string;
  state: ProjectState;
  history: History;
}): ProjectStore {
  const { folder } = options;
  let state = options.state;
  let files = projectFilesOf(state);
  let history = options.history;
  let snapshot = snapshotOf({ state, revision: history.revision });
  const listeners = new Set<(snapshot: ProjectSnapshot) => void>();
  const serialize = createSerialQueue();

  async function commit(change: {
    state: ProjectState;
    undoSteps: string[];
    redoSteps: string[];
  }): Promise<{ revision: number }> {
    const nextFiles = projectFilesOf(change.state);
    await syncFiles({ folder, previous: files, next: nextFiles });
    const nextHistory = {
      revision: history.revision + 1,
      undoSteps: change.undoSteps,
      redoSteps: change.redoSteps,
    };
    await saveHistory({ folder, history: nextHistory });
    state = change.state;
    files = nextFiles;
    history = nextHistory;
    snapshot = snapshotOf({ state, revision: history.revision });
    for (const listener of listeners) {
      listener(snapshot);
    }
    return { revision: history.revision };
  }

  async function commitAsEdit(
    next: ProjectState,
  ): Promise<Outcome<{ revision: number }, never>> {
    if (haveSameContent({ before: files, after: projectFilesOf(next) })) {
      return succeed({ revision: history.revision });
    }
    const stepId = await saveStep({ folder, files });
    const undoSteps = [...history.undoSteps, stepId];
    const droppedSteps = [
      ...undoSteps.slice(0, -stepsKept),
      ...history.redoSteps,
    ];
    const committed = await commit({
      state: next,
      undoSteps: undoSteps.slice(-stepsKept),
      redoSteps: [],
    });
    await deleteSteps({ folder, stepIds: droppedSteps });
    return succeed(committed);
  }

  async function applyChange(
    change: ProjectChange,
  ): Promise<Outcome<{ revision: number }, EditFailure>> {
    const result = await changedState({ state, change, folder });
    return result.ok ? commitAsEdit(result.value) : result;
  }

  const earlierStepOf = (stepsBack: number) =>
    stepsBack < 1 ? undefined : history.undoSteps.at(-stepsBack);

  async function readEarlier(
    stepsBack: number,
  ): Promise<Outcome<ProjectSnapshot, "not-kept">> {
    const stepId = earlierStepOf(stepsBack);
    if (stepId === undefined) return fail("not-kept");
    const earlier = await stateOfStep({ folder, stepId });
    return succeed(snapshotOf({ state: earlier, revision: history.revision }));
  }

  async function restoreEarlier(
    stepsBack: number,
  ): Promise<Outcome<{ revision: number }, "not-kept">> {
    const stepId = earlierStepOf(stepsBack);
    if (stepId === undefined) return fail("not-kept");
    return commitAsEdit(await stateOfStep({ folder, stepId }));
  }

  async function undo(): Promise<
    Outcome<{ revision: number }, "nothing-to-undo">
  > {
    const stepId = history.undoSteps.at(-1);
    if (stepId === undefined) {
      return fail("nothing-to-undo");
    }
    const redoStepId = await saveStep({ folder, files });
    const committed = await commit({
      state: await stateOfStep({ folder, stepId }),
      undoSteps: history.undoSteps.slice(0, -1),
      redoSteps: [...history.redoSteps, redoStepId],
    });
    await deleteSteps({ folder, stepIds: [stepId] });
    return succeed(committed);
  }

  async function redo(): Promise<
    Outcome<{ revision: number }, "nothing-to-redo">
  > {
    const stepId = history.redoSteps.at(-1);
    if (stepId === undefined) {
      return fail("nothing-to-redo");
    }
    const undoStepId = await saveStep({ folder, files });
    const undoSteps = [...history.undoSteps, undoStepId];
    const committed = await commit({
      state: await stateOfStep({ folder, stepId }),
      undoSteps: undoSteps.slice(-stepsKept),
      redoSteps: history.redoSteps.slice(0, -1),
    });
    await deleteSteps({
      folder,
      stepIds: [stepId, ...undoSteps.slice(0, -stepsKept)],
    });
    return succeed(committed);
  }

  return {
    folder,
    read: () => snapshot,
    applyEdits: (edits) => serialize(() => applyChange({ edits })),
    applyChange: (change) => serialize(() => applyChange(change)),
    undo: () => serialize(undo),
    redo: () => serialize(redo),
    readEarlier: (stepsBack) => serialize(() => readEarlier(stepsBack)),
    restoreEarlier: (stepsBack) => serialize(() => restoreEarlier(stepsBack)),
    readAssetWords: (assetId) => {
      const words = Object.entries(state.words).find(
        ([wordsAssetId]) => wordsAssetId === assetId,
      );
      return Promise.resolve(
        words === undefined ? fail("not-found") : succeed(words[1]),
      );
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
