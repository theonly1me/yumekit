import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  callTool,
  rawRequest,
  titleScene,
  withToken,
} from "../testing/rawRequest.js";
import { startChatEngine } from "./testing/chatEngine.js";

const lengthsSchema = z.object({
  timelines: z.array(
    z.object({
      outputId: z.string(),
      tracks: z.array(
        z.object({
          clips: z.array(
            z.object({ id: z.string(), durationFrames: z.number() }),
          ),
        }),
      ),
    }),
  ),
});

function timelineOf(lengths: { a: number; b: number }) {
  return {
    output_id: "wide",
    tracks: [
      {
        id: "main",
        kind: "scene",
        clips: [
          {
            id: "a",
            scene_id: titleScene.scene_id,
            start_frame: 0,
            duration_frames: lengths.a,
          },
          {
            id: "b",
            scene_id: titleScene.scene_id,
            start_frame: 40,
            duration_frames: lengths.b,
          },
        ],
      },
    ],
  };
}

async function chatWithTwoClips() {
  const chat = await startChatEngine({ steps: [] });
  await callTool({ ...chat.engine, name: "put_scene", input: titleScene });
  await callTool({
    ...chat.engine,
    name: "set_timeline",
    input: timelineOf({ a: 20, b: 20 }),
  });
  await callTool({
    ...chat.engine,
    name: "set_timeline",
    input: timelineOf({ a: 30, b: 30 }),
  });
  const lengths = async () => {
    const answer = await rawRequest({
      port: chat.engine.port,
      path: "/api/project",
      headers: withToken(chat.engine),
    });
    const wide = lengthsSchema
      .parse(JSON.parse(answer.body))
      .timelines.find((timeline) => timeline.outputId === "wide");
    return (wide?.tracks[0]?.clips ?? [])
      .map((clip) => `${clip.id}:${String(clip.durationFrames)}`)
      .join(" ");
  };
  const change = (await chat.readChat()).entries.at(-1);
  return { chat, lengths, changeId: change?.id ?? "" };
}

describe("a rejected clip of a change", () => {
  it("puts back one clip as it was before the change, and keeps the other clips", async () => {
    const { chat, lengths, changeId } = await chatWithTwoClips();

    const rejected = await chat.post({
      path: `/api/chat/changes/${changeId}/clips/b/reject`,
    });

    expect(rejected.status).toBe(200);
    expect(await lengths()).toBe("a:30 b:20");
    const newest = (await chat.readChat()).entries.at(-1);
    expect(newest).toEqual(
      expect.objectContaining({
        by: "person",
        summary: "You rejected the lead's change to one clip.",
      }),
    );
    await chat.post({ path: `/api/chat/changes/${newest?.id ?? ""}/undo` });
    expect(await lengths()).toBe("a:30 b:30");
  });

  it("refuses a clip that did not change, and changes nothing", async () => {
    const { chat, lengths, changeId } = await chatWithTwoClips();
    await chat.post({ path: `/api/chat/changes/${changeId}/clips/b/reject` });

    const again = await chat.post({
      path: `/api/chat/changes/${changeId}/clips/b/reject`,
    });

    expect(again.status).toBe(409);
    expect(await lengths()).toBe("a:30 b:20");
  });
});
