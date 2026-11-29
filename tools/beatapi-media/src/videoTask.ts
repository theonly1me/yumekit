import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requestJson, type ApiFailure, type Connection } from "./beatApi.ts";
import type { Outcome } from "./results.ts";

const videoTask = z.object({
  data: z.object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
    status: z.enum(["queued", "processing", "succeeded", "failed"]),
    poll_after_seconds: z.number().int().positive().nullish(),
    error_code: z
      .string()
      .regex(/^[a-z][a-z0-9_]{0,63}$/)
      .nullish(),
    output: z
      .object({
        media: z.array(z.object({ type: z.string(), url: z.url() })),
      })
      .nullish(),
    usage: z
      .object({
        credits_settled: z.number().nonnegative().nullish(),
      })
      .nullish(),
  }),
});

export const maximumTaskSeconds = 550;

export type Wait = (options: {
  seconds: number;
  signal: AbortSignal;
}) => Promise<unknown>;

type VideoTask = z.infer<typeof videoTask>["data"];

type TaskFailure =
  | { kind: "request-failed"; failure: ApiFailure }
  | { kind: "task-failed"; message: string };

interface FinishedVideo {
  id: string;
  url: string;
  costUsd: number | undefined;
}

function finishedVideo(task: VideoTask): Outcome<FinishedVideo, TaskFailure> {
  const video = task.output?.media.find((entry) => entry.type === "video");
  if (video === undefined) {
    return {
      ok: false,
      failure: {
        kind: "task-failed",
        message: `BeatAPI task ${task.id} finished without a video. Check the task in the dashboard before trying again.`,
      },
    };
  }
  return {
    ok: true,
    value: {
      id: task.id,
      url: video.url,
      costUsd: task.usage?.credits_settled ?? undefined,
    },
  };
}

function failedTask(task: VideoTask): TaskFailure {
  const code = task.error_code ?? "unknown error";
  const message =
    code === "content_policy_violation"
      ? "Change the prompt or reference pictures."
      : "Check the task in the BeatAPI dashboard.";
  return {
    kind: "task-failed",
    message: `BeatAPI task ${task.id} failed (${code}). ${message}`,
  };
}

function stoppedTask(id: string): TaskFailure {
  return {
    kind: "task-failed",
    message: `Stopped waiting for BeatAPI task ${id}. It may still finish and charge credits. Check the task in the BeatAPI dashboard.`,
  };
}

function canPollAgain(failure: ApiFailure): boolean {
  return (
    failure.kind === "connection" ||
    (failure.kind === "http" &&
      (failure.status === 429 || failure.status >= 500))
  );
}

export async function runVideoTask(options: {
  body: Record<string, unknown>;
  connection: Connection;
  wait: Wait;
  reportProgress: (progress: {
    seconds: number;
    message: string;
  }) => Promise<void>;
}): Promise<Outcome<FinishedVideo, TaskFailure>> {
  const { connection } = options;
  const created = await requestJson({
    connection,
    path: "/v1/videos/tasks",
    schema: videoTask,
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify(options.body),
  });
  if (!created.ok) {
    if (created.failure.kind !== "http" || created.failure.status >= 500) {
      return {
        ok: false,
        failure: {
          kind: "task-failed",
          message:
            "BeatAPI did not confirm the new task. Check the dashboard before trying again. The task may still finish and charge credits.",
        },
      };
    }
    return {
      ok: false,
      failure: { kind: "request-failed", failure: created.failure },
    };
  }

  let task = created.value.data;
  const id = task.id;
  let elapsed = 0;
  while (!connection.signal.aborted) {
    if (task.status === "succeeded") return finishedVideo(task);
    if (task.status === "failed")
      return { ok: false, failure: failedTask(task) };
    const seconds = task.poll_after_seconds ?? 8;
    if (elapsed + seconds > maximumTaskSeconds) break;
    await options.reportProgress({
      seconds: elapsed,
      message: `BeatAPI task ${id}: ${task.status}.`,
    });
    try {
      await options.wait({ seconds, signal: connection.signal });
    } catch {
      break;
    }
    elapsed += seconds;
    const polled = await requestJson({
      connection,
      path: `/v1/tasks/${id}`,
      schema: videoTask,
    });
    if (polled.ok && polled.value.data.id === id) {
      task = polled.value.data;
      continue;
    }
    if (!polled.ok && canPollAgain(polled.failure)) continue;
    break;
  }
  return { ok: false, failure: stoppedTask(id) };
}
