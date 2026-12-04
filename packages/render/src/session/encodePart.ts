import type { StagePage } from "../browser/openStagePage.js";
import type { FrameRange } from "../project/frameRange.js";
import type { RenderFailure } from "../renderFailure.js";
import { startEncoder } from "../video/encodeFrames.js";
import { drawFrame } from "./drawFrame.js";

export interface VideoPart {
  stagePage: StagePage;
  range: FrameRange;
}

export function videoPartsOf(options: {
  stagePages: StagePage[];
  range: FrameRange;
}): VideoPart[] {
  const { range } = options;
  const partCount = Math.max(
    1,
    Math.min(options.stagePages.length, range.frameCount),
  );
  const shortSize = Math.floor(range.frameCount / partCount);
  const longCount = range.frameCount % partCount;
  return options.stagePages
    .slice(0, partCount)
    .map((...[stagePage, index]) => ({
      stagePage,
      range: {
        firstFrame:
          range.firstFrame + index * shortSize + Math.min(index, longCount),
        frameCount: shortSize + (index < longCount ? 1 : 0),
      },
    }));
}

export async function encodePart(options: {
  part: VideoPart;
  encoderArguments: string[];
  onFrameDone: () => void;
  isStopped: () => boolean;
}): Promise<RenderFailure | undefined> {
  const { stagePage, range } = options.part;
  const encoder = startEncoder(options.encoderArguments);
  try {
    for (let index = 0; index < range.frameCount; index += 1) {
      if (options.isStopped()) {
        encoder.stop();
        return undefined;
      }
      const drawn = await drawFrame({
        stagePage,
        frame: range.firstFrame + index,
        use: "video",
      });
      if (!drawn.ok) {
        encoder.stop();
        return drawn.failure;
      }
      await encoder.write(drawn.value);
      options.onFrameDone();
    }
  } catch (error) {
    encoder.stop();
    throw error;
  }
  const finished = await encoder.finish();
  return finished.ok ? undefined : finished.failure;
}
