import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MediaAccess } from "@yumekit/media-access";
import { z } from "zod";
import { alignModel } from "../catalog.ts";
import {
  apiFailureMessage,
  isOutOfCredits,
  sendToElevenLabs,
  type SendRequest,
} from "../elevenLabsApi.ts";
import { errorResult, missingKeyMessage, successResult } from "../results.ts";

const alignInput = {
  model: z.string().min(1).optional().describe(`Only "${alignModel.id}"`),
  audio_path: z.string().min(1).describe("The audio file to transcribe"),
  text: z
    .string()
    .min(1)
    .describe(
      "The words in the audio. ElevenLabs hears the words itself, and the server does not send them",
    ),
  language: z
    .string()
    .regex(/^[a-z]{2,3}$/)
    .optional()
    .describe(
      "ISO-639-1 or ISO-639-3 code of the spoken language, for example en",
    ),
};

const transcription = z.object({
  words: z.array(
    z.object({
      text: z.string(),
      type: z.string(),
      start: z.number().nullable().optional(),
      end: z.number().nullable().optional(),
    }),
  ),
});

export function registerAlignTool(options: {
  server: McpServer;
  access: MediaAccess | undefined;
  sendRequest: SendRequest;
}): void {
  options.server.registerTool(
    "align_words",
    {
      description: `Return the start and the end of each spoken word in seconds, with the ElevenLabs speech to text model ${alignModel.id}. Writes no file. Uses the ElevenLabs API key of the user and consumes credits.`,
      inputSchema: alignInput,
    },
    async (...[input, extra]) => {
      const { access } = options;
      if (!access) return errorResult({ message: missingKeyMessage });
      if (input.model !== undefined && input.model !== alignModel.id) {
        return errorResult({
          message: `Choose the ElevenLabs model ${alignModel.id}.`,
        });
      }
      const form = new FormData();
      form.append("model_id", alignModel.id);
      form.append("timestamps_granularity", "word");
      form.append("tag_audio_events", "false");
      if (input.language !== undefined)
        form.append("language_code", input.language);
      form.append(
        "file",
        new File(
          [await readFile(input.audio_path)],
          basename(input.audio_path),
        ),
      );
      const sent = await sendToElevenLabs({
        access,
        sendRequest: options.sendRequest,
        signal: extra.signal,
        path: "/v1/speech-to-text",
        form,
      });
      if (!sent.ok) {
        return errorResult({
          message: apiFailureMessage(sent.failure),
          usageLimitReached: isOutOfCredits(sent.failure),
        });
      }
      const parsed = transcription.safeParse(await sent.value.json());
      if (!parsed.success) {
        return errorResult({ message: "ElevenLabs returned no word timings." });
      }
      const words = parsed.data.words.flatMap((word) =>
        word.type === "word" &&
        typeof word.start === "number" &&
        typeof word.end === "number"
          ? [
              {
                text: word.text,
                start_seconds: word.start,
                end_seconds: word.end,
              },
            ]
          : [],
      );
      const lastEnd = words.at(-1)?.end_seconds ?? 0;
      return successResult({
        files: [],
        words,
        cost_usd:
          Math.round((lastEnd / 60) * alignModel.usdPerMinute * 10_000) /
          10_000,
        cost_is_estimate: true,
      });
    },
  );
}
