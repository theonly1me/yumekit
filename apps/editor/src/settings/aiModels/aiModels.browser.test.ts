import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { readSettings } from "../../testing/chatTesting.js";
import { closeBrowser, openEditor } from "../../testing/editorPage.js";
import { openMoreSettings } from "../../testing/mediaTestTools.js";
import { runEngine, type RunningEngine } from "../../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

beforeAll(async () => {
  engine = await runEngine({
    fakeAgent: true,
    environment: { CODEX_HOME: "" },
  });
  const catalog = join(engine.projectFolder, "..", "home", ".codex");
  await mkdir(catalog, { recursive: true });
  await writeFile(
    join(catalog, "models_cache.json"),
    JSON.stringify({
      models: [
        {
          slug: "studio-model",
          visibility: "list",
          supported_reasoning_levels: [
            { effort: "medium" },
            { effort: "ultra" },
          ],
        },
        { slug: "hidden-model", visibility: "hide" },
      ],
    }),
  );
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

const savedSchema = z.object({
  models: z.object({
    "claude-code": z.object({ lead: z.record(z.string(), z.string()) }),
  }),
});

async function leadChoiceOf(engine: RunningEngine) {
  const saved = savedSchema.safeParse(await readSettings(engine));
  return saved.success ? saved.data.models["claude-code"].lead : undefined;
}

async function openAiSettings() {
  const editor = await openEditor(runningEngine().url);
  await editor.page.locator(".agent-line").click();
  const settings = editor.page.getByRole("dialog", { name: "Settings" });
  const choices = settings.getByRole("list", {
    name: "The model and effort of the AI",
    exact: true,
  });
  return { editor, settings, choices };
}

describe("the model and the effort in Settings", () => {
  it("names the two AIs in plain words and saves the model and the effort of each one", async () => {
    const { editor, choices } = await openAiSettings();
    const page = editor.page;

    await expect.poll(() => choices.getByRole("listitem").count()).toBe(1);
    await openMoreSettings(page);
    const checkerChoices = page.getByRole("list", {
      name: "The model and effort of the AI that checks the work",
    });
    await expect
      .poll(() => checkerChoices.getByRole("listitem").count())
      .toBe(1);
    const rows = [
      ...(await choices.locator(".setting-name").allInnerTexts()),
      ...(await checkerChoices.locator(".setting-name").allInnerTexts()),
    ];
    expect(rows).toEqual([
      "The AI that makes the film\nIt writes the story, plans the shots, and builds the video.",
      "The AI that checks the work\nIt looks at each picture and clip, and says what to keep and what to make again.",
    ]);
    const leadModel = page.getByLabel("The AI that makes the film: model");
    expect(await leadModel.inputValue()).toBe("");
    await leadModel.selectOption("sonnet");
    await page
      .getByLabel("The AI that makes the film: effort")
      .selectOption("low");
    await page
      .getByLabel("The AI that checks the work: effort")
      .selectOption("max");

    await expect
      .poll(() => readSettings(runningEngine()))
      .toMatchObject({
        models: {
          "claude-code": {
            lead: { model: "sonnet", effort: "low" },
            critic: { effort: "max" },
          },
        },
      });
    await editor.close();
  });

  it("keeps the choice after a reload, and an empty model lets the program pick again", async () => {
    const { editor } = await openAiSettings();
    const leadModel = editor.page.getByLabel(
      "The AI that makes the film: model",
    );

    await expect.poll(() => leadModel.inputValue()).toBe("sonnet");
    await leadModel.selectOption("");

    await expect
      .poll(() => leadChoiceOf(runningEngine()))
      .toEqual({
        effort: "low",
      });
    await editor.close();
  });
  it("uses the Codex catalog, accepts a custom ID and retains each program's settings", async () => {
    const { editor, settings } = await openAiSettings();
    const model = settings.getByLabel("The AI that makes the film: model", {
      exact: true,
    });
    const effort = settings.getByLabel("The AI that makes the film: effort");
    const switchStarted = Promise.withResolvers<undefined>();
    const letSwitchFinish = Promise.withResolvers<undefined>();
    await editor.page.route(
      "**/api/settings/agent",
      async (route) => {
        switchStarted.resolve(undefined);
        await letSwitchFinish.promise;
        await route.continue();
      },
      { times: 1 },
    );
    await settings.getByRole("button", { name: "Use Codex" }).click();
    await switchStarted.promise;
    try {
      await model.selectOption("studio-model", { timeout: 5_000 });
    } finally {
      letSwitchFinish.resolve(undefined);
    }
    expect(await model.locator("option").allTextContents()).not.toContain(
      "hidden-model",
    );
    expect(await effort.locator("option").allTextContents()).toEqual([
      "Codex decides",
      "Medium",
      "Ultra",
    ]);
    await effort.selectOption("ultra");
    await expect
      .poll(() => readSettings(runningEngine()))
      .toMatchObject({
        models: { codex: { lead: { model: "studio-model", effort: "ultra" } } },
      });
    await model.selectOption({ label: "Enter a model ID" });
    const custom = settings.getByLabel("The AI that makes the film: model ID");
    await custom.fill("studio-custom");
    await custom.press("Enter");
    await expect
      .poll(() => readSettings(runningEngine()))
      .toMatchObject({
        models: {
          codex: { lead: { model: "studio-custom", effort: "ultra" } },
        },
      });
    await settings.getByRole("button", { name: "Use Claude Code" }).click();
    await expect.poll(() => effort.inputValue()).toBe("low");
    await settings.getByRole("button", { name: "Use Codex" }).click();
    await expect.poll(() => custom.inputValue()).toBe("studio-custom");
    expect(await effort.inputValue()).toBe("ultra");
    await editor.close();
  });
});
