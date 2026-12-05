import type { ImportOrigin } from "@yumekit/project";
import { z } from "zod";
import { idInput } from "../../inputs.js";
import { markInput } from "../markInputs.js";

const shortText = z.string().trim().min(1).max(200);

const originInput = z
  .strictObject({
    service: shortText.describe(
      'The service that the file came from, for example "Epidemic Sound".',
    ),
    item_id: shortText.describe(
      "The id of the track or the sound effect at that service.",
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
  .optional()
  .describe(
    "Where a file from a service of the person came from, such as a music service connected to you. yumekit keeps it with the asset, so the person can find the item and its license again.",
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
  origin: originInput,
  speech: z
    .strictObject({
      text: z
        .string()
        .trim()
        .min(1)
        .describe("The exact words that the audio speaks."),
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
          "Word timings of this audio in seconds, when the service gave them. Leave it out and yumekit estimates them from the sound.",
        ),
    })
    .optional()
    .describe(
      "For a voice that a service of the person made: the words, so yumekit stores word timings for captions and checks the script.",
    ),
};

export type ImportAssetInput = z.infer<z.ZodObject<typeof importAssetInput>>;

type OriginInput = NonNullable<ImportAssetInput["origin"]>;

export function importOriginOf(origin: OriginInput): ImportOrigin {
  return {
    service: origin.service,
    itemId: origin.item_id,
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
