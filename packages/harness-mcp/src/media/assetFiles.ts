import {
  generatedClipShapeFailure,
  type Asset,
  type JsonObject,
} from "@yumekit/project";
import { join, relative, sep } from "node:path";

type JsonValue = JsonObject[string];

export function assetFilesFolder(projectFolder: string): string {
  return join(projectFolder, "assets", "files");
}

export function projectFileOf(options: {
  projectFolder: string;
  path: string;
}): string {
  return relative(options.projectFolder, options.path).split(sep).join("/");
}

export function framesOfSeconds(options: {
  seconds: number;
  framesPerSecond: number;
}): number {
  return Math.round(options.seconds * options.framesPerSecond);
}

export function wordsInFrames(options: {
  words: { text: string; start_seconds: number; end_seconds: number }[];
  framesPerSecond: number;
}) {
  const { framesPerSecond } = options;
  return {
    words: options.words.map((word) => {
      const startFrame = framesOfSeconds({
        seconds: word.start_seconds,
        framesPerSecond,
      });
      const endFrame = framesOfSeconds({
        seconds: word.end_seconds,
        framesPerSecond,
      });
      return {
        text: word.text,
        startFrame,
        endFrame: Math.max(startFrame, endFrame),
      };
    }),
  };
}

function stableJson(value: JsonValue | undefined): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
}

export function findReusableAsset(options: {
  assets: Asset[];
  server: string | undefined;
  model: string | undefined;
  tool: string;
  input: JsonObject;
}): Asset | undefined {
  const inputKey = stableJson(options.input);
  const { width_pixels: width, height_pixels: height } = options.input;
  return options.assets.find(
    (asset) =>
      asset.source.kind === "tool" &&
      (options.server === undefined ||
        asset.source.server === options.server) &&
      (options.model === undefined || asset.source.model === options.model) &&
      asset.source.tool === options.tool &&
      stableJson(asset.source.input) === inputKey &&
      ((options.tool !== "generate_video" &&
        options.tool !== "generate_talking_clip") ||
        typeof width !== "number" ||
        typeof height !== "number" ||
        generatedClipShapeFailure({
          asset,
          target: { widthPixels: width, heightPixels: height },
        }) === undefined),
  );
}
