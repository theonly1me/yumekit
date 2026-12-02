import { AsyncLocalStorage } from "node:async_hooks";
import type { Outcome, ProjectSnapshot, ProjectStore } from "@yumekit/project";
import { changedClipIdsOf } from "./changedClips.js";
import type { ChangeAuthor } from "./chatTypes.js";

export interface ToolCaller {
  by: ChangeAuthor;
  tool: string;
  summary?: string;
  actId?: string;
  changeId?: string;
}

export interface StoreCommit {
  kind: "edit" | "undo" | "redo";
  caller: ToolCaller | undefined;
  clipIds: string[];
}

export interface TrackedStore {
  store: ProjectStore;
  runCall: <Value>(options: {
    caller: ToolCaller;
    call: () => Promise<Value>;
  }) => Promise<Value>;
  onCommit: (listener: (commit: StoreCommit) => void) => void;
  callerNow: () => ToolCaller | undefined;
}

export function trackStore(store: ProjectStore): TrackedStore {
  const callers = new AsyncLocalStorage<ToolCaller>();
  let lastRevision = store.read().revision;
  let listener: (commit: StoreCommit) => void = () => undefined;
  const reportIfCommitted = <Failure>(options: {
    kind: StoreCommit["kind"];
    result: Outcome<{ revision: number }, Failure>;
    before: ProjectSnapshot;
  }) => {
    const { result } = options;
    if (!result.ok || result.value.revision <= lastRevision) return;
    lastRevision = result.value.revision;
    listener({
      kind: options.kind,
      caller: callers.getStore(),
      clipIds: changedClipIdsOf({
        before: options.before,
        after: store.read(),
      }),
    });
  };
  return {
    store: {
      ...store,
      applyEdits: async (edits) => {
        const before = store.read();
        const result = await store.applyEdits(edits);
        reportIfCommitted({ kind: "edit", result, before });
        return result;
      },
      applyChange: async (change) => {
        const before = store.read();
        const result = await store.applyChange(change);
        reportIfCommitted({ kind: "edit", result, before });
        return result;
      },
      undo: async () => {
        const before = store.read();
        const result = await store.undo();
        reportIfCommitted({ kind: "undo", result, before });
        return result;
      },
      restoreEarlier: async (stepsBack) => {
        const before = store.read();
        const result = await store.restoreEarlier(stepsBack);
        reportIfCommitted({ kind: "edit", result, before });
        return result;
      },
      redo: async () => {
        const before = store.read();
        const result = await store.redo();
        reportIfCommitted({ kind: "redo", result, before });
        return result;
      },
    },
    runCall: ({ caller, call }) => callers.run(caller, call),
    onCommit: (next) => {
      listener = next;
    },
    callerNow: () => callers.getStore(),
  };
}
