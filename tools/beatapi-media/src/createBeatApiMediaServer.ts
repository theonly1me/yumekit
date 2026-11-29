import { mediaAccess } from "@yumekit/media-access";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { apiFailureResult, requestJson, type SendRequest } from "./beatApi.ts";
import { catalog, keyVariable } from "./catalog.ts";
import { downloadVideo } from "./downloadVideo.ts";
import { failureResult, missingKeyMessage, successResult } from "./results.ts";
import { uploadImages } from "./uploadImages.ts";
import { planVideo, videoInput } from "./videoInput.ts";
import { maximumTaskSeconds, runVideoTask, type Wait } from "./videoTask.ts";

const usageResponse = z.object({
  data: z.object({ credit_balance: z.number() }),
});

export function createBeatApiMediaServer(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: SendRequest;
  wait: Wait;
}): McpServer {
  const server = new McpServer({
    name: "yumekit-beatapi-media",
    version: "0.0.0",
  });
  const access = mediaAccess({
    environment: options.environment,
    variable: keyVariable,
  });
  const { sendRequest } = options;
  server.registerTool(
    "describe_media_server",
    {
      description:
        "List the BeatAPI key setup, video models, settings, and prices.",
    },
    () => successResult(catalog),
  );
  server.registerTool(
    "check_key",
    { description: "Check the BeatAPI API key with a free usage request." },
    async (extra) => {
      if (!access)
        return successResult({ valid: false, message: missingKeyMessage });
      const checked = await requestJson({
        connection: { access, sendRequest, signal: extra.signal },
        path: "/v1/usage?period=24h",
        schema: usageResponse,
      });
      if (checked.ok)
        return successResult({
          valid: true,
          message: "BeatAPI accepted the API key.",
        });
      if (
        checked.failure.kind === "http" &&
        [401, 403].includes(checked.failure.status)
      ) {
        return successResult({
          valid: false,
          message: `BeatAPI rejected ${keyVariable}. Check the key and its limits in the dashboard.`,
        });
      }
      return apiFailureResult(checked.failure);
    },
  );
  server.registerTool(
    "generate_video",
    {
      description:
        "Make an MP4 with Seedance 2.5 or MAGI-2 through BeatAPI. Use a prompt, frames, or reference pictures. BeatAPI charges for completed clips.",
      inputSchema: videoInput,
    },
    async (...[input, extra]) => {
      if (!access) return failureResult({ message: missingKeyMessage });
      const planned = planVideo(input);
      if (!planned.ok)
        return failureResult({ message: planned.failure.message });
      const plan = planned.value;
      const signal = AbortSignal.any([
        extra.signal,
        AbortSignal.timeout(maximumTaskSeconds * 1000),
      ]);
      const connection = { access, sendRequest, signal };
      const frames = plan.frames.length > 0;
      const uploaded = await uploadImages({
        paths: frames ? plan.frames : plan.references,
        connection,
      });
      if (!uploaded.ok) {
        return uploaded.failure.kind === "invalid-image"
          ? failureResult({ message: uploaded.failure.message })
          : apiFailureResult(uploaded.failure);
      }
      const finished = await runVideoTask({
        body: {
          ...plan.body,
          ...(uploaded.value.length === 0
            ? {}
            : {
                [frames ? "images" : "reference_images"]: uploaded.value,
              }),
        },
        connection,
        wait: options.wait,
        reportProgress: async (progress) => {
          const progressToken = extra._meta?.progressToken;
          if (progressToken === undefined) return;
          await extra.sendNotification({
            method: "notifications/progress",
            params: {
              progressToken,
              progress: progress.seconds,
              message: progress.message,
            },
          });
        },
      });
      if (!finished.ok) {
        return finished.failure.kind === "request-failed"
          ? apiFailureResult(finished.failure.failure)
          : failureResult({ message: finished.failure.message });
      }
      const video = finished.value;
      const saved = await downloadVideo({
        video,
        directory: plan.outputDirectory,
        fileStem: plan.fileStem,
        sendRequest,
        signal,
      });
      if (!saved.ok) return failureResult({ message: saved.failure.message });
      return successResult({
        files: [{ path: saved.value, kind: "video" }],
        ...(video.costUsd === undefined
          ? {}
          : { cost_usd: video.costUsd, cost_is_estimate: false }),
      });
    },
  );
  return server;
}
