import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../testing/harnessFixture.js";

const stackedCode = `import { defineReactScene } from "@yumekit/scene";

export default defineReactScene(() => (
  <div style={{ position: "absolute", inset: 0, background: "#0b0b0b" }}>
    <div style={{ position: "absolute", left: 20, top: 40, padding: 8, background: "#e0242b", color: "#ffffff", fontSize: 32, fontWeight: 900, whiteSpace: "nowrap" }}>PARKED ONCE</div>
    <div style={{ position: "absolute", left: 36, top: 56, padding: 8, background: "#111111", color: "#ffffff", fontSize: 32, fontWeight: 900, whiteSpace: "nowrap" }}>DENIED</div>
  </div>
));
`;

async function videoOfTwoClips(): Promise<Harness> {
  const harness = await startHarness();
  await harness.call({
    name: "put_scene",
    arguments: {
      scene_id: "intro",
      title: "Intro",
      kit_component: "title-card",
      props: { heading: "Launch" },
    },
  });
  await harness.call({
    name: "put_scene",
    arguments: { scene_id: "license", title: "License", code: stackedCode },
  });
  await harness.call({ name: "set_tempo", arguments: { tempo: 120 } });
  await harness.call({
    name: "set_timeline",
    arguments: {
      output_id: "wide",
      tracks: [
        {
          id: "main",
          kind: "scene",
          clips: [
            { id: "one", scene_id: "intro", start_beat: 0, duration_beats: 8 },
            {
              id: "two",
              scene_id: "license",
              start_beat: 8,
              duration_beats: 8,
              transition: { kind: "fade", duration_beats: 1 },
            },
          ],
        },
      ],
    },
  });
  return harness;
}

describe("contact_sheet at clip edges", () => {
  it("shows each clip after it settles and before it leaves, and names text that a sticker covers", async () => {
    const harness = await videoOfTwoClips();

    const sheet = await harness.call({
      name: "contact_sheet",
      arguments: { output_id: "wide", at_clip_edges: true },
    });
    const frames = Array.isArray(sheet.data["frames"])
      ? sheet.data["frames"]
      : [];

    expect(frames).toEqual([
      expect.objectContaining({ frame: 8 }),
      expect.objectContaining({ frame: 118 }),
      expect.objectContaining({ frame: 143 }),
      expect.objectContaining({ frame: 238 }),
    ]);
    expect(sheet.text).toContain(
      "at the entrance and the exit of each scene clip",
    );
    expect(sheet.data["warnings"]).toEqual([
      expect.objectContaining({ kind: "text-covered", frame: 143 }),
      expect.objectContaining({ kind: "text-covered", frame: 238 }),
    ]);
    expect(sheet.text).toContain('"DENIED" covers the text "PARKED ONCE"');
  });

  it("starts at from_seconds", async () => {
    const harness = await videoOfTwoClips();

    const sheet = await harness.call({
      name: "contact_sheet",
      arguments: { output_id: "wide", at_clip_edges: true, from_seconds: 4.5 },
    });
    const frames = Array.isArray(sheet.data["frames"])
      ? sheet.data["frames"]
      : [];

    expect(frames).toEqual([
      expect.objectContaining({ frame: 143 }),
      expect.objectContaining({ frame: 238 }),
    ]);
  });
});
