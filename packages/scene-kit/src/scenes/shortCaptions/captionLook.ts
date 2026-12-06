import type { CaptionStyle } from "../../schemas/captionStyle.js";
import { fontFamilyOf, type StylePack } from "../../stylePacks/stylePack.js";

export interface CaptionLook {
  wordsPerCaption: number;
  maxCharacters: number;
  fontFamily: string;
  weight: number;
  sizePixels: number;
  textColor: string;
  highlightColor: string;
  backing: string | undefined;
  shadow: string;
  uppercase: boolean;
  y: number;
  safeTop: number;
  safeBottom: number;
  sideMargin: string;
}

const lineCharactersByLayout = { tall: 20, square: 20, wide: 36 } as const;

const defaultSafeShares = {
  tall: { top: 0.08, bottom: 0.15 },
  square: { top: 0.05, bottom: 0.06 },
  wide: { top: 0.05, bottom: 0.06 },
} as const;

const defaultSizeUnits = 7;

function fontFamilyFor(options: {
  font: string | undefined;
  stylePack: StylePack;
}): string {
  const { font, stylePack } = options;
  if (font === undefined || font === "display") {
    return fontFamilyOf(stylePack.fonts.display);
  }
  if (font === "body") return fontFamilyOf(stylePack.fonts.body);
  return `"${font}", ${fontFamilyOf(stylePack.fonts.display)}`;
}

export function captionLookOf(options: {
  style: CaptionStyle;
  layout: "wide" | "tall" | "square";
  stylePack: StylePack;
  unit: number;
}): CaptionLook {
  const { style, layout } = options;
  const sizeUnits = style.sizeUnits ?? defaultSizeUnits;
  const sizePixels = sizeUnits * options.unit;
  const outline = Math.max(1, sizePixels * 0.06);
  return {
    wordsPerCaption: style.wordsPerCaption ?? 3,
    maxCharacters: Math.max(
      8,
      Math.round(
        (lineCharactersByLayout[layout] * defaultSizeUnits) / sizeUnits,
      ),
    ),
    fontFamily: fontFamilyFor({
      font: style.font,
      stylePack: options.stylePack,
    }),
    weight: style.weight ?? 800,
    sizePixels,
    textColor: style.textColor ?? "#ffffff",
    highlightColor: style.highlightColor ?? "#ffd400",
    backing: style.backing,
    shadow:
      style.backing === undefined
        ? `0 0 ${String(outline)}px #000000, 0 ${String(outline)}px ${String(outline * 2)}px #000000cc`
        : "none",
    uppercase: style.uppercase ?? false,
    y: style.y ?? 0.75,
    safeTop: style.safeTop ?? defaultSafeShares[layout].top,
    safeBottom: style.safeBottom ?? defaultSafeShares[layout].bottom,
    sideMargin: `${String(sizePixels * 0.6)}px`,
  };
}
