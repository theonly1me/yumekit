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
      outputId: z.string(),
      tracks: z.array(
        z.object({
          clips: z.array(
            z.looseObject({ id: z.string(), durationFrames: z.number() }),
          ),
        }),
      ),
    }),
  ),
});

async function secondClipLength(): Promise<number | undefined> {
  const { timelines } = timelinesSchema.parse(
    await engineRequest({ engine: runningEngine(), path: "/api/project" }),
  );
  return timelines
    .find((timeline) => timeline.outputId === "wide")
    ?.tracks.flatMap((track) => track.clips)
    .find((clip) => clip.id === "second")?.durationFrames;
}

async function shortenAsTheLead(): Promise<void> {
  const { origin, token } = runningEngine();
  const response = await fetch(`${origin}/api/tools/update_clip`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "x-yumekit-client": "agent",
    },
    body: JSON.stringify({
      input: { output_id: "wide", clip_id: "second", duration_frames: 20 },
    }),
  });
  expect(response.ok).toBe(true);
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
  await shortenAsTheLead();
  const editor = await openEditor(runningEngine().url);
  await editor.page.getByRole("switch", { name: "Detailed timeline" }).check();
  return editor;
}

describe("the ways to show the lead's changes", () => {
  it("compares the cut before and after the lead's change", async () => {
    const editor = await openTimeline();
    await editor.page.getByRole("button", { name: "Compare" }).click();

    await expect.poll(editor.scrubberFrame).toBe(clipLengthFrames);

    await expect
      .poll(() =>
        editor.page.getByTitle("Preview before the change").getAttribute("src"),
      )
      .toContain("stepsBack=1");
    const drawnFrameOf = (title: string) =>
      editor.page
        .frameLocator(`iframe[title="${title}"]`)
        .locator("[data-output-frame]")
        .getAttribute("data-output-frame");
    await expect
      .poll(() => drawnFrameOf("Preview of the video"))
      .toMatch(/^\d+$/);
    const shownFrame = await drawnFrameOf("Preview of the video");
    await expect
      .poll(() => drawnFrameOf("Preview before the change"))
      .toBe(shownFrame);
    await editor.close();
  });

  it("rejects the lead's change to one clip as a suggestion", async () => {
    const editor = await openTimeline();
    expect(await secondClipLength()).toBe(20);
    await editor.page.getByRole("button", { name: "Suggestions" }).click();

    await editor.page
      .getByRole("button", { name: "Reject the change to Second counter" })
      .click();

    await expect.poll(secondClipLength).toBe(clipLengthFrames);
    await expect
      .poll(() =>
        editor.page
          .getByRole("button", { name: /^Reject the change to/ })
          .count(),
      )
      .toBe(0);
    await editor.close();
  });

  it("marks the lead's change only on the output that it changed", async () => {
    const editor = await openTimeline();
    const marked = editor.page.locator('.scene-clip[data-changed="true"]');
    await expect.poll(() => marked.count()).toBe(1);

    await editor.page.getByRole("tab", { name: /Tall/ }).click();

    await expect.poll(() => marked.count()).toBe(0);
    await editor.close();
  });
});
