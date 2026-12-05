import { useMemo } from "react";
import { useFrame, useSceneContext } from "../react/hooks.js";
import { wordCues, type WordCues } from "./wordCues.js";

export function useSeconds(): number {
  const frame = useFrame();
  const { framesPerSecond } = useSceneContext();
  return frame / framesPerSecond;
}

export function useWordCues(options: {
  assetId: string;
  offsetSeconds?: number;
}): WordCues {
  const { findAsset, framesPerSecond } = useSceneContext();
  const { assetId, offsetSeconds } = options;
  return useMemo(() => {
    const words = findAsset(assetId)?.words;
    if (words === undefined) {
      throw new Error(
        `The asset "${assetId}" has no word timings. Give the id of a speech asset with words`,
      );
    }
    return wordCues({
      words,
      framesPerSecond,
      ...(offsetSeconds === undefined ? {} : { offsetSeconds }),
    });
  }, [findAsset, framesPerSecond, assetId, offsetSeconds]);
}
