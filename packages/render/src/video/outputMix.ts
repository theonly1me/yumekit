import { join } from "node:path";
import type { Timeline } from "@yumekit/project";
import type { FrameRange } from "../project/frameRange.js";
import type { LoadedOutput } from "../project/loadOutput.js";
import { monoFilesOf } from "./audioChannels.js";
import { audioMixOf, type AudioMix } from "./audioMix.js";

export type OutputMixer = (options: {
  range: FrameRange;
  firstInputIndex: number;
  timeline?: Timeline;
  soloTrackId?: string;
}) => AudioMix | undefined;

export async function outputMixerOf(
  loaded: LoadedOutput,
): Promise<OutputMixer> {
  const audioAssetIds = new Set(
    loaded.timeline.tracks.flatMap((track) =>
      track.kind === "audio" ? track.clips.map((clip) => clip.assetId) : [],
    ),
  );
  const monoFiles = await monoFilesOf(
    loaded.snapshot.assets
      .filter((asset) => audioAssetIds.has(asset.id))
      .map((asset) => join(loaded.folder, asset.file)),
  );
  return ({ timeline, ...mixOptions }) =>
    audioMixOf({
      folder: loaded.folder,
      timeline: timeline ?? loaded.timeline,
      assets: loaded.snapshot.assets,
      framesPerSecond: loaded.snapshot.project.framesPerSecond,
      monoFiles,
      ...mixOptions,
    });
}
