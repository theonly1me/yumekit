import { randomUUID } from "node:crypto";
import { leadSentenceOf, personSentenceOf } from "@yumekit/brain";
import { actSummaryOf } from "./actSummary.js";
import type { ChatLog } from "./chatLog.js";
import type { ChangeAuthor, ChangeEntry } from "./chatTypes.js";
import type { StoreCommit, ToolCaller } from "./trackedStore.js";

export const aiChangingSummary = "The AI is changing the project.";

const takeTools = new Set(["open_take", "ready_take"]);
export const agentChangeSummary = "An agent changed the project.";

export interface ChangeLedger {
  onCommit: (commit: StoreCommit) => void;
  beginRequest: (changingSummary?: string) => void;
  endRequest: (summary: string) => void;
  changeOf: (changeId: string) => ChangeEntry | undefined;
}

function summaryOf(caller: ToolCaller | undefined): string {
  if (caller?.by === "ai") {
    return leadSentenceOf(caller.tool) ?? agentChangeSummary;
  }
  return caller?.summary ?? personSentenceOf(caller?.tool ?? "");
}

export function createChangeLedger(log: ChatLog): ChangeLedger {
  let request:
    | {
        changeId: string | undefined;
        isQuiet: boolean;
        changingSummary: string;
      }
    | undefined;
  const changeIdsByAct = new Map<string, string>();
  const toolsByAct = new Map<string, string[]>();
  const changeOf = (changeId: string) =>
    log
      .entries()
      .find(
        (entry): entry is ChangeEntry =>
          entry.kind === "change" && entry.id === changeId,
      );
  let clipIdsNow: string[] = [];
  const addStep = (step: { changeId: string; summary?: string }) => {
    const { changeId, summary } = step;
    const change = changeOf(changeId);
    if (change === undefined) return;
    const clipIds = [...new Set([...(change.clipIds ?? []), ...clipIdsNow])];
    log.put({
      ...change,
      ...(summary === undefined ? {} : { summary }),
      ...(clipIds.length === 0 ? {} : { clipIds }),
      undoSteps: change.undoSteps + 1,
      undone: false,
    });
  };
  const newChange = (options: { by: ChangeAuthor; summary: string }) => {
    const id = randomUUID();
    log.put({
      kind: "change",
      id,
      undoSteps: 1,
      undone: false,
      at: new Date().toISOString(),
      ...(clipIdsNow.length === 0 ? {} : { clipIds: clipIdsNow }),
      ...options,
    });
    return id;
  };
  const recordEdit = (caller: ToolCaller | undefined) => {
    log.clearRedo();
    if (caller?.by === "ai" && request !== undefined) {
      if (request.changeId === undefined) {
        request.changeId = newChange({
          by: "ai",
          summary: request.changingSummary,
        });
      } else addStep({ changeId: request.changeId });
      if (takeTools.has(caller.tool)) request.isQuiet = true;
      const change = changeOf(request.changeId);
      if (request.isQuiet && change !== undefined && change.quiet !== true) {
        log.put({ ...change, quiet: true });
      }
      return;
    }
    if (caller?.changeId !== undefined) {
      addStep({ changeId: caller.changeId });
      return;
    }
    const actId = caller?.actId;
    const actChangeId =
      actId === undefined ? undefined : changeIdsByAct.get(actId);
    if (
      caller !== undefined &&
      actId !== undefined &&
      actChangeId !== undefined &&
      changeOf(actChangeId) !== undefined
    ) {
      const tools = [...(toolsByAct.get(actId) ?? []), caller.tool];
      toolsByAct.set(actId, tools);
      addStep({
        changeId: actChangeId,
        summary: actSummaryOf({ tools, lastSummary: summaryOf(caller) }),
      });
      caller.changeId = actChangeId;
      return;
    }
    const changeId = newChange({
      by: caller?.by ?? "person",
      summary: summaryOf(caller),
    });
    if (caller === undefined) return;
    caller.changeId = changeId;
    if (actId === undefined) return;
    changeIdsByAct.set(actId, changeId);
    toolsByAct.set(actId, [caller.tool]);
  };
  const recordUndo = () => {
    const change = log
      .entries()
      .findLast(
        (entry): entry is ChangeEntry =>
          entry.kind === "change" && !entry.undone && entry.undoSteps > 0,
      );
    if (change === undefined) return;
    const undoSteps = change.undoSteps - 1;
    log.put({ ...change, undoSteps, undone: undoSteps === 0 });
    log.pushRedo(change.id);
  };
  const recordRedo = () => {
    const changeId = log.popRedo();
    if (changeId !== undefined) addStep({ changeId });
  };
  return {
    onCommit: (commit) => {
      clipIdsNow = commit.clipIds;
      switch (commit.kind) {
        case "edit":
          recordEdit(commit.caller);
          return;
        case "undo":
          recordUndo();
          return;
        case "redo":
          recordRedo();
          return;
      }
    },
    beginRequest: (changingSummary) => {
      request = {
        changeId: undefined,
        isQuiet: false,
        changingSummary: changingSummary ?? aiChangingSummary,
      };
    },
    endRequest: (summary) => {
      const changeId = request?.changeId;
      request = undefined;
      if (changeId === undefined) return;
      const change = changeOf(changeId);
      if (change !== undefined) log.put({ ...change, summary });
    },
    changeOf,
  };
}
