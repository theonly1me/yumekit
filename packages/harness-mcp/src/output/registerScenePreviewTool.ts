import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { RenderScale } from "@yumekit/render";
import { z } from "zod";
import type { HarnessContext } from "../context.js";
import { idInput, scaleInput } from "../inputs.js";
import { findScene } from "../lookups.js";
import { failureResult } from "../results.js";
import { atSecondsInput, rangeInput, type RangeInput } from "./previewTimes.js";
import { renderFailureOf } from "./renderFailures.js";
import { scenePreviewFramesOf } from "./scenePreviewFrames.js";

const defaultPreviewScale = 0.25;

async function sceneStillsResult(options: {
  context: HarnessContext;
  outputId: string;
  sceneIds: string[];
  scale: RenderScale;
  frame: number | undefined;
  atSeconds: number[] | undefined;
  range: RangeInput | undefined;
}): Promise<CallToolResult> {
  const { context, outputId, sceneIds, scale } = options;
  const snapshot = context.store.read();
  for (const sceneId of sceneIds) {
    const found = findScene({ snapshot, sceneId });
    if (!found.ok) return failureResult(found.failure);
  }
  const planned = scenePreviewFramesOf({ ...options, snapshot });
  if (!planned.ok) return failureResult(planned.failure);
  const { durationFrames, frames } = planned.value;
  const { framesPerSecond } = snapshot.project;
  const images: { type: "image"; data: string; mimeType: string }[] = [];
  const pictures: {
    scene_id: string;
    frame: number;
    seconds: number;
    width_pixels: number;
    height_pixels: number;
  }[] = [];
  const rendered = await context.pictures.renderSceneFrames({
    outputId,
    sceneIds,
    durationFrames,
    frames,
    scale,
  });
  if (!rendered.ok) return failureResult(renderFailureOf(rendered.failure));
  rendered.value.forEach((...[picture, index]) => {
    images.push({
      type: "image",
      data: Buffer.from(picture.png).toString("base64"),
      mimeType: "image/png",
    });
    const frame = frames[index % frames.length] ?? 0;
    pictures.push({
      scene_id: sceneIds[Math.floor(index / frames.length)] ?? "",
      frame,
      seconds: frame / framesPerSecond,
      width_pixels: picture.widthPixels,
      height_pixels: picture.heightPixels,
    });
  });
  return {
    content: [
      {
        type: "text",
        text: `Scenes ${sceneIds.join(", ")} alone in "${outputId}" at scale ${String(scale)}, each as a clip of ${String(durationFrames)} frames, at frames ${frames.join(", ")} of each scene, in this order.`,
      },
      ...images,
    ],
    structuredContent: { output_id: outputId, scale, pictures },
  };
}

export function registerScenePreviewTool(context: HarnessContext): void {
  context.tools.add({
    name: "preview_scenes",
    description:
      "Draw 1 to 8 scenes alone at the size of an output and return PNG images, in the order given. A scene needs no clip. With no time, each scene is drawn as a clip of 3 seconds, at the frame 75% into it, where the motion has settled, and frame picks another frame of those 3 seconds. Give at_seconds or range to see any time of a scene, for example its last seconds: the clip is then as long as the longest clip of the scene on this output, and at least long enough for the latest time. Up to 16 pictures in one call: scenes times times. Default scale 0.25.",
    inputSchema: {
      output_id: idInput("The id of the output that gives the size."),
      scene_ids: z
        .array(idInput("The id of a scene."))
        .min(1)
        .max(8)
        .describe("1 to 8 scene ids (see get_project)."),
      scale: scaleInput,
      frame: z
        .number()
        .int()
        .min(0)
        .optional()
        .describe(
          "A frame of the clip of 3 seconds, for example 10 for the entry. Default: the frame 75% into it. A frame past the end gives the last frame.",
        ),
      at_seconds: atSecondsInput.describe(
        "1 to 16 times of each scene in seconds, from the start of the scene.",
      ),
      range: rangeInput.describe(
        "A part of each scene: from_seconds, to_seconds, and count.",
      ),
    },
    annotations: { readOnlyHint: true },
    run: ({
      input: { output_id, scene_ids, scale, frame, at_seconds, range },
    }) =>
      sceneStillsResult({
        context,
        outputId: output_id,
        sceneIds: scene_ids,
        scale: scale ?? defaultPreviewScale,
        frame,
        atSeconds: at_seconds,
        range,
      }),
  });
}
