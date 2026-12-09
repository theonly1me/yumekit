import type { WordTimings } from "@yumekit/project";
import { framesOfSeconds } from "../assetFiles.js";
import type { FileWord } from "../wordsFile/index.js";

export interface SplicedWords {
  words: WordTimings;
  removedCount: number;
}

export function splicedWordsOf(options: {
  words: WordTimings | undefined;
  startSeconds: number;
  endSeconds: number;
  patchSeconds: number;
  newWords: FileWord[];
  framesPerSecond: number;
}): SplicedWords {
  const { framesPerSecond, startSeconds, endSeconds } = options;
  const inFrames = (seconds: number) =>
    framesOfSeconds({ seconds, framesPerSecond });
  const startFrame = inFrames(startSeconds);
  const endFrame = inFrames(endSeconds);
  const shiftFrames = inFrames(
    startSeconds + options.patchSeconds - endSeconds,
  );
  const earlier = options.words?.words ?? [];
  const before = earlier.filter((word) => word.endFrame <= startFrame);
  const after = earlier
    .filter((word) => word.startFrame >= endFrame)
    .map((word) => ({
      text: word.text,
      startFrame: word.startFrame + shiftFrames,
      endFrame: word.endFrame + shiftFrames,
    }));
  const added = options.newWords.map((word) => {
    const wordStart = inFrames(startSeconds + word.start_seconds);
    return {
      text: word.text,
      startFrame: wordStart,
      endFrame: Math.max(wordStart, inFrames(startSeconds + word.end_seconds)),
    };
  });
  return {
    words: { words: [...before, ...added, ...after] },
    removedCount: earlier.length - before.length - after.length,
  };
}
