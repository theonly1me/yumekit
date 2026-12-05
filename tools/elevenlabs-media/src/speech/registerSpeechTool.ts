import type { MediaAccess } from "@yumekit/media-access";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { speechModelOf, speechModels, type SpeechModel } from "../catalog.ts";
import {
  apiFailureMessage,
  isOutOfCredits,
  type SendRequest,
} from "../elevenLabsApi.ts";
import { errorResult, missingKeyMessage, successResult } from "../results.ts";
import type { Voice } from "../voices.ts";
import { speechInput, voiceSettingNames } from "./speechInput.ts";
import { spokenTextOf } from "./spokenText.ts";
import { synthesizeWithTimes } from "./synthesize.ts";
import { secondsOfPcm, wavOfPcm, writeWavFile } from "./wavFile.ts";
import { wordTimesOf } from "./wordTimes.ts";

interface SpeechRequest {
  language_code?: string | undefined;
  instructions?: string | undefined;
}

type VoiceSettings = Partial<
  Record<(typeof voiceSettingNames)[number], number | undefined>
>;

function refusalOf(options: {
  input: SpeechRequest;
  model: SpeechModel;
  characters: number;
}): string | undefined {
  const { input, model, characters } = options;
  if (input.instructions !== undefined) {
    return "ElevenLabs takes no instructions. Write audio tags such as [whispers] in the text for Eleven v3 and v4, or set stability and style.";
  }
  if (input.language_code !== undefined && !model.takesLanguage) {
    return `${model.label} finds the language in the text and takes no language_code. Remove language_code or choose another model.`;
  }
  if (characters > model.characterLimit) {
    return `${model.label} takes up to ${model.characterLimit.toLocaleString("en-US")} characters in one request. Split the text into shorter sections.`;
  }
  return undefined;
}

function voiceSettingsOf(input: VoiceSettings) {
  const entries = voiceSettingNames.flatMap((name) => {
    const value = input[name];
    return value === undefined ? [] : [[name, value] as const];
  });
  return entries.length === 0
    ? {}
    : { voice_settings: Object.fromEntries(entries) };
}

export function registerSpeechTool(options: {
  server: McpServer;
  access: MediaAccess | undefined;
  sendRequest: SendRequest;
  voices: (signal: AbortSignal) => Promise<Voice[]>;
}): void {
  options.server.registerTool(
    "generate_speech",
    {
      description:
        "Make a WAV file with ElevenLabs, with the start and the end of each word for captions. Set voice to a voice id of the voice setting, also a cloned voice of the person. Uses the ElevenLabs API key of the user and consumes credits.",
      inputSchema: speechInput,
    },
    async (...[input, extra]) => {
      const { access, sendRequest } = options;
      if (!access) return errorResult({ message: missingKeyMessage });
      const model = speechModelOf(input.model);
      if (model === undefined) {
        return errorResult({
          message: `Choose an ElevenLabs model: ${speechModels.map((entry) => entry.id).join(", ")}.`,
        });
      }
      const spoken = spokenTextOf({
        text: input.text,
        pronunciations: input.pronunciations ?? {},
      });
      const characters = Array.from(spoken.sentText).length;
      const refusal = refusalOf({ input, model, characters });
      if (refusal !== undefined) return errorResult({ message: refusal });
      const [firstVoice] =
        input.voice === undefined ? await options.voices(extra.signal) : [];
      const voice = input.voice ?? firstVoice?.id;
      if (voice === undefined) {
        return errorResult({
          message:
            "Found no voice in the ElevenLabs account. Set voice to a voice id.",
        });
      }
      const speech = await synthesizeWithTimes({
        access,
        sendRequest,
        signal: extra.signal,
        voice,
        body: {
          text: spoken.sentText,
          model_id: model.id,
          ...(input.language_code === undefined
            ? {}
            : { language_code: input.language_code }),
          ...voiceSettingsOf(input),
        },
      });
      if (!speech.ok) {
        return errorResult(
          speech.failure.kind === "invalid-audio"
            ? { message: "ElevenLabs returned no audio. Try again." }
            : {
                message: apiFailureMessage(speech.failure),
                usageLimitReached: isOutOfCredits(speech.failure),
              },
        );
      }
      const { pcm, alignment } = speech.value;
      const file = await writeWavFile({
        directory: input.output_directory,
        fileStem: input.file_stem,
        bytes: wavOfPcm(pcm),
      });
      if (!file.ok) return errorResult({ message: file.failure });
      const words =
        alignment === undefined
          ? undefined
          : wordTimesOf({ spoken, alignment });
      return successResult({
        files: [
          {
            path: file.value,
            kind: "audio",
            duration_seconds: secondsOfPcm(pcm),
          },
        ],
        ...(words === undefined ? {} : { words }),
        cost_usd: (model.usdPerThousandCharacters * characters) / 1000,
        cost_is_estimate: true,
      });
    },
  );
}
