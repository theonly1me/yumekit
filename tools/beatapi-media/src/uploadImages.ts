import { readFile, stat } from "node:fs/promises";
import { extname } from "node:path";
import { z } from "zod";
import { requestJson, type ApiFailure, type Connection } from "./beatApi.ts";
import type { Outcome } from "./results.ts";

const maximumImageBytes = 50_000_000;
const imageTypes: Partial<Record<string, string>> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};
const uploadedFile = z.object({
  data: z.object({ url: z.url({ protocol: /^https$/ }) }),
});

interface Image {
  path: string;
  contentType: string;
}

interface ImageFailure {
  kind: "invalid-image";
  message: string;
}

async function imageOf(path: string): Promise<Outcome<Image, ImageFailure>> {
  const contentType = imageTypes[extname(path).toLowerCase()];
  if (contentType === undefined) {
    return {
      ok: false,
      failure: {
        kind: "invalid-image",
        message: `Choose a PNG, JPEG, or WebP image for ${path}.`,
      },
    };
  }
  const file = await stat(path).catch(() => undefined);
  if (file === undefined || !file.isFile() || file.size === 0) {
    return {
      ok: false,
      failure: {
        kind: "invalid-image",
        message: `Could not read an image at ${path}.`,
      },
    };
  }
  if (file.size > maximumImageBytes) {
    return {
      ok: false,
      failure: {
        kind: "invalid-image",
        message: `BeatAPI accepts images up to 50 MB. Use a smaller file for ${path}.`,
      },
    };
  }
  return { ok: true, value: { path, contentType } };
}

export async function uploadImages(options: {
  paths: string[];
  connection: Connection;
}): Promise<Outcome<string[], ApiFailure | ImageFailure>> {
  const images: Image[] = [];
  for (const path of options.paths) {
    const image = await imageOf(path);
    if (!image.ok) return image;
    images.push(image.value);
  }

  const urls: string[] = [];
  for (const image of images) {
    const bytes = await readFile(image.path).catch(() => undefined);
    if (
      bytes === undefined ||
      bytes.length === 0 ||
      bytes.length > maximumImageBytes
    ) {
      return {
        ok: false,
        failure: {
          kind: "invalid-image",
          message: `Could not read a BeatAPI image up to 50 MB at ${image.path}.`,
        },
      };
    }
    const body = new FormData();
    const file = new Blob([bytes], { type: image.contentType });
    body.set("file", file, `image${extname(image.path).toLowerCase()}`);
    const uploaded = await requestJson({
      connection: options.connection,
      path: "/v1/files",
      schema: uploadedFile,
      body,
    });
    if (!uploaded.ok) return uploaded;
    urls.push(uploaded.value.data.url);
  }
  return { ok: true, value: urls };
}
