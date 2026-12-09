import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boxPixelsOf } from "../testing/framePixels.js";
import { startHarness } from "../testing/harnessFixture.js";

const cover = `<!doctype html>
<html><head><title>Kitebird cover</title><style>
html, body { margin: 0; width: 100%; height: 100%; }
.top { height: 50%; background: #fff; }
.bottom { height: 50%; background: #000; }
</style></head><body><div class="top"></div><div class="bottom"></div></body></html>`;

describe("render_html_still", () => {
  it("draws an HTML file of the project as a tall PNG asset at the asked size", async () => {
    const harness = await startHarness();
    await writeFile(join(harness.folder, "cover.html"), cover);

    const drawn = await harness.call({
      name: "render_html_still",
      arguments: { html_path: "cover.html", asset_id: "cover" },
    });
    const file = join(harness.folder, "assets", "files", "cover.png");
    const box = { x: 500, width: 80, height: 80 };

    expect(drawn.isError).toBe(false);
    expect(drawn.data).toMatchObject({
      asset_id: "cover",
      width_pixels: 1080,
      height_pixels: 1920,
    });
    expect(harness.store.read().assets[0]?.label).toBe("Page: Kitebird cover");
    expect(
      (await boxPixelsOf({ file, seconds: 0, box: { ...box, y: 400 } }))
        .meanValue,
    ).toBe(255);
    expect(
      (await boxPixelsOf({ file, seconds: 0, box: { ...box, y: 1500 } }))
        .largestValue,
    ).toBe(0);
  });

  it("refuses a file outside the project folder", async () => {
    const harness = await startHarness();
    const outside = join(harness.folder, "..", "outside.html");
    await writeFile(outside, cover);

    const drawn = await harness.call({
      name: "render_html_still",
      arguments: { html_path: outside, asset_id: "cover" },
    });

    expect(drawn.isError).toBe(true);
    expect(drawn.data).toMatchObject({ kind: "invalid-value" });
    expect(harness.store.read().assets).toEqual([]);
  });
});
