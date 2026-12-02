import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { buildChapterFilm } from "../testing/chapterFilm.js";
import { closeBrowser, openEditor } from "../testing/editorPage.js";
import { engineRequest } from "../testing/mediaTestTools.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

const scenesSchema = z.object({
  scenes: z.array(
    z.object({
      id: z.string(),
      source: z.object({ props: z.record(z.string(), z.unknown()) }),
    }),
  ),
});

async function focusOfFirstClip(): Promise<unknown> {
  const { scenes } = scenesSchema.parse(
    await engineRequest({ engine: runningEngine(), path: "/api/project" }),
  );
  return scenes.find((scene) => scene.source.props["assetId"] === "a-clip")
    ?.source.props["focus"];
}

beforeAll(async () => {
  engine = await runEngine();
  await buildChapterFilm(engine);
  await engine.callTool({
    name: "set_shot_name",
    input: { shot_id: "a", name: "The ferry leaves" },
  });
  await engine.callTool({
    name: "copy_timeline",
    input: { from_output_id: "wide", to_output_id: "tall" },
  });
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

async function openTimeline() {
  const editor = await openEditor(runningEngine().url);
  await editor.page.getByRole("switch", { name: "Detailed timeline" }).check();
  return editor;
}

describe("the clips of the Cut", () => {
  it("names a clip by the name of its shot", async () => {
    const editor = await openTimeline();

    await expect
      .poll(() =>
        editor.page
          .locator(".scene-lane")
          .getByRole("button", { name: "The ferry leaves", exact: true })
          .count(),
      )
      .toBe(1);
    await editor.close();
  });

  it("marks a clip of another shape until the person frames it", async () => {
    const editor = await openTimeline();
    await editor.page.getByRole("tab", { name: /Tall/ }).click();
    const marked = editor.page.locator(".scene-clip:has(.reframe-mark)");

    await expect.poll(() => marked.count()).toBe(6);
    await editor.page
      .locator(".scene-lane")
      .getByRole("button", { name: "The ferry leaves", exact: true })
      .click();
    await editor.page
      .getByRole("group", { name: /^Frame for/ })
      .getByRole("slider", { name: "Left to right" })
      .press("ArrowRight");

    await expect.poll(focusOfFirstClip).toEqual({ x: 0.51, y: 0.5 });
    await expect.poll(() => marked.count()).toBe(5);
    await editor.close();
  });
});
