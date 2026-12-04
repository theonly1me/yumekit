import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { StagePage } from "../browser/openStagePage.js";
import { fail, type Outcome } from "../outcome.js";
import type { PictureSize } from "../png.js";
import type { FrameRange } from "../project/frameRange.js";
import type { LoadedOutput } from "../project/loadOutput.js";
import type { RenderFailure } from "../renderFailure.js";
import { monoFilesOf } from "../video/audioChannels.js";
import { audioMixOf, type AudioMix } from "../video/audioMix.js";
import { startEncoder } from "../video/encodeFrames.js";
import { joinArgumentsOf, partArgumentsOf } from "../video/ffmpegArguments.js";
import { leveledMix, measureMix } from "../video/loudness.js";
import { encodePart, videoPartsOf, type VideoPart } from "./encodePart.js";

async function soundOf(options: {
  loaded: LoadedOutput;
  range: FrameRange;
}): Promise<AudioMix | undefined> {
  const { loaded } = options;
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
  const mixOf = (mixOptions: { range: FrameRange; firstInputIndex: number }) =>
    audioMixOf({
      folder: loaded.folder,
      timeline: loaded.timeline,
      assets: loaded.snapshot.assets,
      framesPerSecond: loaded.snapshot.project.framesPerSecond,
      monoFiles,
      ...mixOptions,
    });
  const mix = mixOf({ range: options.range, firstInputIndex: 1 });
  const wholeMix = mixOf({
    range: { firstFrame: 0, frameCount: loaded.frameCount },
    firstInputIndex: 0,
  });
  return mix === undefined
    ? undefined
    : leveledMix({
        mix,
        loudness:
          wholeMix === undefined ? undefined : await measureMix(wholeMix),
      });
}

function partListOf(partFiles: string[]): string {
  return partFiles
    .map((file) => `file '${file.replaceAll("'", "'\\''")}'\n`)
    .join("");
}

export async function encodeRange(options: {
  stagePages: StagePage[];
  loaded: LoadedOutput;
  range: FrameRange;
  destination: string;
  videoSize: PictureSize;
  onProgress:
    | ((progress: { framesDone: number; frameCount: number }) => void)
    | undefined;
}): Promise<Outcome<{ finished: true }, RenderFailure>> {
  const { loaded, range, destination } = options;
  const parts = videoPartsOf({ stagePages: options.stagePages, range }).map(
    (...[part, index]) => ({
      part,
      file: `${destination}.part-${String(index)}.ts`,
    }),
  );
  const partFiles = parts.map((part) => part.file);
  const partList = `${destination}.parts.txt`;
  let framesDone = 0;
  let isStopped = false;
  const runPart = async (part: { part: VideoPart; file: string }) => {
    try {
      const failure = await encodePart({
        part: part.part,
        encoderArguments: partArgumentsOf({
          framesPerSecond: loaded.snapshot.project.framesPerSecond,
          destination: part.file,
          videoSize: options.videoSize,
        }),
        onFrameDone: () => {
          framesDone += 1;
          options.onProgress?.({ framesDone, frameCount: range.frameCount });
        },
        isStopped: () => isStopped,
      });
      isStopped ||= failure !== undefined;
      return failure;
    } catch (error) {
      isStopped = true;
      throw error;
    }
  };
  try {
    const [sound, settledParts] = await Promise.all([
      soundOf({ loaded, range }),
      Promise.allSettled(parts.map(runPart)),
    ]);
    const [thrown] = settledParts.filter(
      (settled) => settled.status === "rejected",
    );
    if (thrown !== undefined) {
      const reason: unknown = thrown.reason;
      throw reason;
    }
    const [failure] = settledParts.flatMap((settled) =>
      settled.status === "fulfilled" && settled.value !== undefined
        ? [settled.value]
        : [],
    );
    if (failure !== undefined) return fail(failure);
    await writeFile(partList, partListOf(partFiles));
    return await startEncoder(
      joinArgumentsOf({ partList, audioMix: sound, destination }),
    ).finish();
  } finally {
    await Promise.all(
      [partList, ...partFiles].map((file) => rm(file, { force: true })),
    );
  }
}
