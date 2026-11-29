import type { MediaAccess } from "@yumekit/media-access";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  defaultLanguage,
  languageCodes,
  speechModelOf,
  speechModels,
} from "./catalog.ts";
import { errorResult, missingKeyMessage, successResult } from "./results.ts";
import {
  apiFailureMessage,
  synthesizeSpeech,
  type SendRequest,
} from "./sarvamApi.ts";
import { readWavDurationSeconds, writeWavFile } from "./wavFile.ts";

const textLimit = 2500;

export function registerSpeechTool(options: {
  server: McpServer;
  access: MediaAccess | undefined;
  sendRequest: SendRequest;
}): void {
  options.server.registerTool(
    "generate_speech",
    {
      description:
        "Make a WAV file with Sarvam AI Bulbul. Send a line or a section of up to 2,500 characters. Set language_code to the language of the text. Returns no word timings. Uses the Sarvam AI API key of the user and consumes credits.",
      inputSchema: {
        text: z.string().trim().min(1),
        output_directory: z.string().min(1),
        file_stem: z
          .string()
          .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/)
          .refine((value) => !value.includes("..")),
        model: z.string().optional(),
        language_code: z.enum(languageCodes).optional(),
        voice: z.string().optional(),
        speed: z.number().min(0.5).max(2).optional(),
        instructions: z.string().optional(),
      },
    },
    async (...[input, extra]) => {
      const { access, sendRequest } = options;
      if (!access) return errorResult({ message: missingKeyMessage });
      const characters = Array.from(input.text).length;
      if (characters > textLimit) {
        return errorResult({
          message:
            "Sarvam AI accepts up to 2,500 characters per request. Split the text into shorter sections.",
        });
      }
      const model = speechModelOf(input.model);
      if (model === undefined) {
        return errorResult({
          message: `Choose a Sarvam AI model: ${speechModels.map((entry) => entry.id).join(", ")}.`,
        });
      }
      const voice = input.voice ?? model.defaultVoice;
      if (!model.voices.includes(voice)) {
        return errorResult({
          message: `Choose a voice listed for ${model.id} in the Sarvam AI model settings.`,
        });
      }
      if (input.instructions !== undefined) {
        return errorResult({
          message:
            "Sarvam AI Bulbul uses a speaker and speed. Remove instructions and choose a voice in the model settings.",
        });
      }
      const speech = await synthesizeSpeech({
        access,
        sendRequest,
        signal: extra.signal,
        body: {
          text: input.text,
          language_code: input.language_code ?? defaultLanguage,
          model: model.id,
          speaker: voice,
          ...(input.speed === undefined ? {} : { pace: input.speed }),
          output_audio_codec: "wav",
        },
      });
      if (!speech.ok && speech.failure.kind !== "invalid-audio") {
        return errorResult({
          message: apiFailureMessage(speech.failure),
          usageLimitReached:
            speech.failure.kind === "http" && speech.failure.status === 402,
        });
      }
      const duration = speech.ok
        ? readWavDurationSeconds(speech.value)
        : undefined;
      if (!speech.ok || duration === undefined) {
        return errorResult({
          message: "Sarvam AI returned invalid WAV audio. Try again.",
        });
      }
      const file = await writeWavFile({
        directory: input.output_directory,
        fileStem: input.file_stem,
        bytes: speech.value,
      });
      if (!file.ok) return errorResult({ message: file.failure.message });
      return successResult({
        files: [
          { path: file.value, kind: "audio", duration_seconds: duration },
        ],
        cost_usd: (model.usdPerThousandCharacters * characters) / 1000,
        cost_is_estimate: true,
      });
    },
  );
}
