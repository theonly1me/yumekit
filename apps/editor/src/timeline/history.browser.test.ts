import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import {
  buildCounterProject,
  clipLengthFrames,
} from "../testing/counterProject.js";
import { closeBrowser, openEditor } from "../testing/editorPage.js";
import { engineRequest } from "../testing/mediaTestTools.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

const lengthsSchema = z.object({
  timelines: z.array(
    z.object({
      tracks: z.array(
        z.object({
          clips: z.array(z.object({ durationFrames: z.number() })),
        }),
      ),
    }),
  ),
});

async function firstClipLength(): Promise<number | undefined> {
  const { timelines } = lengthsSchema.parse(
    await engineRequest({ engine: runningEngine(), path: "/api/project" }),
  );
  return timelines[0]?.tracks[0]?.clips[0]?.durationFrames;
}

beforeAll(async () => {
  engine = await runEngine();
  await buildCounterProject(engine);
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

async function openWithSplit() {
  const editor = await openEditor(runningEngine().url);
  await editor.page.getByRole("switch", { name: "Detailed timeline" }).check();
  await editor.page
    .getByRole("button", { name: "First counter", exact: true })
    .first()
    .click();
  await editor.page
    .getByRole("slider", { name: "Position in the video" })
    .fill(String(Math.round(clipLengthFrames / 2)));
  await editor.page
    .getByRole("button", { name: "Split at the playhead" })
    .click();
  await expect.poll(firstClipLength).toBeLessThan(clipLengthFrames);
  await editor.page.getByText(/^History of the cut, \d+ changes?$/).click();
  return editor;
}

describe("the History of the Cut", () => {
  it("lists each change, and goes back to before one", async () => {
    const editor = await openWithSplit();

    await editor.page
      .getByRole("button", { name: "Go back to before this change" })
      .first()
      .click();

    await expect.poll(firstClipLength).toBe(clipLengthFrames);
    await editor.close();
  });

  it("shows the cut before a change, and restores it as a new change", async () => {
    const editor = await openWithSplit();
    const history = editor.page.locator(".cut-history li");
    const changesBefore = await history.count();

    await editor.page
      .getByRole("button", { name: "Watch the cut before" })
      .first()
      .click();
    await expect
      .poll(() =>
        editor.page.getByTitle("Preview of the video").getAttribute("src"),
      )
      .toContain("stepsBack=1");
    expect(await firstClipLength()).toBeLessThan(clipLengthFrames);
    await editor.page
      .getByRole("button", { name: "Restore this version" })
      .click();

    await expect.poll(firstClipLength).toBe(clipLengthFrames);
    await expect.poll(() => history.count()).toBe(changesBefore + 1);
    expect(await editor.page.locator(".watch-bar").count()).toBe(0);
    expect(
      await history.getByText(/^Went back to the version before:/).count(),
    ).toBe(1);
    await editor.close();
  });

  it("lists the changes of the cut, and every change of the project on request", async () => {
    const editor = await openWithSplit();
    const history = editor.page.locator(".cut-history li");
    const cutChanges = await history.count();

    await editor.page
      .getByRole("checkbox", { name: /^Show every change of the project/ })
      .check();

    await expect.poll(() => history.count()).toBeGreaterThan(cutChanges);
    expect(
      await history.getByText("You changed the text of a scene.").count(),
    ).toBeGreaterThan(0);
    await editor.close();
  });
});
