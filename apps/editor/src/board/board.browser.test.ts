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

const planSchema = z.object({
  bible: z.object({
    storyPlan: z.object({
      shots: z.array(
        z.object({
          id: z.string(),
          name: z.string().optional(),
          locked: z.boolean().optional(),
        }),
      ),
      chapters: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          paragraphs: z.array(z.string()).optional(),
        }),
      ),
    }),
  }),
});

async function storyPlan() {
  return planSchema.parse(
    await engineRequest({ engine: runningEngine(), path: "/api/project" }),
  ).bible.storyPlan;
}

beforeAll(async () => {
  engine = await runEngine();
  await buildChapterFilm(engine);
  await engine.callTool({
    name: "set_shot_name",
    input: { shot_id: "a", name: "The ferry leaves" },
  });
  await engine.callTool({
    name: "set_chapter_text",
    input: {
      chapter_id: "harbor",
      paragraphs: ["Wren takes the ferry out alone."],
    },
  });
  await engine.callTool({
    name: "open_take",
    input: { step: "pictures", chapter_id: "harbor" },
  });
  await engine.callTool({
    name: "ready_take",
    input: {
      items: [
        { id: "a-start", note: "The ferry at the quay." },
        { id: "b-start", note: "The open water." },
      ],
    },
  });
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

describe("the Board", () => {
  it("shows each version under the name of its shot, and the prose of the chapter", async () => {
    const { page, close } = await openProject(runningEngine().url);
    const shot = page.getByRole("region", { name: "Shot 1" });

    await shot.getByRole("textbox", { name: "Name of shot 1" }).waitFor();
    expect(
      await shot.getByRole("textbox", { name: "Name of shot 1" }).innerText(),
    ).toBe("The ferry leaves");
    expect(await shot.getByRole("article").count()).toBe(1);
    expect(
      await page
        .getByRole("textbox", { name: "Paragraph 1 of the chapter" })
        .innerText(),
    ).toBe("Wren takes the ferry out alone.");
    await close();
  });

  it("renames a shot and a chapter in place", async () => {
    const { page, close } = await openProject(runningEngine().url);
    const name = page.getByRole("textbox", { name: "Name of shot 2" });
    await name.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("Open water");
    await page.keyboard.press("Enter");
    const title = page.getByRole("textbox", { name: "Name of the chapter" });
    await title.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("Leaving the harbor");
    await title.press("Enter");

    await expect
      .poll(async () => {
        const plan = await storyPlan();
        return [plan.shots[1]?.name, plan.chapters[0]?.title];
      })
      .toEqual(["Open water", "Leaving the harbor"]);
    await close();
  });

  it("locks and unlocks a shot", async () => {
    const { page, close } = await openProject(runningEngine().url);
    const shot = page.getByRole("region", { name: "Shot 1" });

    await shot.getByRole("button", { name: "Approve and lock" }).click();
    await shot.getByRole("button", { name: "Unlock" }).waitFor();
    expect((await storyPlan()).shots[0]?.locked).toBe(true);
    await shot.getByRole("button", { name: "Unlock" }).click();
    await shot.getByRole("button", { name: "Approve and lock" }).waitFor();
    expect((await storyPlan()).shots[0]?.locked).toBeUndefined();
    await close();
  });

  it("lists the chapters on the Board, and opens one", async () => {
    const { page, close } = await openProject(runningEngine().url);

    await page
      .getByRole("navigation", { name: "Places" })
      .getByRole("button", { name: "Board" })
      .click();
    const cards = page.getByRole("region", { name: "Chapters" });
    expect(await cards.getByRole("listitem").count()).toBe(3);
    expect(await page.getByText(/^Mark only what needs a change/).count()).toBe(
      0,
    );
    await cards
      .getByRole("button", { name: "Open chapter 2, Into the fog" })
      .click();

    expect(
      await page
        .getByRole("textbox", { name: "Name of the chapter" })
        .innerText(),
    ).toBe("Into the fog");
    await close();
  });

  it("lists the media of a chapter, and discards and restores a picture", async () => {
    const { page, close } = await openProject(runningEngine().url);

    await page.getByRole("button", { name: "Media", exact: true }).click();
    const media = page.getByRole("region", { name: "Media of the chapter" });
    const shotA = media.getByRole("listitem").filter({ hasText: "Shot a" });
    await expect
      .poll(() => shotA.filter({ hasText: "Clip" }).locator("img").count())
      .toBe(1);
    expect(await shotA.filter({ hasText: "Picture" }).count()).toBe(1);
    const row = media
      .getByRole("listitem")
      .filter({ hasText: "Shot a" })
      .first();
    await row.getByRole("button", { name: "Discard" }).click();
    await row.getByRole("button", { name: "Restore" }).waitFor();
    expect(
      await page.getByRole("button", { name: "Empty discarded" }).isEnabled(),
    ).toBe(true);
    await row.getByRole("button", { name: "Restore" }).click();
    await row.getByRole("button", { name: "Discard" }).waitFor();
    await close();
  });
});
