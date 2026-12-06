import { describe, expect, it } from "vitest";
import { callTool } from "../../testing/rawRequest.js";
import { startChatEngine } from "../testing/chatEngine.js";

const agent = { "x-yumekit-client": "agent" };

describe("the work of an agent outside the editor", () => {
  it("shows its words and each tool call with its result line in order, and one change with undo, until the person starts a request", async () => {
    const chat = await startChatEngine({ steps: [] });
    const call = (...[name, input]: [string, object]) =>
      callTool({ ...chat.engine, name, input, headers: agent });

    await call("tell_person", {
      text: "I am writing the script first, so the scenes follow the words.",
    });
    await call("get_project", {});
    await call("set_script", { script: "Tea cools fast." });
    await call("put_scene", {
      scene_id: "intro",
      title: "Intro",
      kit_component: "title-card",
      props: { heading: "Tea" },
    });
    await call("remove_scene", { scene_id: "missing" });
    const during = (await chat.readChat()).entries;

    await chat.ask({ text: "Make it calmer." });
    await chat.waitUntilIdle();
    const after = (await chat.readChat()).entries;

    expect(during).toEqual([
      expect.objectContaining({
        kind: "answer",
        state: "running",
        outside: true,
        madeWith: { program: "An agent outside the editor" },
        text: "",
        steps: [
          expect.objectContaining({
            tool: "tell_person",
            summary:
              "I am writing the script first, so the scenes follow the words.",
          }),
          expect.objectContaining({ tool: "get_project", state: "done" }),
          expect.objectContaining({
            tool: "set_script",
            state: "done",
            summary: "Script set (15 characters).",
          }),
          expect.objectContaining({ tool: "put_scene", state: "done" }),
          expect.objectContaining({ tool: "remove_scene", state: "failed" }),
        ],
      }),
      expect.objectContaining({
        kind: "change",
        by: "ai",
        undoSteps: 2,
        summary: "An agent outside the editor is changing the project.",
      }),
    ]);
    expect(after.slice(0, 2)).toEqual([
      expect.objectContaining({ kind: "answer", outside: true, state: "done" }),
      expect.objectContaining({
        kind: "change",
        summary:
          "I am writing the script first, so the scenes follow the words.",
      }),
    ]);
    expect(after[2]).toMatchObject({
      kind: "request",
      text: "Make it calmer.",
    });
  });
});
