import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { buildChapterFilm } from "../testing/chapterFilm.js";
import { closeBrowser, openProject } from "../testing/editorPage.js";
import { engineRequest } from "../testing/mediaTestTools.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

const cameraSchema = z.object({
  bible: z.object({
    storyPlan: z.object({
      shots: z.array(
        z.object({
          camera: z.looseObject({
            light: z.string().optional(),
            color: z.string().optional(),
          }),
        }),
      ),
    }),
  }),
});

async function firstCamera() {
  return cameraSchema.parse(
    await engineRequest({ engine: runningEngine(), path: "/api/project" }),
  ).bible.storyPlan.shots[0]?.camera;
}

beforeAll(async () => {
  engine = await runEngine();
  await buildChapterFilm(engine);
  await engine.callTool({
    name: "open_take",
    input: { step: "pictures", chapter_id: "harbor" },
  });
  await engine.callTool({
    name: "ready_take",
    input: { items: [{ id: "a-start", note: "The ferry at the quay." }] },
  });
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

describe("the camera choices of a shot on the Board", () => {
  it("changes the light and the color with a click each", async () => {
    const { page, close } = await openProject(runningEngine().url);
    const shot = page.getByRole("region", { name: "Shot 1" });

    await shot.getByRole("button", { name: "Light: not set" }).click();
    await shot.getByRole("button", { name: "Light: Dawn" }).waitFor();
    await shot.getByRole("button", { name: "Color: not set" }).click();

    await shot.getByRole("button", { name: "Color: Natural" }).waitFor();
    await expect
      .poll(firstCamera)
      .toMatchObject({ light: "dawn", color: "natural" });
    await close();
  });
});
