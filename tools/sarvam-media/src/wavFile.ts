import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { type Outcome } from "./results.ts";

const chunkHeaderLength = 8;
const firstChunkOffset = 12;

export function readWavDurationSeconds(bytes: Buffer): number | undefined {
  if (
    bytes.length < firstChunkOffset ||
    bytes.toString("ascii", 0, 4) !== "RIFF" ||
    bytes.toString("ascii", 8, 12) !== "WAVE"
  ) {
    return undefined;
  }
  let byteRate = 0;
  let offset = firstChunkOffset;
  while (offset + chunkHeaderLength <= bytes.length) {
    const chunkId = bytes.toString("ascii", offset, offset + 4);
    const declaredLength = bytes.readUInt32LE(offset + 4);
    const bodyOffset = offset + chunkHeaderLength;
    if (bodyOffset + declaredLength > bytes.length) return undefined;
    if (chunkId === "fmt " && declaredLength >= 16) {
      byteRate = bytes.readUInt32LE(bodyOffset + 8);
    }
    if (chunkId === "data" && byteRate > 0 && declaredLength > 0) {
      return declaredLength / byteRate;
    }
    offset = bodyOffset + declaredLength + (declaredLength % 2);
  }
  return undefined;
}

export async function writeWavFile(options: {
  directory: string;
  fileStem: string;
  bytes: Buffer;
}): Promise<Outcome<string, { kind: "write-failed"; message: string }>> {
  const path = resolve(options.directory, `${options.fileStem}.wav`);
  try {
    await mkdir(options.directory, { recursive: true });
    await writeFile(path, options.bytes, { flag: "wx" });
    return { ok: true, value: path };
  } catch {
    return {
      ok: false,
      failure: {
        kind: "write-failed",
        message: `Could not create the WAV file at ${path}.`,
      },
    };
  }
}
