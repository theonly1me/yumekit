import { execFile } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { cutOutSubject } from "../index.js";

const runFile = promisify(execFile);

describe("cutOutSubject", () => {
  it("fails with cutout-needs-macos on another system", async () => {
    const result = await cutOutSubject({
      source: "/none.png",
      destination: "/none-out.png",
      operatingSystem: "linux",
    });
    expect(!result.ok && result.failure.kind).toBe("cutout-needs-macos");
  });

  it.runIf(process.platform === "darwin")(
    "fails with no-subject-found for a plain color picture",
    async () => {
      const folder = await mkdtemp(join(tmpdir(), "cutout-"));
      const source = join(folder, "plain.png");
      await runFile("ffmpeg", [
        "-f",
        "lavfi",
        "-i",
        "color=c=gray:s=320x240",
        "-frames:v",
        "1",
        source,
      ]);

      const result = await cutOutSubject({
        source,
        destination: join(folder, "out.png"),
      });

      expect(!result.ok && result.failure.kind).toBe("no-subject-found");
    },
    180_000,
  );
});
