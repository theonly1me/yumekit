import { join } from "node:path";
import { generatedClipShapeFailure } from "@yumekit/project";
import { probeMedia } from "../media/probeMedia.js";
import type { RenderFailure } from "../renderFailure.js";
import type { FrameRange } from "./frameRange.js";
import type { LoadedOutput } from "./loadOutput.js";

export async function checkGeneratedClipShapes(options: {
  loaded: LoadedOutput;
  range: FrameRange;
}): Promise<RenderFailure | undefined> {
  const { loaded, range } = options;
  const scenes = new Map(
    loaded.snapshot.scenes.map((scene) => [scene.id, scene]),
  );
  const assets = new Map(
    loaded.snapshot.assets.map((asset) => [asset.id, asset]),
  );
  const checked = new Set<string>();
  for (const track of loaded.timeline.tracks) {
    if (track.kind !== "scene") continue;
    for (const clip of track.clips) {
      if (
        clip.startFrame >= range.firstFrame + range.frameCount ||
        clip.startFrame + clip.durationFrames <= range.firstFrame
      )
        continue;
      const source = scenes.get(clip.sceneId)?.source;
      if (source?.kind !== "kit" || source.component !== "video-clip") continue;
      const id = source.props["assetId"];
      const asset = typeof id === "string" ? assets.get(id) : undefined;
      if (
        asset?.kind !== "video" ||
        asset.source.kind !== "tool" ||
        checked.has(asset.file)
      )
        continue;
      const actual = await probeMedia({
        file: join(loaded.folder, asset.file),
      });
      if (!actual.ok) return actual.failure;
      const failure = generatedClipShapeFailure({
        asset: {
          ...actual.value,
          id: asset.id,
          source: asset.source,
          kind: "video",
        },
        target: loaded.output,
      });
      if (failure !== undefined)
        return {
          ...failure,
          sceneId: clip.sceneId,
          frame: Math.max(clip.startFrame, range.firstFrame),
        };
      checked.add(asset.file);
    }
  }
  return undefined;
}
