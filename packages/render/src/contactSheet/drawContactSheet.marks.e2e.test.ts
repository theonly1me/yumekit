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
  return `import { defineReactScene, useSeconds } from "@yumekit/scene";
import { Mark } from "@yumekit/scene-kit";

function Bubble(props: { fadeAt?: number; children: string }) {
  const seconds = useSeconds();
  const gone = props.fadeAt !== undefined && seconds >= props.fadeAt;
  return <div style={{ width: 380, padding: 16, background: "#ffffff", color: "#111111", fontSize: 40, opacity: gone ? 0 : 1 }}>{props.children}</div>;
}

export default defineReactScene(() => (
  <div style={{ position: "absolute", inset: 0, background: "#0b0b0b" }}>
    <div style={{ position: "absolute", left: 60, top: 400 }}>
${body}
    </div>
  </div>
));
`;
}

const scenes = {
  "struck-bubble": sceneCode(
    `<Mark kind="strike" at={0}><Bubble>I think it's better?</Bubble></Mark>`,
  ),
  "crossed-bubble": sceneCode(
    `<Mark kind="x" at={0}><Bubble>I think it's better?</Bubble></Mark>`,
  ),
  "mark-left-behind": sceneCode(
    `<Mark kind="x" at={0}><Bubble fadeAt={0.1}>I think it's better?</Bubble></Mark>`,
  ),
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

describe("marks in a contact sheet", () => {
  it("stays quiet on a mark over its own target, and names a mark whose target is gone", async () => {
    const findings = await findingsOfEachScene();

    expect(findings["struck-bubble"]).toMatchObject({
      textCovered: [],
      marksOffTarget: [],
    });
    expect(findings["crossed-bubble"]).toMatchObject({
      textCovered: [],
      marksOffTarget: [],
    });
    expect(findings["mark-left-behind"]?.marksOffTarget).toEqual(["x mark"]);
  });
});
