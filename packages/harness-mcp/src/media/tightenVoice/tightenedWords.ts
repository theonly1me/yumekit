import type { AssetSource, WordTimings } from "@yumekit/project";
import { secondsAfterCuts, type TimeSpan } from "@yumekit/render";
import { framesOfSeconds } from "../assetFiles.js";

export function tightenedWordsOf(options: {
  words: WordTimings;
  cuts: TimeSpan[];
  speed: number;
  framesPerSecond: number;
}): WordTimings {
  const { cuts, speed, framesPerSecond } = options;
  const frameAfterCuts = (frame: number) =>
    framesOfSeconds({
      seconds:
        secondsAfterCuts({ seconds: frame / framesPerSecond, cuts }) / speed,
      framesPerSecond,
    });
  return {
    words: options.words.words.map((word) => {
      const startFrame = frameAfterCuts(word.startFrame);
      return {
        text: word.text,
        startFrame,
        endFrame: Math.max(startFrame, frameAfterCuts(word.endFrame)),
      };
    }),
  };
}

export function sourceWithoutCostOf(source: AssetSource): AssetSource {
  if (source.kind === "import") return source;
  return {
    kind: "tool",
    server: source.server,
    tool: source.tool,
    input: source.input,
    ...(source.model === undefined ? {} : { model: source.model }),
    ...(source.fit === undefined ? {} : { fit: source.fit }),
  };
}
