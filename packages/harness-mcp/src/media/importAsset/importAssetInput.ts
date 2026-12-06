import type { ImportOrigin } from "@yumekit/project";
import { z } from "zod";
import { idInput } from "../../inputs.js";
import { markInput } from "../markInputs.js";
import { wordsFileDescription } from "../wordsFile/index.js";

const shortText = z.string().trim().min(1).max(200);

export const originInput = z
  .strictObject({
    service: shortText.describe(
      'The service, the site, or the author that the file came from, for example "Epidemic Sound", "Wikimedia Commons", or "the person".',
    ),
    item_id: shortText
      .optional()
      .describe(
        "The id of the track or the sound effect at that service. Default: the name of the file.",
      ),
    title: shortText.optional().describe("The title at that service."),
    creators: z
      .array(shortText)
      .min(1)
      .max(20)
      .optional()
      .describe("The artists or the makers at that service."),
    part: shortText
      .optional()
      .describe(
        'Which part of the item the file is, for example "full mix", "drums stem", or "60 second edit".',
      ),
    license: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .optional()
      .describe(
        "What the service says about the license of the download, in its words.",
      ),
    model: shortText.optional().describe("The model that made the file."),
    voice: shortText
      .optional()
      .describe("The id of the voice that spoke the file."),
    credits: z
      .number()
      .min(0)
      .optional()
      .describe("The credits that the service reported for the file."),
    source_url: z
      .url({ protocol: /^https?$/ })
      .max(2000)
      .optional()
      .describe(
        "The web page of the item and its license, so the person can credit it. credits.md of an export lists it.",
      ),
  })
  .describe(
    "Where a file came from: the service, the title, the artists, and the license. yumekit keeps it with the asset, and credits.md of an export lists it. Give it for each file that the person did not make, such as music from a service. When you do not know, ask the person.",
  );

export const importAssetInput = {
  asset_id: idInput("The id of the new asset."),
  kind: z
    .enum(["image", "font", "audio", "video"])
    .describe(
      "The kind of the file. The harness reads the size of an image and the length of audio and video.",
    ),
  source_path: z
    .string()
    .describe(
      "The absolute path of a file on this machine that the user gave you, or that you downloaded from a service of the person.",
    ),
  original_name: z
    .string()
    .min(1)
    .max(200)
    .optional()
    .describe(
      "The name of the file that the person knows, to show and to download under. By default the last part of source_path.",
    ),
  marks: z
    .array(markInput)
    .max(32)
    .optional()
    .describe(
      "Optional named regions and moments of a video or an image, for example the prompt box of a screen recording. The footage kit scene takes a mark name in place of a region. Add one later with mark_asset.",
    ),
  origin: originInput.optional(),
  speech: z
    .strictObject({
      text: z
        .string()
        .trim()
        .min(1)
        .optional()
        .describe(
          "The exact words that the audio speaks. Optional with words or words_file: yumekit then joins their words.",
        ),
      words: z
        .array(
          z.strictObject({
            text: z.string().min(1),
            start_seconds: z.number().min(0),
            end_seconds: z.number().min(0),
          }),
        )
        .min(1)
        .optional()
        .describe(
          "Word timings of this audio in seconds, when the service gave them. Leave words and words_file out and yumekit estimates them from the sound.",
        ),
      words_file: z.string().min(1).optional().describe(wordsFileDescription),
    })
    .optional()
    .describe(
      "For a voice: the words, so yumekit stores word timings for captions and useWordCues, and checks the script. When the timings exist in a file, give words_file and leave text out.",
    ),
};

export type ImportAssetInput = z.infer<z.ZodObject<typeof importAssetInput>>;

type OriginInput = z.infer<typeof originInput>;

export function importOriginOf(options: {
  origin: OriginInput;
  fileName: string;
}): ImportOrigin {
  const { origin } = options;
  return {
    service: origin.service,
    itemId: origin.item_id ?? options.fileName.slice(0, 200),
    ...(origin.title === undefined ? {} : { title: origin.title }),
    ...(origin.creators === undefined ? {} : { creators: origin.creators }),
    ...(origin.part === undefined ? {} : { part: origin.part }),
    ...(origin.license === undefined ? {} : { license: origin.license }),
    ...(origin.model === undefined ? {} : { model: origin.model }),
    ...(origin.voice === undefined ? {} : { voice: origin.voice }),
    ...(origin.credits === undefined ? {} : { credits: origin.credits }),
    ...(origin.source_url === undefined
      ? {}
      : { sourceUrl: origin.source_url }),
  };
}
