import { z } from "zod";

export const captionHighlights = ["spoken", "key-words", "none"] as const;

export const captionStyleLimits = {
  wordsPerCaption: { min: 1, max: 8 },
  sizeUnits: { min: 3, max: 14 },
  safeShare: { max: 0.4 },
  keyWords: 60,
} as const;

const color = (description: string) =>
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/)
    .optional()
    .describe(`${description} A hex color, #rrggbb or #rrggbbaa.`);

const share = (description: string) =>
  z
    .number()
    .min(0)
    .max(captionStyleLimits.safeShare.max)
    .optional()
    .describe(description);

export const captionStyleSchema = z.strictObject({
  wordsPerCaption: z
    .int()
    .min(captionStyleLimits.wordsPerCaption.min)
    .max(captionStyleLimits.wordsPerCaption.max)
    .optional()
    .describe(
      "The most words in one caption. Default 3. A caption also ends at the end of a sentence, at a pause, and before it grows past one line.",
    ),
  font: z
    .string()
    .regex(/^[A-Za-z0-9][A-Za-z0-9 -]{0,63}$/)
    .optional()
    .describe(
      'The font: "display" or "body" for a font of the look, or the family of a font of the project. Default "display".',
    ),
  weight: z
    .int()
    .min(100)
    .max(900)
    .optional()
    .describe("The weight of the font, 100 to 900. Default 800."),
  sizeUnits: z
    .number()
    .min(captionStyleLimits.sizeUnits.min)
    .max(captionStyleLimits.sizeUnits.max)
    .optional()
    .describe("The height of the words in units. Default 7."),
  textColor: color("The color of the words. Default white."),
  highlightColor: color("The color of a highlighted word. Default yellow."),
  backing: color(
    "A band behind the words. Without it, the words get a dark outline.",
  ),
  uppercase: z
    .boolean()
    .optional()
    .describe("Show the words in capital letters. Default false."),
  y: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .describe(
      "Where the caption sits, as a share of the height: 0 at the top of the safe band, 1 at its bottom. Default 0.75.",
    ),
  safeTop: share(
    "The share of the height at the top that the caption keeps clear. Default 0.08 in tall, 0.05 otherwise.",
  ),
  safeBottom: share(
    "The share of the height at the bottom that the caption keeps clear, such as the buttons and the description of a phone app. Default 0.15 in tall, 0.06 otherwise.",
  ),
  highlight: z
    .enum(captionHighlights)
    .optional()
    .describe(
      '"spoken": the word that the voice says now. "key-words": the words of keyWords. "none". Default "key-words" when keyWords has words, else "spoken".',
    ),
  keyWords: z
    .array(z.string().trim().min(1).max(40).describe("A word or a phrase."))
    .max(captionStyleLimits.keyWords)
    .optional()
    .describe(
      "Words to highlight wherever the voice says them. Case and marks do not matter.",
    ),
});

export const captionStyleDescription =
  "Short captions: a few words at a time, on the words that the voice says, with a highlighted word, in this style. Without it, the words build up on a panel at the bottom.";

export type CaptionStyle = z.infer<typeof captionStyleSchema>;
