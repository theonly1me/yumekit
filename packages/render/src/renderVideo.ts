import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fail, succeed, type Outcome } from "./outcome.js";
import { evenSizeOf } from "./png.js";
import { frameRangeOf } from "./project/frameRange.js";
import { checkGeneratedClipShapes } from "./project/generatedClipShape.js";
import { loadOutput, type LoadedOutput } from "./project/loadOutput.js";
import type { RenderFailure, RenderScale } from "./renderFailure.js";
import { checkRepeatable } from "./session/checkRepeatable.js";
import { encodeRange } from "./session/encodeRange.js";
import { withStagePages } from "./session/withStagePage.js";
import { videoPageCountOf } from "./session/videoPageCount.js";
import { findFfmpeg } from "./video/findFfmpeg.js";
import {
  renderSmallerVideo,
  type SmallerFileChoice,
} from "./video/smallerVideo.js";

export interface RenderedVideo {
  file: string;
  frameCount: number;
  durationSeconds: number;
  widthPixels: number;
  heightPixels: number;
}

export interface RenderVideoOptions {
  folder: string;
  outputId: string;
  destination: string;
  firstFrame?: number;
  frameCount?: number;
  scale?: RenderScale;
  smallerFile?: SmallerFileChoice;
  onProgress?: (progress: { framesDone: number; frameCount: number }) => void;
}

async function renderLoadedVideo(options: {
  loaded: LoadedOutput;
  request: RenderVideoOptions;
}): Promise<Outcome<RenderedVideo, RenderFailure>> {
  const { loaded, request } = options;
  const range = frameRangeOf({
    firstFrame: request.firstFrame,
    frameCount: request.frameCount,
    outputFrameCount: loaded.frameCount,
  });
  if ("kind" in range) {
    return fail(range);
  }
  const shapeFailure = await checkGeneratedClipShapes({ loaded, range });
  if (shapeFailure !== undefined) return fail(shapeFailure);
  const ffmpegFailure = await findFfmpeg();
  if (ffmpegFailure !== undefined) {
    return fail(ffmpegFailure);
  }
  const destination = resolve(request.destination);
  await mkdir(dirname(destination), { recursive: true });
  return withStagePages({
    loaded,
    scale: request.scale ?? 1,
    pageCount: videoPageCountOf(range.frameCount),
    use: async (stagePages) => {
      const pictureSize = await checkRepeatable({
        stagePage: stagePages.first,
        range,
        timeline: loaded.timeline,
      });
      if (!pictureSize.ok) {
        return pictureSize;
      }
      const videoSize = evenSizeOf(pictureSize.value);
      const encoded = await encodeRange({
        stagePages: stagePages.all,
        loaded,
        range,
        destination,
        videoSize,
        onProgress: request.onProgress,
      });
      return encoded.ok
        ? succeed({
            file: destination,
            frameCount: range.frameCount,
            durationSeconds:
              range.frameCount / loaded.snapshot.project.framesPerSecond,
            ...videoSize,
          })
        : encoded;
    },
  });
}

export async function renderVideo(
  options: RenderVideoOptions,
): Promise<Outcome<RenderedVideo, RenderFailure>> {
  const loaded = await loadOutput(options);
  if (!loaded.ok) return loaded;
  const { smallerFile } = options;
  const destination = resolve(options.destination);
  await mkdir(dirname(destination), { recursive: true });
  const folder = await mkdtemp(join(dirname(destination), ".render-"));
  const temporary = join(folder, basename(destination));
  const renderBest = (bestFile: string) =>
    renderLoadedVideo({
      loaded: loaded.value,
      request: { ...options, destination: bestFile },
    });
  try {
    const rendered =
      smallerFile === undefined
        ? await renderBest(temporary)
        : await renderSmallerVideo({
            destination: temporary,
            choice: smallerFile,
            renderBest,
          });
    if (!rendered.ok) return rendered;
    await rename(temporary, destination);
    return succeed({ ...rendered.value, file: destination });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
