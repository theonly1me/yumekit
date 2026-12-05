import type { Asset } from "../format/asset.js";

export function spokenTextOf(asset: Asset): string | undefined {
  const { source } = asset;
  if (source.kind === "import") return source.spokenText;
  if (source.tool !== "generate_speech") return undefined;
  const { text } = source.input;
  return typeof text === "string" ? text : undefined;
}
