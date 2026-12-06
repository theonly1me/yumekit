import { useFrame, useSceneContext } from "@yumekit/scene";
import type { ReactNode } from "react";
import type { CaptionStyle } from "../../schemas/captionStyle.js";
import { useStylePack } from "../../stylePacks/StylePackContext.js";
import type { TimedWord } from "../captionPages.js";
import { captionPiecesOf, keyOf, shownTextOf } from "./captionPieces.js";
import { captionLookOf } from "./captionLook.js";

export function ShortCaptions(props: {
  words: TimedWord[];
  style: CaptionStyle;
}): ReactNode {
  const frame = useFrame();
  const { unit, layout, framesPerSecond } = useSceneContext();
  const stylePack = useStylePack();
  const look = captionLookOf({ style: props.style, layout, stylePack, unit });
  const piece = captionPiecesOf({
    words: props.words,
    wordsPerCaption: look.wordsPerCaption,
    maxCharacters: look.maxCharacters,
    pauseFrames: Math.round(0.45 * framesPerSecond),
    holdFrames: Math.round(0.35 * framesPerSecond),
  }).find((each) => frame >= each.startFrame && frame < each.endFrame);
  if (piece === undefined) return null;
  const keyWords = new Set(
    (props.style.keyWords ?? []).flatMap((entry) =>
      entry.split(/\s+/).map(keyOf),
    ),
  );
  const highlight =
    props.style.highlight ?? (keyWords.size > 0 ? "key-words" : "spoken");
  const isHighlighted = (...[word, index]: [TimedWord, number]): boolean => {
    if (highlight === "key-words") return keyWords.has(keyOf(word.text));
    if (highlight === "none") return false;
    const next = piece.words[index + 1];
    return (
      frame >= word.startFrame &&
      (next === undefined || frame < next.startFrame)
    );
  };
  return (
    <div
      data-caption-band=""
      style={{
        position: "absolute",
        left: look.sideMargin,
        right: look.sideMargin,
        top: `${String(look.safeTop * 100)}%`,
        bottom: `${String(look.safeBottom * 100)}%`,
        pointerEvents: "none",
      }}
    >
      <p
        data-short-caption=""
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${String(look.y * 100)}%`,
          transform: `translateY(-${String(look.y * 100)}%)`,
          margin: 0,
          textAlign: "center",
          font: `${String(look.weight)} ${String(look.sizePixels)}px/1.15 ${look.fontFamily}`,
          letterSpacing: `${String(-look.sizePixels * 0.01)}px`,
          textTransform: look.uppercase ? "uppercase" : "none",
          color: look.textColor,
          textShadow: look.shadow,
          overflowWrap: "anywhere",
        }}
      >
        <span
          style={{
            boxDecorationBreak: "clone",
            WebkitBoxDecorationBreak: "clone",
            background: look.backing ?? "transparent",
            borderRadius: look.sizePixels * 0.2,
            padding: `${String(look.sizePixels * 0.08)}px ${String(look.sizePixels * 0.28)}px`,
          }}
        >
          {piece.words.map((...[word, index]) => (
            <span
              key={`${String(index)}-${word.text}`}
              data-caption-word={isHighlighted(word, index) ? "highlight" : ""}
              style={{
                color: isHighlighted(word, index)
                  ? look.highlightColor
                  : undefined,
              }}
            >
              {index === 0 ? "" : " "}
              {shownTextOf(word.text)}
            </span>
          ))}
        </span>
      </p>
    </div>
  );
}
