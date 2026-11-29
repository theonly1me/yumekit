import { open } from "node:fs/promises";
import { extname } from "node:path";
import type { Outcome } from "./results.ts";

const maximumImageBytes = 25_000_000;
const imageTypes: Partial<Record<string, string>> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export interface ImageInput {
  url: string;
}

interface ImageFailure {
  kind: "invalid-image";
  message: string;
}

async function readImage(options: { path: string; maximumBytes: number }) {
  const file = await open(options.path, "r");
  try {
    const info = await file.stat();
    const { size } = info;
    if (!info.isFile() || size === 0 || size > options.maximumBytes)
      return undefined;
    const bytes = Buffer.alloc(size);
    const { bytesRead } = await file.read({ buffer: bytes });
    return bytesRead === size ? bytes : undefined;
  } finally {
    await file.close();
  }
}

export async function encodeImages(
  paths: string[],
): Promise<Outcome<ImageInput[], ImageFailure>> {
  let remaining = maximumImageBytes;
  const images: ImageInput[] = [];
  for (const path of paths) {
    const type = imageTypes[extname(path).toLowerCase()];
    if (type === undefined) {
      return {
        ok: false,
        failure: {
          kind: "invalid-image",
          message: `Choose a PNG, JPEG, or WebP image for ${path}.`,
        },
      };
    }
    const bytes = await readImage({ path, maximumBytes: remaining }).catch(
      () => undefined,
    );
    if (bytes === undefined) {
      return {
        ok: false,
        failure: {
          kind: "invalid-image",
          message: `Could not read ${path} within the 25 MB limit for all xAI input images.`,
        },
      };
    }
    remaining -= bytes.length;
    images.push({ url: `data:${type};base64,${bytes.toString("base64")}` });
  }
  return { ok: true, value: images };
}
