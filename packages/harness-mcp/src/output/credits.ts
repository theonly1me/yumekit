import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Asset, ImportOrigin, ProjectSnapshot } from "@yumekit/project";

function usedText(snapshot: ProjectSnapshot): string {
  return [
    JSON.stringify(snapshot.scenes),
    ...Object.values(snapshot.sceneCode),
    ...Object.values(snapshot.sharedCode),
  ].join("\n");
}

function isUsed(options: {
  asset: Asset;
  snapshot: ProjectSnapshot;
  text: string;
}): boolean {
  const { asset, snapshot, text } = options;
  const onTimeline = snapshot.timelines.some((timeline) =>
    timeline.tracks.some(
      (track) =>
        track.kind === "audio" &&
        track.clips.some((clip) => clip.assetId === asset.id),
    ),
  );
  return (
    onTimeline ||
    text.includes(`"${asset.id}"`) ||
    text.includes(`'${asset.id}'`)
  );
}

function creditLine(origin: ImportOrigin): string {
  const title =
    origin.title === undefined ? origin.itemId : `"${origin.title}"`;
  const parts = [
    `- ${title}`,
    ...(origin.creators === undefined
      ? []
      : [`by ${origin.creators.join(", ")}`]),
    `from ${origin.service}`,
    ...(origin.part === undefined ? [] : [`(${origin.part})`]),
  ];
  return [
    `${parts.join(" ")}.`,
    origin.license === undefined
      ? " License: not known. Check the terms of the source before you publish."
      : ` License: ${origin.license}.`,
    ...(origin.sourceUrl === undefined ? [] : [` ${origin.sourceUrl}`]),
  ].join("");
}

export function uncreditedAssetIdsOf(snapshot: ProjectSnapshot): string[] {
  const text = usedText(snapshot);
  return snapshot.assets
    .filter(
      (asset) =>
        asset.source.kind === "import" &&
        asset.source.origin === undefined &&
        asset.discarded !== true &&
        asset.kind !== "font" &&
        isUsed({ asset, snapshot, text }),
    )
    .map((asset) => asset.id);
}

export function creditsOf(snapshot: ProjectSnapshot): string | undefined {
  const text = usedText(snapshot);
  const seen = new Set<string>();
  const lines = snapshot.assets.flatMap((asset) => {
    const origin =
      asset.source.kind === "import" ? asset.source.origin : undefined;
    if (origin === undefined || asset.discarded === true) return [];
    if (!isUsed({ asset, snapshot, text })) return [];
    const line = creditLine(origin);
    if (seen.has(line)) return [];
    seen.add(line);
    return [line];
  });
  if (lines.length === 0) return undefined;
  return [`# Credits of ${snapshot.project.name}`, "", ...lines, ""].join("\n");
}

export async function writeCredits(options: {
  snapshot: ProjectSnapshot;
  videoFile: string;
}): Promise<string | undefined> {
  const credits = creditsOf(options.snapshot);
  if (credits === undefined) return undefined;
  const file = join(dirname(options.videoFile), "credits.md");
  await writeFile(file, credits);
  return file;
}
