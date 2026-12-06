import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chatOf } from "../testing/chatTesting.js";
import { closeBrowser, openEditor } from "../testing/editorPage.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

beforeAll(async () => {
  engine = await runEngine({ fakeAgent: true });
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

describe("the work of an agent outside the editor", () => {
  it("shows its words and a line for each tool call as it works, and keeps the chat free for the person", async () => {
    const editor = await openEditor(runningEngine().url);
    const chat = chatOf(editor.page);
    const outside = chat.history.locator("li[data-outside]");

    await runningEngine().callTool({
      name: "tell_person",
      input: { text: "I am writing the script, so the scenes follow it." },
      asAgent: true,
    });
    await runningEngine().callTool({
      name: "set_script",
      input: { script: "Tea cools fast." },
      asAgent: true,
    });
    await runningEngine().callTool({
      name: "get_project",
      input: {},
      asAgent: true,
    });

    await expect
      .poll(() => outside.innerText())
      .toContain("I am writing the script, so the scenes follow it.");
    const text = await outside.innerText();
    expect(text).toContain("Agent outside the editor");
    expect(text).toContain("Writing the script set_script");
    expect(text).toContain("Script set (15 characters).");
    expect(text).toContain("Reading the project get_project");
    expect(text.indexOf("I am writing the script")).toBeLessThan(
      text.indexOf("Writing the script set_script"),
    );
    expect(
      await editor.page
        .getByRole("status")
        .filter({ hasText: "agent" })
        .innerText(),
    ).toBe("An agent outside the editor is working");
    expect(await chat.sendButton.isEnabled()).toBe(true);

    const undo = chat.history
      .locator(".change")
      .getByRole("button", { name: "Undo", exact: true });
    await undo.focus();
    await editor.page.keyboard.press("Enter");
    await expect
      .poll(() =>
        editor.page.evaluate(() => document.activeElement?.textContent),
      )
      .toBe("Undone");
  });
});
