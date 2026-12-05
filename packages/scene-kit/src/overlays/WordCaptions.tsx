import { useWordCues } from "@yumekit/scene";
import type { ReactNode } from "react";
import { captionPagesOf } from "./captionPagesOf.js";
import { percentOf, useOverlayTime } from "./overlayTime.js";

export function WordCaptions(props: {
  assetId: string;
  offsetSeconds?: number;
  wordsPerPage?: number;
  y?: number;
  size?: number;
  color?: string;
  accent?: string;
  uppercase?: boolean;
  backing?: string;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  const cues = useWordCues({
    assetId: props.assetId,
    ...(props.offsetSeconds === undefined
      ? {}
      : { offsetSeconds: props.offsetSeconds }),
  });
  const page = captionPagesOf({
    words: cues.words,
    wordsPerPage: props.wordsPerPage ?? 3,
    holdSeconds: 0.5,
  }).find((each) => seconds >= each.startSeconds && seconds < each.endSeconds);
  if (page === undefined) return null;
  const size = (props.size ?? 8) * unit;
  return (
    <div
      data-overlay="word-captions"
      style={{
        position: "absolute",
        left: percentOf(0.06),
        right: percentOf(0.06),
        top: percentOf(props.y ?? 0.72),
        transform: "translateY(-50%)",
        textAlign: "center",
        font: `900 ${String(size)}px/1.08 "Helvetica Neue", Arial, sans-serif`,
        letterSpacing: `${String(-size * 0.02)}px`,
        textTransform: props.uppercase === false ? "none" : "uppercase",
        color: props.color ?? "#ffffff",
        textShadow: `0 ${String(size * 0.08)}px 0 #000000, 0 0 ${String(size * 0.3)}px #000000`,
      }}
    >
      <span
        style={{
          display: "inline",
          boxDecorationBreak: "clone",
          WebkitBoxDecorationBreak: "clone",
          background: props.backing ?? "transparent",
          borderRadius: size * 0.18,
          padding: `${String(size * 0.06)}px ${String(size * 0.22)}px`,
          lineHeight: 1.3,
        }}
      >
        {page.words.map((...[word, index]) => {
          const spoken = seconds >= word.startSeconds;
          const current =
            spoken &&
            (page.words[index + 1]?.startSeconds ?? Infinity) > seconds;
          return (
            <span
              key={`${String(index)}-${word.text}`}
              style={{
                color: current ? (props.accent ?? "#ffd400") : undefined,
                opacity: spoken ? 1 : 0.35,
              }}
            >
              {index === 0 ? "" : " "}
              {word.text}
            </span>
          );
        })}
      </span>
    </div>
  );
}
