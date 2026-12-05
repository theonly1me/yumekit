import { writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { HarnessContext } from "../../context.js";
import { idInput } from "../../inputs.js";
import { assetFilesFolder } from "../../media/assetFiles.js";
import { failureResult } from "../../results.js";
import { addMaterialAsset, assetIdInUse } from "../addMaterialAsset.js";
import { commonsFailure } from "./registerFindPublicMedia.js";
import {
  commonsFileOf,
  commonsUserAgent,
  type CommonsFile,
} from "./commonsApi.js";

const pictureExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

const importInput = {
  file_title: z
    .string()
    .trim()
    .startsWith("File:")
    .max(300)
    .describe(
      'The file_title from find_public_media, for example "File:Sisyphus by Titian.jpg".',
    ),
  asset_id: idInput("The id of the new image asset."),
  width_pixels: z
    .int()
    .min(200)
    .max(6000)
    .optional()
    .describe(
      "The width of the copy to download. Default 1600. A smaller original comes at its own size.",
    ),
};

type ImportInput = z.infer<z.ZodObject<typeof importInput>>;

async function download(options: {
  file: CommonsFile;
  widthPixels: number;
  destinationStem: string;
}): Promise<string | undefined> {
  const { file } = options;
  const address =
    file.widthPixels > options.widthPixels ? file.previewUrl : file.fileUrl;
  const extension = extname(new URL(address).pathname).toLowerCase();
  if (!pictureExtensions.has(extension)) return undefined;
  const response = await fetch(address, {
    headers: { "User-Agent": commonsUserAgent },
  });
  if (!response.ok)
    throw new Error(`the download answered ${String(response.status)}`);
  const destination = `${options.destinationStem}${extension}`;
  await writeFile(destination, new Uint8Array(await response.arrayBuffer()));
  return destination;
}

async function importPublicMedia(options: {
  context: HarnessContext;
  input: ImportInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const inUse = assetIdInUse({ context, assetId: input.asset_id });
  if (inUse !== undefined) return inUse;
  const widthPixels = input.width_pixels ?? 1600;
  try {
    const file = await commonsFileOf({
      fileTitle: input.file_title,
      widthPixels,
    });
    if (file === undefined) {
      return failureResult({
        kind: "public-media-not-found",
        message: `Wikimedia Commons has no picture "${input.file_title}".`,
        hint: "Give a file_title exactly as find_public_media gave it.",
      });
    }
    if (!file.isFree) {
      return failureResult({
        kind: "license-not-free",
        message: `"${input.file_title}" has the license "${file.license}", which is not public domain or CC0.`,
        hint: "Pick another file from find_public_media.",
      });
    }
    const saved = await download({
      file,
      widthPixels,
      destinationStem: join(
        assetFilesFolder(context.store.folder),
        input.asset_id,
      ),
    });
    if (saved === undefined) {
      return failureResult({
        kind: "file-type-not-supported",
        message: `"${input.file_title}" is not a PNG, JPEG, WebP, or GIF picture at this size.`,
        hint: "Give a smaller width_pixels, so Commons makes a JPEG copy, or pick another file.",
      });
    }
    return await addMaterialAsset({
      context,
      assetId: input.asset_id,
      file: saved,
      label: file.title,
      origin: {
        service: "Wikimedia Commons",
        itemId: file.fileTitle.slice(0, 200),
        title: file.title,
        creators: [file.author],
        license: file.license.slice(0, 500),
        sourceUrl: file.pageUrl,
      },
      line: `"${file.title}" by ${file.author} (${file.license}) imported as asset "${input.asset_id}". Its credit goes into credits.md of the export.`,
      data: {
        license: file.license,
        author: file.author,
        page_url: file.pageUrl,
      },
    });
  } catch (error) {
    return commonsFailure(error);
  }
}

export function registerImportPublicMedia(context: HarnessContext): void {
  context.tools.add({
    name: "import_public_media",
    description:
      "Download a public domain or CC0 picture that find_public_media found, and add it as an image asset with its author, license, and page. It checks the license again and refuses any other license. The export lists it in credits.md.",
    inputSchema: importInput,
    run: ({ input }) => importPublicMedia({ context, input }),
  });
}
