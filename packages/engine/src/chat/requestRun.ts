import { randomUUID } from "node:crypto";
import {
  leadInstructionsOf,
  type AgentAdapter,
  type HttpMcpServer,
  type ModelChoice,
  type RunAccess,
  type ServerCommand,
  type Turn,
  type TurnEnd,
} from "@yumekit/brain";
import { resolveEpidemicSoundAccess } from "@yumekit/tools";
import { agentCatalog } from "../agents/agentCatalog.js";
import type { AnswerTracker } from "./answerTracker.js";
import type { ChangeLedger } from "./changeLedger.js";
import type { ChatLog } from "./chatLog.js";
import type { AnswerEntry } from "./chatTypes.js";
import { refusedChoiceTextOf } from "./refusedChoice.js";

export const newConversationNotice = "The AI started a new conversation.";

export function signInMessageOf(adapter: AgentAdapter): string {
  const { program } = agentCatalog[adapter.id];
  const signInStep =
    adapter.id === "cursor"
      ? `Open a terminal and run ${program} login.`
      : `Open a terminal, run ${program} once, and sign in.`;
  return `${adapter.name} is not signed in. ${signInStep} Then try again.`;
}

function noticeOf(options: {
  end: Extract<TurnEnd, { kind: "failed" }>;
  adapter: AgentAdapter;
  choice: ModelChoice;
}): string {
  switch (options.end.reason) {
    case "signed-out":
      return signInMessageOf(options.adapter);
    case "tools":
      return "The AI could not open this project. Close the editor, open it again, and try again.";
    case "program":
      return (
        refusedChoiceTextOf({
          message: options.end.message,
          choice: options.choice,
          role: "lead",
          programName: options.adapter.name,
        }) ?? `The AI stopped with a problem: ${options.end.message}`
      );
  }
}

function answerStateOf(end: TurnEnd): AnswerEntry["state"] {
  return end.kind === "failed" ? "failed" : end.kind;
}

export interface RequestRun {
  adapter: AgentAdapter;
  choice: ModelChoice;
  log: ChatLog;
  ledger: ChangeLedger;
  requestText: string;
  tracker: AnswerTracker;
  serverCommand: ServerCommand;
  workingFolder: string;
  access: RunAccess;
  onTurn: (turn: Turn) => void;
  isStopRequested: () => boolean;
}

async function extraMcpServersOf(
  access: RunAccess,
): Promise<Record<string, HttpMcpServer> | undefined> {
  if (access.kind !== "program") return undefined;
  const epidemic = await resolveEpidemicSoundAccess();
  if (epidemic === undefined) return undefined;
  return {
    "epidemic-sound": {
      type: "http",
      url: `${epidemic.base.replace(/\/+$/, "")}/mcp`,
      headers: epidemic.headers,
    },
  };
}

async function runAttempt(options: {
  run: RequestRun;
  tracker: AnswerTracker;
}): Promise<{ end: TurnEnd; sawSession: boolean }> {
  const { run, tracker } = options;
  let sawSession = false;
  const extraMcpServers = await extraMcpServersOf(run.access);
  const turn = run.adapter.startTurn({
    request: run.requestText,
    sessionId: run.log.sessionId(),
    choice: run.choice,
    access: run.access,
    instructions: leadInstructionsOf({
      agentId: run.adapter.id,
      access: run.access,
    }),
    serverCommand: run.serverCommand,
    ...(extraMcpServers === undefined ? {} : { extraMcpServers }),
    workingFolder: run.workingFolder,
    onEvent: (event) => {
      if (event.type === "session") sawSession = true;
      tracker.onEvent(event);
    },
  });
  run.onTurn(turn);
  return { end: await turn.ended, sawSession };
}

export async function runRequest(run: RequestRun): Promise<void> {
  const { log, ledger } = run;
  ledger.beginRequest();
  const { tracker } = run;
  const resumed = run.log.sessionId() !== undefined;
  let attempt = await runAttempt({ run, tracker });
  const isResumeFailure =
    resumed &&
    !attempt.sawSession &&
    !run.isStopRequested() &&
    attempt.end.kind === "failed" &&
    attempt.end.reason === "program";
  if (isResumeFailure) {
    log.put({ kind: "notice", id: randomUUID(), text: newConversationNotice });
    log.setSessionId(undefined);
    attempt = await runAttempt({ run, tracker });
  }
  const { end } = attempt;
  tracker.finish(answerStateOf(end));
  if (end.kind === "failed") {
    log.put({
      kind: "notice",
      id: randomUUID(),
      text: noticeOf({ end, adapter: run.adapter, choice: run.choice }),
    });
  }
  ledger.endRequest(tracker.changeSummary());
}
