import type { LoudnessTarget } from "@yumekit/render";
import { z } from "zod";
import { idInput } from "../../inputs.js";
import { wordsFileDescription } from "../wordsFile/index.js";

export const tightenVoiceInput = {
  asset_id: idInput("The id of the speech asset to tighten."),
  new_asset_id: idInput(
    "The id of the new, tighter speech asset. Default: the asset id followed by -tight.",
  ).optional(),
  longest_pause_seconds: z
    .number()
    .min(0.1)
    .max(3)
    .optional()
    .describe(
      "The longest pause to keep, in seconds. A longer pause gets this length. Default 0.35, the pace of a short that keeps moving. Use 0.6 to 0.8 for a calm film.",
    ),
  speed: z
    .number()
    .min(0.8)
    .max(1.5)
    .optional()
    .describe(
      "The speed of the new voice, with the same pitch. Default 1.06, a little faster. Use 1 to keep the speed.",
    ),
  normalize_loudness: z
    .boolean()
    .optional()
    .describe(
      "Default true: set the loudness of the new voice to loudness_lufs. Use false to keep the level of the first voice.",
    ),
  loudness_lufs: z
    .number()
    .min(-30)
    .max(-6)
    .optional()
    .describe("The integrated loudness of the new voice. Default -14 LUFS."),
  true_peak_db: z
    .number()
    .min(-9)
    .max(0)
    .optional()
    .describe("The highest true peak of the new voice. Default -1.5 dBTP."),
  loudness_range: z
    .number()
    .min(1)
    .max(20)
    .optional()
    .describe("The loudness range of the new voice. Default 11 LU."),
  words_file: z
    .string()
    .min(1)
    .optional()
    .describe(
      `Only when the first word timings were an estimate: word timings of the new, tighter audio. ${wordsFileDescription}`,
    ),
  silence_db: z
    .number()
    .min(-70)
    .max(-20)
    .optional()
    .describe(
      "The level in dBFS under which the voice counts as a pause. Default -40. Use -50 for a quiet voice, so the ends of soft words stay.",
    ),
};

export type TightenVoiceInput = z.infer<z.ZodObject<typeof tightenVoiceInput>>;

export function loudnessTargetOf(
  input: TightenVoiceInput,
): LoudnessTarget | undefined {
  return input.normalize_loudness === false
    ? undefined
    : {
        integratedLufs: input.loudness_lufs ?? -14,
        truePeakDecibels: input.true_peak_db ?? -1.5,
        rangeLu: input.loudness_range ?? 11,
      };
}
