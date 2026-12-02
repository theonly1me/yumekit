import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildChapterFilm } from "../testing/chapterFilm.js";
import { closeBrowser, sharedBrowser } from "../testing/editorPage.js";
import {
  fitsTheWindow,
  openPhonePage,
  pageWidthOf,
} from "../testing/pageWidth.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

beforeAll(async () => {
  engine = await runEngine();
  await buildChapterFilm(engine);
  await engine.callTool({
    name: "set_shot_name",
    input: { shot_id: "a", name: "The ferry leaves the quay at first light" },
  });
  await engine.callTool({
    name: "open_take",
    input: { step: "pictures", chapter_id: "harbor" },
  });
  await engine.callTool({
    name: "ready_take",
    input: { items: [{ id: "a-start", note: "The ferry at the quay." }] },
  });
}, 120_000);

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

async function topsOfCards(page: Page): Promise<number[]> {
  return page
    .getByRole("region", { name: "Chapters" })
    .getByRole("listitem")
    .evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().top)),
    );
}

describe("the Board at the width of a phone", () => {
  it("keeps the chapter page, the media list, and the chapter cards inside 390 pixels", async () => {
    const { page, close } = await openPhonePage({
      browser: await sharedBrowser(),
      url: runningEngine().url,
    });
    await page.getByRole("region", { name: "Shot 1" }).waitFor();
    expect(await pageWidthOf(page)).toEqual(fitsTheWindow);

    await page.getByRole("button", { name: "Media", exact: true }).click();
    await page.getByRole("region", { name: "Media of the chapter" }).waitFor();
    expect(await pageWidthOf(page)).toEqual(fitsTheWindow);

    await page
      .getByRole("navigation", { name: "Places" })
      .getByRole("button", { name: "Board" })
      .click();
    await page.getByRole("region", { name: "Chapters" }).waitFor();
    expect(await pageWidthOf(page)).toEqual(fitsTheWindow);
    const [first, second, third] = await topsOfCards(page);
    expect(first).toBe(second);
    expect(third).toBeGreaterThan(first ?? 0);
    await close();
  });
});
