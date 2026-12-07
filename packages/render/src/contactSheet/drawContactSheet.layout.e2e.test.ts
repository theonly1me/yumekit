import { describe, expect, it } from "vitest";
import { createPictureRenderer } from "../index.js";
import {
  createRenderProject,
  moduleScene,
  sceneTracks,
} from "../testing/renderProject.js";
import { valueOf } from "../testing/valueOf.js";

const tallOutput = {
  id: "tall",
  label: "Tall",
  widthPixels: 540,
  heightPixels: 960,
};

function sceneCode(body: string): string {
  return `import { defineReactScene } from "@yumekit/scene";

const sticker = { position: "absolute", padding: "10px 24px", background: "#e0242b", color: "#ffffff", fontSize: 56, fontWeight: 900, whiteSpace: "nowrap" };

export default defineReactScene(() => (
  <div style={{ position: "absolute", inset: 0, background: "#0b0b0b" }}>
${body}
  </div>
));
`;
}

const scenes = {
  "crossed-bubble": sceneCode(`
    <div style={{ ...sticker, left: 60, top: 400, background: "#ffffff", color: "#111111", fontSize: 40 }}>I think it's better?</div>
    <svg style={{ position: "absolute", left: 150, top: 370, width: 160, height: 140 }}>
      <line x1="10" y1="10" x2="150" y2="130" stroke="#e0242b" strokeWidth="26" />
      <line x1="150" y1="10" x2="10" y2="130" stroke="#e0242b" strokeWidth="26" />
    </svg>`),
  "stacked-stickers": sceneCode(`
    <div style={{ ...sticker, left: 40, top: 300 }}>PARKED ONCE</div>
    <div style={{ ...sticker, left: 60, top: 320, background: "#111111" }}>DENIED</div>`),
  "struck-bubble": sceneCode(`
    <div style={{ ...sticker, left: 60, top: 400, background: "#ffffff", color: "#111111", fontSize: 40 }}>
      I think it's better?
      <div style={{ position: "absolute", left: 20, right: 20, top: "50%", height: 6, background: "#e0242b" }} />
    </div>`),
  "piece-at-the-edge": sceneCode(`
    <div style={{ ...sticker, left: 40, top: 500 }}>LUCKY ROLL</div>
    <div style={{ position: "absolute", left: 200, top: -180, width: 200, height: 200, borderRadius: 30, background: "#ffffff" }} />`),
  "caption-only": sceneCode(`
    <div data-caption="" style={{ position: "absolute", left: 0, right: 0, top: 760, textAlign: "center", color: "#ffffff", fontSize: 40, fontWeight: 900 }}>WANT A DEEPER</div>`),
  "travel-title": `import { defineReactScene } from "@yumekit/scene";

export default defineReactScene(() => (
  <div style={{ position: "absolute", inset: 0 }}>
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#f0a060, #305080)" }} />
    <h1 style={{ position: "absolute", left: 40, top: 380, margin: 0, color: "#ffffff", fontSize: 72, fontFamily: "Georgia" }}>Kyoto at dawn</h1>
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(transparent 50%, rgba(0, 0, 0, 0.5))" }} />
    <div data-caption="" style={{ position: "absolute", left: 0, right: 0, top: 760, textAlign: "center", color: "#ffffff", fontSize: 32 }}>the city wakes up</div>
  </div>
));
`,
  "circled-heading": sceneCode(`
    <div style={{ position: "absolute", left: 120, top: 300, color: "#ffffff", fontSize: 48, fontWeight: 900 }}>ANSWER KEY</div>
    <svg style={{ position: "absolute", left: 90, top: 270, width: 360, height: 120 }}>
      <ellipse cx="180" cy="60" rx="170" ry="52" fill="none" stroke="#e0242b" strokeWidth="8" />
    </svg>`),
  "scrolled-page": sceneCode(`
    <div style={{ position: "absolute", left: 40, top: 200, width: 460, height: 500, overflow: "hidden" }}>
      <div style={{ width: 460, height: 4000, background: "linear-gradient(#ffffff, #dddddd)" }} />
    </div>`),
  "sticker-on-a-screen": sceneCode(`
    <div style={{ position: "absolute", left: 40, top: 200, width: 460, padding: 16, background: "#1c1c1c", color: "#cccccc", fontSize: 14 }}>
      <p>Summarize this email in three bullet points</p>
      <p>Launch moved to the fourteenth</p>
    </div>
    <div style={{ ...sticker, left: 60, top: 210 }}>SAME PROMPT</div>`),
  "intended-overlap": sceneCode(`
    <div style={{ ...sticker, left: 40, top: 300 }}>BEFORE</div>
    <div data-overlap="intended" style={{ ...sticker, left: 60, top: 320, background: "#111111" }}>AFTER</div>`),
};

async function findingsOfEachScene() {
  const sceneIds = Object.keys(scenes);
  const folder = await createRenderProject({
    outputs: [tallOutput],
    edits: [
      ...Object.entries(scenes).map(([sceneId, code]) =>
        moduleScene({ sceneId, code }),
      ),
      sceneTracks({
        outputId: "tall",
        tracks: [
          [...sceneIds.entries()].map(([index, sceneId]) => ({
            id: sceneId,
            sceneId,
            startFrame: index * 10,
            durationFrames: 10,
          })),
        ],
      }),
    ],
  });
  const pictures = createPictureRenderer({ folder });
  try {
    const sheet = valueOf(
      await pictures.renderContactSheet({
        outputId: "tall",
        frames: sceneIds.map((...[, index]) => index * 10 + 5),
      }),
    );
    return Object.fromEntries(
      [...sceneIds.entries()].map(([index, sceneId]) => [
        sceneId,
        sheet.frames[index],
      ]),
    );
  } finally {
    await pictures.close();
  }
}

describe("the layout findings of a contact sheet", () => {
  it("finds text under an X, stacked stickers, a piece at the edge, and a caption-only frame, and stays quiet on designed overlaps, circles, scrolled pages, and stickers on small screen text", async () => {
    const findings = await findingsOfEachScene();

    expect(findings["crossed-bubble"]?.textCovered).toEqual([
      { text: "I think it's better?", by: "svg line" },
    ]);
    expect(findings["stacked-stickers"]?.textCovered).toEqual([
      { text: "PARKED ONCE", by: "DENIED" },
    ]);
    expect(findings["struck-bubble"]?.textCovered).toEqual([]);
    expect(findings["piece-at-the-edge"]?.partsCutOff).toEqual(["div"]);
    expect(findings["piece-at-the-edge"]?.textCovered).toEqual([]);
    expect(findings["caption-only"]?.captionOnly).toBe(true);
    expect(findings["travel-title"]).toMatchObject({
      textOutside: [],
      textCovered: [],
      partsCutOff: [],
      captionOnly: false,
    });
    expect(findings["intended-overlap"]?.textCovered).toEqual([]);
    expect(findings["circled-heading"]?.textCovered).toEqual([]);
    expect(findings["scrolled-page"]?.partsCutOff).toEqual([]);
    expect(findings["sticker-on-a-screen"]?.textCovered).toEqual([]);
  });
});
