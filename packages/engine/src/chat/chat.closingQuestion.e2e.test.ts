import { describe, expect, it } from "vitest";
import { startChatEngine } from "./testing/chatEngine.js";
import { init, result, toolUse, whole } from "./testing/claudeLines.js";

describe("questions in the final message of a turn", () => {
  it("opens one written answer for a question followed by choices in chat text", async () => {
    const question = "Portrait or landscape?";
    const chat = await startChatEngine({
      steps: [
        init,
        whole("**" + question + "**\n\n- Portrait\n- Landscape"),
        result("completed"),
      ].map((print) => ({ print })),
    });
    await chat.ask({ text: "What formats can I use?" });
    const { entries } = await chat.waitUntilIdle();
    expect(entries.filter((entry) => entry.kind === "questions")).toMatchObject(
      [{ state: "open", questions: [{ text: question, options: [] }] }],
    );
  });

  it.each([
    [whole('The narrator asks, "Where are we?"'), result("completed")],
    [whole("> Can you see the harbor?"), result("completed")],
    [whole("Can we use the harbor?"), result("failed")],
    [
      whole("Can we use the harbor?"),
      toolUse({ callId: "read", tool: "get_project" }),
      result("completed"),
    ],
  ])(
    "keeps quotes, failed answers, and text before a tool call in the transcript",
    async (...lines) => {
      const chat = await startChatEngine({
        steps: [init, ...lines].map((print) => ({ print })),
      });
      await chat.ask({ text: "Read the scene." });

      const { entries } = await chat.waitUntilIdle();
      expect(entries.some((entry) => entry.kind === "questions")).toBe(false);
    },
  );
});
