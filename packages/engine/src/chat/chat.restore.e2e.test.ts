import { describe, expect, it } from "vitest";
import {
  callTool,
  rawRequest,
  textFieldOf,
  withToken,
} from "../testing/rawRequest.js";
import { startChatEngine } from "./testing/chatEngine.js";

async function chatWithScripts(scripts: string[]) {
  const chat = await startChatEngine({ steps: [] });
  for (const script of scripts) {
    await callTool({ ...chat.engine, name: "set_script", input: { script } });
  }
  const changeIds = (await chat.readChat()).entries.map((entry) => entry.id);
  const scriptNow = async () => {
    const answer = await rawRequest({
      port: chat.engine.port,
      path: "/api/project",
      headers: withToken(chat.engine),
    });
    return textFieldOf({ answer, name: "script" });
  };
  return { chat, changeIds, scriptNow };
}

describe("an earlier version in the chat", () => {
  it("restores the version before a change as a new change, and keeps the later changes", async () => {
    const { chat, changeIds, scriptNow } = await chatWithScripts([
      "one",
      "two",
      "three",
    ]);

    const restored = await chat.post({
      path: `/api/chat/changes/${changeIds[1] ?? ""}/restore`,
    });

    expect(restored.status).toBe(200);
    expect(await scriptNow()).toBe("one");
    const entries = (await chat.readChat()).entries;
    expect(entries.map((entry) => entry["undone"])).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(entries.at(-1)).toEqual(
      expect.objectContaining({
        by: "person",
        summary: "Went back to the version before: You changed the script.",
      }),
    );

    await chat.post({
      path: `/api/chat/changes/${entries.at(-1)?.id ?? ""}/undo`,
    });
    expect(await scriptNow()).toBe("three");
  });

  it("gives a preview page of the version before a change", async () => {
    const { chat, changeIds } = await chatWithScripts(["one", "two"]);
    const previewOf = (before: string) =>
      rawRequest({
        port: chat.engine.port,
        path: `/api/preview?output=wide&before=${before}`,
        headers: withToken(chat.engine),
      });

    const answer = await previewOf(changeIds[0] ?? "");

    expect(
      new URL(textFieldOf({ answer, name: "pageUrl" })).searchParams.get(
        "stepsBack",
      ),
    ).toBe("2");
    expect((await previewOf("nothing")).status).toBe(404);
  });
});
