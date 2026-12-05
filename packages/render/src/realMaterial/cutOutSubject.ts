import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { fail, succeed, type Outcome } from "../outcome.js";
import { cutoutSwiftScript } from "./cutoutScript.js";
import type { MaterialFailure } from "./materialFailure.js";

const runFile = promisify(execFile);

function errorTextOf(error: unknown): { code: unknown; stderr: string } {
  if (!(error instanceof Error))
    return { code: undefined, stderr: String(error) };
  const code = "code" in error ? error.code : undefined;
  const stderr =
    "stderr" in error && typeof error.stderr === "string"
      ? error.stderr
      : error.message;
  return { code, stderr };
}

export async function cutOutSubject(options: {
  source: string;
  destination: string;
  operatingSystem?: string;
}): Promise<Outcome<{ file: string }, MaterialFailure>> {
  const operatingSystem = options.operatingSystem ?? process.platform;
  if (operatingSystem !== "darwin") {
    return fail({
      kind: "cutout-needs-macos",
      operatingSystem,
      message:
        "A cut out uses Apple Vision, which runs only on macOS 14 or later.",
      hint: "Cut the subject out with another tool, or use the whole picture.",
    });
  }
  const folder = await mkdtemp(join(tmpdir(), "yumekit-cutout-"));
  try {
    const script = join(folder, "cutout.swift");
    await writeFile(script, cutoutSwiftScript);
    await runFile("swift", [script, options.source, options.destination], {
      timeout: 120_000,
    });
    return succeed({ file: options.destination });
  } catch (error) {
    const { code, stderr } = errorTextOf(error);
    if (code === "ENOENT") {
      return fail({
        kind: "cutout-tool-missing",
        message: "The swift command of macOS is missing.",
        hint: "Run: xcode-select --install",
      });
    }
    if (stderr.includes("no-subject")) {
      return fail({
        kind: "no-subject-found",
        message: "Apple Vision found no clear subject in the picture.",
        hint: "Use a picture with one clear person, animal, or thing in front of its background.",
      });
    }
    return fail({
      kind: "cutout-failed",
      stderrTail: stderr.trim().split("\n").slice(-3).join("\n"),
      message: "The cut out failed.",
    });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
