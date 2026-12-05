import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";

const runFile = promisify(execFile);

describe("credits.md of an export", () => {
  it("lists the source and the license of each used asset from outside, and leaves out an unused one", async () => {
    const harness = await startHarness();
    const picture = join(harness.folder, "..", "bay.png");
    await runFile("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "color=c=teal:s=160x90",
      "-frames:v",
      "1",
      picture,
    ]);
    for (const [assetId, title] of [
      ["bay", "Kitebird over the bay"],
      ["unused", "Ledgerline at dusk"],
    ] as const) {
      await harness.call({
        name: "import_asset",
        arguments: {
          asset_id: assetId,
          kind: "image",
          source_path: picture,
          origin: {
            service: "Wikimedia Commons",
            item_id: `File:${title}.jpg`,
            title,
            creators: ["Ann Ledgerline"],
            license: "Public domain",
            source_url: `https://commons.wikimedia.org/wiki/File:${title.replaceAll(" ", "_")}.jpg`,
          },
        },
      });
    }
    await harness.call({
      name: "import_asset",
      arguments: {
        asset_id: "notes-page",
        kind: "image",
        source_path: picture,
        origin: {
          service: "a web page",
          item_id: "https://notes.example/kitebird",
          title: "Kitebird notes",
          source_url: "https://notes.example/kitebird",
        },
      },
    });
    for (const [sceneId, assetId] of [
      ["bay-shot", "bay"],
      ["notes-shot", "notes-page"],
    ] as const) {
      await harness.call({
        name: "put_scene",
        arguments: {
          scene_id: sceneId,
          title: sceneId,
          kit_component: "image-pan",
          props: { assetId },
        },
      });
    }
    await harness.call({
      name: "set_timeline",
      arguments: {
        output_id: "wide",
        tracks: [
          {
            id: "main",
            kind: "scene",
            clips: [
              { scene_id: "bay-shot", start_frame: 0, duration_frames: 10 },
              { scene_id: "notes-shot", start_frame: 10, duration_frames: 10 },
            ],
          },
        ],
      },
    });

    const rendered = await harness.call({
      name: "render_video",
      arguments: { output_id: "wide", scale: 0.25 },
    });

    const creditsFile = rendered.data["credits_file"];
    expect(creditsFile).toBe(join(harness.folder, "renders", "credits.md"));
    const credits = await readFile(
      typeof creditsFile === "string" ? creditsFile : "",
      "utf8",
    );
    expect(credits).toContain(
      '- "Kitebird over the bay" by Ann Ledgerline from Wikimedia Commons. License: Public domain. https://commons.wikimedia.org/wiki/File:Kitebird_over_the_bay.jpg',
    );
    expect(credits).toContain(
      '- "Kitebird notes" from a web page. License: not known. Check the terms of the source before you publish. https://notes.example/kitebird',
    );
    expect(credits).not.toContain("Ledgerline at dusk");
  }, 240_000);
});
