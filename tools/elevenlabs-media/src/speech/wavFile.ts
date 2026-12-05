import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Outcome } from "../results.ts";

export const sampleRate = 24_000;
const bytesPerSample = 2;
const headerLength = 44;

export function wavOfPcm(pcm: Buffer): Buffer {
  const header = Buffer.alloc(headerLength);
  header.write("RIFF", 0);
  header.writeUInt32LE(headerLength - 8 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * bytesPerSample, 28);
  header.writeUInt16LE(bytesPerSample, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export function secondsOfPcm(pcm: Buffer): number {
  return pcm.length / (sampleRate * bytesPerSample);
}

export async function writeWavFile(options: {
  directory: string;
  fileStem: string;
  bytes: Buffer;
}): Promise<Outcome<string, string>> {
  const path = resolve(options.directory, `${options.fileStem}.wav`);
  try {
    await mkdir(options.directory, { recursive: true });
    await writeFile(path, options.bytes, { flag: "wx" });
    return { ok: true, value: path };
  } catch {
    return { ok: false, failure: `Could not create the WAV file at ${path}.` };
  }
}
