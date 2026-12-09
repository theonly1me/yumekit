import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { fail, succeed, type Outcome } from "../outcome.js";
import type { RenderFailure } from "../renderFailure.js";

const runFile = promisify(execFile);

const tailLength = 600;

function stderrOf(error: unknown): string {
  return error instanceof Error &&
    "stderr" in error &&
    typeof error.stderr === "string"
    ? error.stderr
    : String(error);
}

export async function runFfmpeg(options: {
  arguments: string[];
  target: string | undefined;
  message: string;
  hint: string;
}): Promise<Outcome<{ stderr: string }, RenderFailure>> {
  try {
    if (options.target !== undefined) {
      await mkdir(dirname(options.target), { recursive: true });
    }
    const { stderr } = await runFile("ffmpeg", options.arguments, {
      maxBuffer: 64 * 1024 * 1024,
    });
    return succeed({ stderr });
  } catch (error) {
    return fail({
      kind: "encode-failed",
      stderrTail: stderrOf(error).slice(-tailLength),
      message: options.message,
      hint: options.hint,
    });
  }
}
