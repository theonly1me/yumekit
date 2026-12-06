import { z } from "zod";
import { exportEntrySchema } from "../exports/exportEntry.js";
import { permissionEntrySchema } from "./permissions/permissionSchemas.js";
import {
  personMessageExtras,
  questionsEntrySchema,
} from "./questions/questionSchemas.js";

const stepSchema = z.object({
  callId: z.string(),
  tool: z.string(),
  state: z.enum(["running", "done", "failed"]),
  capability: z.string().optional(),
  reason: z.string().optional(),
  summary: z.string().optional(),
  progress: z
    .object({
      done: z.number(),
      total: z.number().optional(),
      message: z.string().optional(),
    })
    .optional(),
});

const aboutSchema = z.object({
  sceneId: z.string(),
  clipId: z.string(),
  title: z.string(),
});

export const chatEntrySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("request"),
    id: z.string(),
    text: z.string(),
    details: z.string().optional(),
    about: aboutSchema.nullable(),
    ...personMessageExtras,
  }),
  z.object({
    kind: z.literal("answer"),
    id: z.string(),
    text: z.string(),
    state: z.enum(["running", "done", "stopped", "failed"]),
    steps: z.array(stepSchema),
    summaries: z.array(z.string()).optional(),
    progressTextLength: z.number().int().nonnegative().optional(),
    madeWith: z
      .object({
        program: z.string(),
        model: z.string().optional(),
        effort: z.string().optional(),
      })
      .optional(),
    outside: z.literal(true).optional(),
  }),
  z.object({
    kind: z.literal("change"),
    id: z.string(),
    by: z.enum(["ai", "person"]),
    summary: z.string(),
    undoSteps: z.number().int().min(0),
    undone: z.boolean(),
    quiet: z.literal(true).exactOptional(),
    at: z.string().exactOptional(),
    clipIds: z.array(z.string()).exactOptional(),
  }),
  z.object({ kind: z.literal("notice"), id: z.string(), text: z.string() }),
  z.object({
    kind: z.literal("money"),
    id: z.string(),
    what: z.string(),
    estimateUsd: z.number(),
    leftUsd: z.number(),
    raiseToUsd: z.number(),
    paidCalls: z.number().int().min(0),
    callsThatFit: z.number().int().min(0),
    choice: z.enum(["raise", "fewer", "stop", "replaced"]).nullable(),
  }),
  z.object({
    kind: z.literal("steering"),
    id: z.string(),
    text: z.string(),
    details: z.string().optional(),
    about: aboutSchema.nullable(),
    sentAt: z.string(),
    state: z.enum(["waiting", "read"]),
    ...personMessageExtras,
  }),
  questionsEntrySchema,
  permissionEntrySchema,
  exportEntrySchema,
]);

export const chatFileSchema = z.object({
  sessionId: z.string().nullable(),
  entries: z.array(chatEntrySchema),
  redoChangeIds: z.array(z.string()).default([]),
});

export type ChatEntry = z.infer<typeof chatEntrySchema>;
export type ChatFile = z.infer<typeof chatFileSchema>;
export type RequestEntry = Extract<ChatEntry, { kind: "request" }>;
export type AnswerEntry = Extract<ChatEntry, { kind: "answer" }>;
export type ChangeEntry = Extract<ChatEntry, { kind: "change" }>;
export type SteeringEntry = Extract<ChatEntry, { kind: "steering" }>;
export type MoneyEntry = Extract<ChatEntry, { kind: "money" }>;
export type MoneyChoice = Exclude<MoneyEntry["choice"], "replaced" | null>;
export type RequestAbout = z.infer<typeof aboutSchema>;
export type ChangeAuthor = ChangeEntry["by"];

export type ChatFailureKind =
  | "chat-busy"
  | "no-agent"
  | "agent-signed-out"
  | "no-server-command"
  | "settings-not-valid"
  | "clip-not-found"
  | "change-not-found"
  | "version-not-kept"
  | "reject-blocked"
  | "file-not-found"
  | "questions-closed"
  | "answers-not-valid"
  | "money-warning-not-open"
  | "permission-not-open";

export interface ChatFailure {
  kind: ChatFailureKind;
  message: string;
}

export interface ChatAgent {
  id: string;
  name: string;
  signIn: "signed-in" | "signed-out" | "unknown";
}

export interface ChatView {
  agent: ChatAgent | null;
  state: "idle" | "running";
  entries: ChatEntry[];
}
