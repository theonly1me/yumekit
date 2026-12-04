import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  connectCodexImages,
  resultText,
} from "./testing/connectCodexImages.ts";

const noPicture = "Codex finished, but it made no picture.";

describe("the picture path that Codex names in its answer", () => {
  it("asks Codex to answer with the path of the saved picture", async () => {
    const codex = await connectCodexImages({});

    await codex.makePicture();

    const [run] = await codex.runs();
    expect(run?.arguments.at(-1)).toContain(
      "Then answer with only the full path of the saved picture.",
    );
  });

  it("takes the named picture when the folder of the thread has none", async () => {
    const codex = await connectCodexImages({
      scenario: { turn: "picture-in-another-folder" },
    });

    const result = await codex.makePicture();

    const path = join(codex.outputDirectory, "mug.png");
    expect(result.structuredContent).toEqual({
      files: [{ path, kind: "image", width_pixels: 1536, height_pixels: 1024 }],
      cost_usd: 0,
    });
    expect((await readFile(path)).readUInt32BE(16)).toBe(1536);
  });

  it("leaves the named picture where Codex saved it", async () => {
    const codex = await connectCodexImages({
      scenario: { turn: "picture-in-another-folder" },
    });

    await codex.makePicture();

    const kept = join(codex.codexHome, "pictures", "another-layout");
    expect(await readdir(kept)).toHaveLength(1);
  });

  it("refuses a named picture outside the Codex folder", async () => {
    const codex = await connectCodexImages({
      scenario: { turn: "picture-outside-codex-home" },
    });

    const result = await codex.makePicture();

    expect(result.isError).toBe(true);
    expect(resultText(result)).toContain(noPicture);
    await expect(
      access(join(codex.outputDirectory, "mug.png")),
    ).rejects.toThrow(/ENOENT/);
  });

  it("refuses a named picture that is older than the turn", async () => {
    const codex = await connectCodexImages({
      scenario: { turn: "picture-from-before" },
    });

    const result = await codex.makePicture();

    expect(result.isError).toBe(true);
    expect(resultText(result)).toContain(noPicture);
  });
});
