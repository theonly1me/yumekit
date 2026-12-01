import { z } from "zod";
import type { BrainEvent, StreamParser, StreamStep } from "../brainTypes.js";
import { jsonLineOf } from "../program/jsonLine.js";

const agentMessageSchema = z.looseObject({
  type: z.literal("agent_message"),
  text: z.string(),
});

const summarySchema = z.object({
  type: z.literal("reasoning"),
  text: z.string().trim().min(1),
});

const callSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("mcp_tool_call"),
    id: z.string(),
    tool: z.string(),
    arguments: z.unknown(),
    status: z.string(),
    error: z.unknown(),
  }),
  z.object({
    type: z.enum(["command_execution", "file_change", "web_search"]),
    id: z.string(),
    status: z.string().optional(),
    exit_code: z.number().nullable().optional(),
  }),
]);

const codexLineSchema = z.union([
  z.looseObject({ type: z.literal("thread.started"), thread_id: z.string() }),
  z.looseObject({
    type: z.enum(["item.started", "item.completed"]),
    item: z.unknown(),
  }),
  z.looseObject({ type: z.literal("turn.completed") }),
  z.looseObject({
    type: z.literal("turn.failed"),
    error: z.looseObject({ message: z.string() }).optional(),
  }),
]);

const nothing: StreamStep = { events: [] };

const nestedErrorSchema = z.looseObject({
  error: z.looseObject({ message: z.string().min(1) }),
});

function failureMessageOf(message: string | undefined): string {
  if (message === undefined) return "Codex stopped with an error.";
  const nested = nestedErrorSchema.safeParse(jsonLineOf(message));
  return nested.success ? nested.data.error.message : message;
}

function itemEvents(options: {
  item: unknown;
  isCompleted: boolean;
  seen: Set<string>;
}): BrainEvent[] {
  const message = agentMessageSchema.safeParse(options.item);
  if (message.success && options.isCompleted) {
    return [{ type: "text", text: message.data.text, isPart: false }];
  }
  const summary = summarySchema.safeParse(options.item);
  if (summary.success && options.isCompleted) {
    return [{ type: "reasoning-summary", text: summary.data.text }];
  }
  const parsed = callSchema.safeParse(options.item);
  if (!parsed.success) return [];
  const call = parsed.data;
  const events: BrainEvent[] = [];
  if (!options.seen.has(call.id)) {
    options.seen.add(call.id);
    events.push({
      type: "tool-started",
      callId: call.id,
      tool: call.type === "mcp_tool_call" ? call.tool : call.type,
      input: call.type === "mcp_tool_call" ? call.arguments : undefined,
    });
  }
  if (options.isCompleted) {
    const ok =
      call.type === "mcp_tool_call"
        ? call.status === "completed" &&
          (call.error === null || call.error === undefined)
        : call.status !== "failed" && (call.exit_code ?? 0) === 0;
    events.push({ type: "tool-finished", callId: call.id, ok });
  }
  return events;
}

export function createCodexStreamParser(): StreamParser {
  const seen = new Set<string>();
  return {
    readLine: (text) => {
      const parsed = codexLineSchema.safeParse(jsonLineOf(text));
      if (!parsed.success) return nothing;
      const line = parsed.data;
      switch (line.type) {
        case "thread.started":
          return {
            events: [{ type: "session", sessionId: line.thread_id }],
          };
        case "item.started":
        case "item.completed":
          return {
            events: itemEvents({
              item: line.item,
              seen,
              isCompleted: line.type === "item.completed",
            }),
          };
        case "turn.completed":
          return { events: [], end: { kind: "done" } };
        case "turn.failed":
          return {
            events: [],
            end: {
              kind: "failed",
              reason: "program",
              message: failureMessageOf(line.error?.message),
            },
          };
      }
    },
    endOf: ({ stopRequested }) =>
      stopRequested
        ? { kind: "stopped" }
        : {
            kind: "failed",
            reason: "program",
            message: "Codex stopped before it answered.",
          },
  };
}
