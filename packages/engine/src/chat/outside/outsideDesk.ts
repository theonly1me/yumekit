import { randomUUID } from "node:crypto";
import { tellPersonTool } from "@yumekit/harness-mcp";
import { changeSummaryOfTexts } from "../answerTracker.js";
import type { ChangeLedger } from "../changeLedger.js";
import type { ChatLog } from "../chatLog.js";
import type { AnswerEntry } from "../chatTypes.js";
import {
  capabilityOf,
  type AnswerStep,
  type StepProgress,
} from "../stepNotes.js";

export const outsideProgram = "An agent outside the editor";

export const outsideChangeSummary =
  "An agent outside the editor changed the project.";

export const outsideChangingSummary =
  "An agent outside the editor is changing the project.";

export const outsideIdleMilliseconds = 300_000;

const summaryLimit = 140;

export interface OutsideCallResult {
  isError: boolean;
  line: string | undefined;
  reason: string | undefined;
}

export interface OutsideCall {
  onProgress: (progress: StepProgress) => void;
  finish: (result: OutsideCallResult) => void;
}

export interface OutsideDesk {
  noteCall: (call: { tool: string; input: unknown }) => OutsideCall;
  tell: (text: string) => boolean;
  end: () => void;
}

function shortLineOf(line: string | undefined): string | undefined {
  const first = line
    ?.split("\n")
    .find((part) => part.trim() !== "")
    ?.trim();
  if (first === undefined) return undefined;
  return first.length <= summaryLimit
    ? first
    : `${first.slice(0, summaryLimit - 1).trimEnd()}…`;
}

export function createOutsideDesk(options: {
  log: ChatLog;
  ledger: ChangeLedger;
  isRequestOn: () => boolean;
  idleMilliseconds?: number;
}): OutsideDesk {
  const { log, ledger } = options;
  const idleMilliseconds = options.idleMilliseconds ?? outsideIdleMilliseconds;
  let answer: AnswerEntry | undefined;
  let told: string[] = [];
  let runningCalls = 0;
  let idleTimer: NodeJS.Timeout | undefined;
  const put = (next: AnswerEntry) => {
    answer = next;
    log.put(next);
  };
  const end = () => {
    if (idleTimer !== undefined) clearTimeout(idleTimer);
    idleTimer = undefined;
    if (answer === undefined) return;
    put({
      ...answer,
      state: "done",
      steps: answer.steps.map((step) =>
        step.state === "running" ? { ...step, state: "failed" } : step,
      ),
    });
    answer = undefined;
    const summary = changeSummaryOfTexts(told);
    ledger.endRequest(told.length === 0 ? outsideChangeSummary : summary);
    told = [];
    runningCalls = 0;
  };
  const waitForIdle = () => {
    if (idleTimer !== undefined) clearTimeout(idleTimer);
    idleTimer =
      runningCalls > 0 ? undefined : setTimeout(end, idleMilliseconds).unref();
  };
  const started = (): AnswerEntry => {
    if (answer !== undefined) return answer;
    ledger.beginRequest(outsideChangingSummary);
    const entry: AnswerEntry = {
      kind: "answer",
      id: randomUUID(),
      text: "",
      state: "running",
      steps: [],
      madeWith: { program: outsideProgram },
      outside: true,
    };
    put(entry);
    return entry;
  };
  const updateStep = (options: {
    callId: string;
    change: (step: AnswerStep) => AnswerStep;
  }) => {
    if (answer === undefined) return;
    put({
      ...answer,
      steps: answer.steps.map((step) =>
        step.callId === options.callId ? options.change(step) : step,
      ),
    });
  };
  return {
    noteCall: ({ tool, input }) => {
      const current = started();
      const callId = randomUUID();
      const capability = capabilityOf({ tool, input });
      runningCalls += 1;
      waitForIdle();
      put({
        ...current,
        steps: [
          ...current.steps,
          {
            callId,
            tool,
            state: "running",
            ...(capability === undefined ? {} : { capability }),
          },
        ],
      });
      return {
        onProgress: (progress) => {
          updateStep({ callId, change: (step) => ({ ...step, progress }) });
        },
        finish: (result) => {
          const summary = shortLineOf(result.line);
          updateStep({
            callId,
            change: (step) => ({
              ...step,
              state: result.isError ? "failed" : "done",
              ...(result.reason === undefined ? {} : { reason: result.reason }),
              ...(summary === undefined ? {} : { summary }),
            }),
          });
          runningCalls = Math.max(0, runningCalls - 1);
          waitForIdle();
        },
      };
    },
    tell: (text) => {
      if (options.isRequestOn()) return false;
      const current = started();
      told = [...told, text];
      put({
        ...current,
        steps: [
          ...current.steps,
          {
            callId: randomUUID(),
            tool: tellPersonTool,
            state: "done",
            summary: text,
          },
        ],
      });
      waitForIdle();
      return true;
    },
    end,
  };
}
