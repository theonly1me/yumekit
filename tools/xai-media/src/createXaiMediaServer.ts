import { mediaAccess } from "@yumekit/media-access";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { catalog, keyVariable } from "./catalog.ts";
import { downloadVideo } from "./downloadVideo.ts";
import { failureResult, missingKeyMessage, successResult } from "./results.ts";
import { prepareVideo, videoInput } from "./videoInput.ts";
import { maximumTaskSeconds, runVideoTask, type Wait } from "./videoTask.ts";
import { apiFailureResult, requestJson, type SendRequest } from "./xaiApi.ts";

const models = z.object({ models: z.array(z.object({ id: z.string() })) });

export function createXaiMediaServer(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: SendRequest;
  wait: Wait;
}): McpServer {
  const server = new McpServer({ name: "yumekit-xai-media", version: "0.0.0" });
  const access = mediaAccess({
    environment: options.environment,
    variable: "XAI_API_KEY",
  });
  const { sendRequest } = options;
  server.registerTool(
    "describe_media_server",
    {
      description:
        "List the xAI key setup, Grok Imagine video models, settings, and prices.",
    },
    () => successResult(catalog),
  );
  server.registerTool(
    "check_key",
    {
      description:
        "Check the xAI inference key with a free request for video models.",
    },
    async (extra) => {
      if (!access)
        return successResult({ valid: false, message: missingKeyMessage });
      const checked = await requestJson({
        connection: { access, sendRequest, signal: extra.signal },
        path: "/v1/video-generation-models",
        schema: models,
      });
      if (checked.ok)
        return successResult({
          valid: true,
          message: "xAI accepted the API key.",
        });
      if (
        checked.failure.kind === "http" &&
        [401, 403].includes(checked.failure.status)
      ) {
        return successResult({
          valid: false,
          message: `xAI refused ${keyVariable}. Check the key and its permissions in the xAI Console.`,
        });
      }
      return apiFailureResult(checked.failure);
    },
  );
  server.registerTool(
    "generate_video",
    {
      description:
        "Generate an MP4 with Grok Imagine Video 1.5 or Lite through xAI. xAI charges for generation and input pictures.",
      inputSchema: videoInput,
    },
    async (...[input, extra]) => {
      if (!access) return failureResult({ message: missingKeyMessage });
      const prepared = await prepareVideo(input);
      if (!prepared.ok)
        return failureResult({ message: prepared.failure.message });
      const signal = AbortSignal.any([
        extra.signal,
        AbortSignal.timeout(maximumTaskSeconds * 1000),
      ]);
      const finished = await runVideoTask({
        body: JSON.stringify(prepared.value),
        connection: { access, sendRequest, signal },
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
      if (!finished.ok) return finished.failure;
      const video = finished.value;
      const saved = await downloadVideo({
        video,
        directory: input.output_directory,
        fileStem: input.file_stem,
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
