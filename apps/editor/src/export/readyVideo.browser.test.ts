import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeBrowser, openProject } from "../testing/editorPage.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

beforeAll(async () => {
  engine = await runEngine({ withChromium: true });
  const renders = join(engine.projectFolder, "renders");
  await mkdir(renders, { recursive: true });
  await writeFile(join(renders, "winter-reel.mp4"), "fake-mp4-video-bytes");
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

describe("ready video card and downloads", () => {
  it("shows the rendered video automatically on the project screen and downloads its bytes", async () => {
    const { page, close } = await openProject(runningEngine().url);
    try {
      const card = page.getByRole("region", { name: "Ready video" });
      await card.waitFor();
      await card.locator("video").waitFor();

      const downloading = page.waitForEvent("download");
      await card.getByRole("link", { name: "Download" }).click();
      const download = await downloading;
      expect(download.suggestedFilename()).toBe("winter-reel.mp4");
      const savedPath = await download.path();
      expect(await readFile(savedPath, "utf8")).toBe("fake-mp4-video-bytes");
    } finally {
      await close();
    }
  });

  it("renders host export targets next to Download on phone widths", async () => {
    const { page, close } = await openProject(runningEngine().url);
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => {
        Object.assign(window, {
          yumekitHost: {
            isRemote: true,
            exportTargets: [
              {
                id: "drive",
                label: "Google Drive",
                connectLabel: "Connect Google Drive",
                status: () =>
                  Promise.resolve({
                    connected: true,
                    account: "owner@example.com",
                    connectUrl: "/auth/gdrive/connect",
                  }),
                upload: () =>
                  Promise.resolve({
                    ok: true,
                    url: "https://drive.google.com/file/d/123/view",
                    fileName: "winter-reel.mp4",
                  }),
              },
            ],
          },
        });
        window.dispatchEvent(new Event("yumekit-host-ready"));
      });
      const card = page.getByRole("region", { name: "Ready video" });
      const uploadButton = card.getByRole("button", {
        name: "Save to Google Drive",
      });
      await uploadButton.waitFor();
      await uploadButton.click();
      await card.getByRole("link", { name: "Open file" }).waitFor();
    } finally {
      await close();
    }
  });
});
