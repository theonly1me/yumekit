import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Outcome } from "../types.js";
const run = promisify(execFile);
export async function resolveSecret(
  setting: string,
): Promise<Outcome<string, string>> {
  if (!setting.startsWith("op://")) return { ok: true, value: setting };
  try {
    const { stdout } = await run("op", ["read", "--no-newline", setting], {
      timeout: 30_000,
      maxBuffer: 64_000,
      cwd: "/",
    });
    if (stdout && !/[\r\n]/.test(stdout)) return { ok: true, value: stdout };
  } catch {
    return {
      ok: false,
      failure:
        "Cannot read the 1Password field. Check the reference, install the op CLI, and unlock your vault.",
    };
  }
  return {
    ok: false,
    failure: "The 1Password field must contain a single nonempty line.",
  };
}
