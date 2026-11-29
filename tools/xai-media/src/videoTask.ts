import { z } from "zod";
import { apiFailureResult, requestJson, type Connection } from "./xaiApi.ts";
import { failureResult, type Outcome } from "./results.ts";

export const maximumTaskSeconds = 550;
export type Wait = (options: {
  seconds: number;
  signal: AbortSignal;
}) => Promise<unknown>;

const secondsBetweenPolls = 5;
const taskId = z.object({
  request_id: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
});
const videoStatus = z.discriminatedUnion("status", [
  z.object({ status: z.literal("pending") }),
  z.object({ status: z.literal(["failed", "expired"]) }),
  z.object({
    status: z.literal("done"),
    video: z.object({
      url: z.url(),
      respect_moderation: z.boolean().optional(),
    }),
    usage: z
      .object({
        cost_in_usd_ticks: z
          .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
          .pipe(z.number().int().nonnegative())
          .optional(),
      })
      .optional(),
  }),
]);

interface FinishedVideo {
  id: string;
  url: string;
  costUsd: number | undefined;
}

export async function runVideoTask(options: {
  body: string;
  connection: Connection;
  wait: Wait;
  reportProgress: (progress: {
    seconds: number;
    message: string;
  }) => Promise<void>;
}): Promise<Outcome<FinishedVideo, ReturnType<typeof failureResult>>> {
  const { connection } = options;
  const created = await requestJson({
    connection,
    path: "/v1/videos/generations",
    schema: taskId,
    body: options.body,
  });
  if (!created.ok) {
    const failure = created.failure;
    const result =
      failure.kind !== "http" || failure.status >= 500
        ? failureResult({
            message:
              "xAI did not confirm the new request. The video may still finish and incur a charge. Check usage in the xAI Console before trying again.",
          })
        : apiFailureResult(failure);
    return { ok: false, failure: result };
  }

  const { request_id: id } = created.value;
  for (
    let elapsed = 0;
    elapsed < maximumTaskSeconds && !connection.signal.aborted;
    elapsed += secondsBetweenPolls
  ) {
    await options.reportProgress({
      seconds: elapsed,
      message: `Waiting for xAI video ${id}.`,
    });
    try {
      await options.wait({
        seconds: secondsBetweenPolls,
        signal: connection.signal,
      });
    } catch {
      break;
    }
    const poll = await requestJson({
      connection,
      path: `/v1/videos/${id}`,
      schema: videoStatus,
    });
    if (!poll.ok) {
      if (
        poll.failure.kind === "http" &&
        poll.failure.status < 500 &&
        poll.failure.status !== 429
      )
        break;
      continue;
    }
    const task = poll.value;
    if (task.status === "pending") continue;
    if (task.status !== "done") {
      return {
        ok: false,
        failure: failureResult({
          message: `xAI video ${id} ${task.status}. Check the request in the xAI Console.`,
        }),
      };
    }
    if (task.video.respect_moderation === false) {
      return {
        ok: false,
        failure: failureResult({
          message: `xAI did not approve video ${id}. Change the prompt or input pictures.`,
        }),
      };
    }
    const cost = task.usage?.cost_in_usd_ticks;
    return {
      ok: true,
      value: {
        id,
        url: task.video.url,
        costUsd: cost === undefined ? undefined : cost / 10_000_000_000,
      },
    };
  }
  return {
    ok: false,
    failure: failureResult({
      message: `Stopped waiting for xAI video ${id}. It may still finish and incur a charge. Check usage in the xAI Console.`,
    }),
  };
}
