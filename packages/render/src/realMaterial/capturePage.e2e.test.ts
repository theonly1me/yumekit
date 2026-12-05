import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { capturePage } from "../index.js";

const tallPage = `<!doctype html><html><head><title>Tall page</title></head>
<body style="margin:0;font:20px sans-serif">
<header style="position:sticky;top:0;height:60px;background:#222;color:#fff">Header</header>
<div style="height:2000px"></div>
<p style="margin:0 0 0 40px;font:20px/30px sans-serif;height:50px">Then <b>install now</b> please</p>
<div style="height:1000px"></div>
</body></html>`;

describe("capturePage", () => {
  it("captures the whole page at the asked pixel width, with the box of a text and the sticky header", async () => {
    const folder = await mkdtemp(join(tmpdir(), "capture-"));
    const pageFile = join(folder, "page.html");
    await writeFile(pageFile, tallPage);

    const captured = await capturePage({
      url: pathToFileURL(pageFile).href,
      destination: join(folder, "out", "page.png"),
      widthCssPixels: 400,
      widthPixels: 1000,
      findTexts: ["install now", "not on the page"],
      waitSeconds: 0,
      maxHeightPixels: 20_000,
    });

    expect(captured.ok && captured.value).toMatchObject({
      title: "Tall page",
      widthPixels: 1000,
      heightPixels: 7775,
      stickyTopPixels: 150,
      boxes: [{ text: "install now" }, { text: "not on the page", box: null }],
    });
    const box = captured.ok ? captured.value.boxes[0]?.box : undefined;
    expect(box?.y).toBeGreaterThanOrEqual(5150);
    expect(box?.y).toBeLessThan(5200);
    expect(box?.x).toBeGreaterThan(100);
    expect(box?.width).toBeLessThan(400);
    expect(box?.height).toBeLessThan(80);
  });

  it("cuts a very tall page at the largest height", async () => {
    const folder = await mkdtemp(join(tmpdir(), "capture-"));
    const pageFile = join(folder, "page.html");
    await writeFile(pageFile, tallPage);

    const captured = await capturePage({
      url: pathToFileURL(pageFile).href,
      destination: join(folder, "page.png"),
      widthCssPixels: 400,
      widthPixels: 800,
      findTexts: [],
      waitSeconds: 0,
      maxHeightPixels: 3000,
    });

    expect(captured.ok && captured.value.heightPixels).toBe(3000);
  });

  it("fails with page-not-loaded for an address that does not answer", async () => {
    const captured = await capturePage({
      url: "http://127.0.0.1:9/nothing",
      destination: join(tmpdir(), "never.png"),
      widthCssPixels: 400,
      widthPixels: 800,
      findTexts: [],
      waitSeconds: 0,
      maxHeightPixels: 3000,
    });

    expect(!captured.ok && captured.failure.kind).toBe("page-not-loaded");
  });
});
