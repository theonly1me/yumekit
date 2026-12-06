import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AudioMix } from "../audioMix.js";

const runFile = promisify(execFile);

export const measureSampleRate = 8000;

const largestOutputBytes = 1024 * 1024 * 1024;

export async function decodeMix(
  mix: AudioMix,
): Promise<Float32Array | undefined> {
  try {
    const { stdout } = await runFile(
      "ffmpeg",
      [
        ...["-hide_banner", "-nostats", "-v", "error"],
        ...mix.inputFiles.flatMap((file) => ["-i", file]),
        "-filter_complex",
        `${mix.filterGraph};${mix.outputLabel}aresample=${String(measureSampleRate)},pan=mono|c0=0.5*c0+0.5*c1[samples]`,
        ...["-map", "[samples]", "-f", "f32le", "-"],
      ],
      { encoding: "buffer", maxBuffer: largestOutputBytes },
    );
    const bytes = stdout.buffer.slice(
      stdout.byteOffset,
      stdout.byteOffset + stdout.length - (stdout.length % 4),
    );
    return new Float32Array(bytes);
  } catch {
    return undefined;
  }
}
