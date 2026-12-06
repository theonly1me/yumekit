import type { JsonObject } from "@yumekit/project";
import { z } from "zod";

const colorInput = (description: string) =>
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/, "must be #rrggbb or #rrggbbaa")
    .optional()
    .describe(description);

const shareInput = (description: string) =>
  z.number().min(0).max(0.4).optional().describe(description);

export const captionStyleInput = z
  .strictObject({
    words_per_caption: z
      .int()
      .min(1)
      .max(8)
      .optional()
      .describe(
        "The most words in one caption, 1 to 8. Default 3. A caption also ends at the end of a sentence or a clause, at a pause, and before it passes one line.",
      ),
    font: z
      .string()
      .optional()
      .describe(
        '"display" or "body" for a font of the look, or the family of a font of the project from set_fonts. Default "display".',
      ),
    weight: z
      .int()
      .min(100)
      .max(900)
      .optional()
      .describe("The weight of the font. Default 800."),
    size_units: z
      .number()
      .min(3)
      .max(14)
      .optional()
      .describe(
        "The height of the words in units (1 unit is 1% of the shorter side). Default 7.",
      ),
    text_color: colorInput("The color of the words. Default #ffffff."),
    highlight_color: colorInput(
      "The color of the highlighted word. Default #ffd400.",
    ),
    backing: colorInput(
      "A band behind the words, for a busy picture, for example #000000b3. Without it, the words get a dark outline.",
    ),
    uppercase: z
      .boolean()
      .optional()
      .describe("Capital letters. Default false."),
    y: z
      .number()
      .min(0)
      .max(1)
      .optional()
      .describe(
        "The place of the caption inside the safe band: 0 at its top, 1 at its bottom. Default 0.75.",
      ),
    safe_top: shareInput(
      "The share of the height at the top that captions keep clear, 0 to 0.4. Default 0.08 in a tall output, 0.05 otherwise.",
    ),
    safe_bottom: shareInput(
      "The share of the height at the bottom that captions keep clear, 0 to 0.4, for the buttons and the text of a phone app. Default 0.15 in a tall output, 0.06 otherwise.",
    ),
    highlight: z
      .enum(["spoken", "key-words", "none"])
      .optional()
      .describe(
        '"spoken": the word that the voice says now. "key-words": each word of key_words. "none". Default "key-words" with key_words, else "spoken".',
      ),
    key_words: z
      .array(z.string().trim().min(1).max(40))
      .max(60)
      .optional()
      .describe(
        "The key words to highlight wherever the voice says them. Case and marks do not matter.",
      ),
  })
  .describe("The style of the captions. Each part is optional.");

export type CaptionStyleInput = z.infer<typeof captionStyleInput>;

export function captionStyleProps(style: CaptionStyleInput): JsonObject {
  const props: JsonObject = {};
  const set = (options: {
    key: string;
    value: string | number | boolean | string[] | undefined;
  }): void => {
    if (options.value !== undefined) props[options.key] = options.value;
  };
  set({ key: "wordsPerCaption", value: style.words_per_caption });
  set({ key: "font", value: style.font });
  set({ key: "weight", value: style.weight });
  set({ key: "sizeUnits", value: style.size_units });
  set({ key: "textColor", value: style.text_color });
  set({ key: "highlightColor", value: style.highlight_color });
  set({ key: "backing", value: style.backing });
  set({ key: "uppercase", value: style.uppercase });
  set({ key: "y", value: style.y });
  set({ key: "safeTop", value: style.safe_top });
  set({ key: "safeBottom", value: style.safe_bottom });
  set({ key: "highlight", value: style.highlight });
  set({ key: "keyWords", value: style.key_words });
  return props;
}
