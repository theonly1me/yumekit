import { z } from "zod";
import { idInput } from "../../inputs.js";
import { wordsFileDescription } from "../wordsFile/index.js";

export const replaceVoiceSpanInput = {
  asset_id: idInput("The id of the speech asset to fix."),
  start_seconds: z
    .number()
    .min(0)
    .describe("The start of the part to replace, in seconds of the voice."),
  end_seconds: z
    .number()
    .min(0)
    .describe("The end of the part to replace, in seconds of the voice."),
  new_audio_path: z
    .string()
    .min(1)
    .optional()
    .describe(
      "The absolute path of an audio file with the new line. Give this or new_audio_asset_id.",
    ),
  new_audio_asset_id: idInput(
    "An audio asset of the project with the new line. Give this or new_audio_path.",
  ).optional(),
  new_text: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "The words of the new line. They get estimated timings over the new audio, and the spoken text of the voice changes to match. Default: the word timings of new_audio_asset_id, when it has them.",
    ),
  new_words_file: z
    .string()
    .min(1)
    .optional()
    .describe(
      `Exact word timings of the new audio, in place of new_text. ${wordsFileDescription}`,
    ),
  new_asset_id: idInput(
    "The id of the fixed speech asset. Default: the asset id followed by -fixed.",
  ).optional(),
  fade_ms: z
    .int()
    .min(0)
    .max(200)
    .optional()
    .describe(
      "The length of each fade at a join, in milliseconds. Default 15.",
    ),
};

export type ReplaceVoiceSpanInput = z.infer<
  z.ZodObject<typeof replaceVoiceSpanInput>
>;
