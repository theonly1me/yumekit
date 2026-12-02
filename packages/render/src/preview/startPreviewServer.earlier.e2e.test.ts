import { openProject } from "@yumekit/project";
import { describe, expect, it } from "vitest";
import {
  createRenderProject,
  moduleScene,
  sceneTracks,
} from "../testing/renderProject.js";
import { solidColorCode } from "../testing/sceneCodes.js";
import { valueOf } from "../testing/valueOf.js";
import { startPreviewServer } from "./startPreviewServer.js";

function clipOf(durationFrames: number) {
  return sceneTracks({
    tracks: [[{ id: "one", sceneId: "square", startFrame: 0, durationFrames }]],
  });
}

async function previewDataOf(pageUrl: string): Promise<unknown> {
  const page = new URL(pageUrl);
  const response = await fetch(`${page.origin}/preview-data${page.search}`);
  return response.json();
}

describe("the preview of an earlier version", () => {
  it("draws the project as it was before the last steps", async () => {
    const folder = await createRenderProject({
      edits: [
        moduleScene({ sceneId: "square", code: solidColorCode }),
        clipOf(10),
      ],
    });
    const opened = await openProject({ folder });
    if (!opened.ok) throw new Error(opened.failure.message);
    await opened.value.applyEdits([clipOf(20)]);
    const server = valueOf(await startPreviewServer({ projectFolder: folder }));
    try {
      expect(await previewDataOf(server.pageUrlOf("wide"))).toEqual(
        expect.objectContaining({ ok: true, frameCount: 20 }),
      );
      expect(
        await previewDataOf(
          server.earlierPageUrlOf({ outputId: "wide", stepsBack: 1 }),
        ),
      ).toEqual(expect.objectContaining({ ok: true, frameCount: 10 }));
      expect(
        await previewDataOf(
          server.earlierPageUrlOf({ outputId: "wide", stepsBack: 9 }),
        ),
      ).toEqual(
        expect.objectContaining({ ok: false, kind: "version-not-kept" }),
      );
    } finally {
      await server.close();
    }
  }, 60_000);
});
