import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { closeBrowser, openProject } from "../../testing/editorPage.js";
import { engineRequest } from "../../testing/mediaTestTools.js";
import { runEngine, type RunningEngine } from "../../testing/runEngine.js";
import { readyCutTake } from "../../testing/takeProject.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

const draftSchema = z.object({
  items: z.record(
    z.string(),
    z.looseObject({ moments: z.array(z.looseObject({})) }),
  ),
});

async function cutMoments(): Promise<unknown[]> {
  const takes = z
    .object({ takes: z.array(z.object({ id: z.string() })) })
    .parse(
      await engineRequest({ engine: runningEngine(), path: "/api/project" }),
    ).takes;
  const takeId = takes.at(-1)?.id ?? "";
  const { items } = draftSchema.parse(
    await engineRequest({
      engine: runningEngine(),
      path: `/api/take-drafts/${takeId}`,
    }),
  );
  return items["cut"]?.moments ?? [];
}

beforeAll(async () => {
  engine = await runEngine({ fakeAgent: true, withChromium: true });
  await readyCutTake(engine);
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

describe("a note on one clip of the cut", () => {
  it("marks the whole clip under the playhead, with its clip id", async () => {
    const { page, close } = await openProject(runningEngine().url);

    await page
      .getByRole("button", { name: 'Note on the clip "Counter"' })
      .click();

    await page
      .getByRole("textbox", {
        name: "Words for moment The clip from 0:00.0 to 0:01.0",
      })
      .waitFor();
    await expect.poll(cutMoments).toEqual([
      expect.objectContaining({
        seconds: 0,
        endSeconds: 1,
        clipId: "counter",
      }),
    ]);
    await close();
  });
});
