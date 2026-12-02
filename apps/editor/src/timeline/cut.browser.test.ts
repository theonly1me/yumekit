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

const timelinesSchema = z.object({
  timelines: z.array(
    z.object({
      tracks: z.array(
        z.object({
          clips: z.array(
            z.looseObject({
              id: z.string(),
              crop: z.object({ zoom: z.number() }).optional(),
            }),
          ),
        }),
      ),
    }),
  ),
});

async function clipsOfProject() {
  const { timelines } = timelinesSchema.parse(
    await engineRequest({ engine: runningEngine(), path: "/api/project" }),
  );
  return timelines.flatMap((timeline) =>
    timeline.tracks.flatMap((track) => track.clips),
  );
}

beforeAll(async () => {
  engine = await runEngine();
  await buildCounterProject(engine);
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

async function openTimeline() {
  const editor = await openEditor(runningEngine().url);
  await editor.page.getByRole("switch", { name: "Detailed timeline" }).check();
  await editor.page
    .getByRole("button", { name: "Second counter", exact: true })
    .first()
    .click();
  return editor;
}

describe("the Cut", () => {
  it("splits the picked clip at the playhead", async () => {
    const editor = await openTimeline();
    const before = (await clipsOfProject()).length;
    const split = editor.page.getByRole("button", {
      name: "Split at the playhead",
    });

    expect(await split.isDisabled()).toBe(true);
    await editor.page
      .getByRole("slider", { name: "Position in the video" })
      .fill(String(clipLengthFrames + 10));
    await split.click();

    await expect
      .poll(async () => (await clipsOfProject()).length)
      .toBe(before + 1);
    await editor.close();
  });

  it("crops the picked clip for this shape", async () => {
    const editor = await openTimeline();

    await editor.page.getByRole("slider", { name: "Zoom" }).press("ArrowRight");

    await expect
      .poll(async () =>
        (await clipsOfProject()).some((clip) => clip.crop !== undefined),
      )
      .toBe(true);
    await editor.close();
  });

  it("zooms the timeline with the scroll wheel", async () => {
    const editor = await openTimeline();
    const scroller = editor.page.locator(".tracks-scroll");
    const widthOf = () =>
      scroller.evaluate((element) => element.scrollWidth - element.clientWidth);

    expect(await widthOf()).toBeLessThanOrEqual(1);
    await scroller.hover();
    await editor.page.mouse.wheel(0, -600);

    await expect.poll(widthOf).toBeGreaterThan(100);
    await editor.close();
  });

  it("zooms the timeline with the zoom buttons, for a touch screen", async () => {
    const editor = await openTimeline();
    const scroller = editor.page.locator(".tracks-scroll");
    const widthOf = () =>
      scroller.evaluate((element) => element.scrollWidth - element.clientWidth);

    await editor.page.getByRole("button", { name: "Zoom in" }).click();
    await editor.page.getByRole("button", { name: "Zoom in" }).click();

    await expect.poll(widthOf).toBeGreaterThan(100);
    await editor.page.getByRole("button", { name: "Zoom out" }).click();
    await editor.page.getByRole("button", { name: "Zoom out" }).click();
    await expect.poll(widthOf).toBeLessThanOrEqual(1);
    await editor.close();
  });
});
