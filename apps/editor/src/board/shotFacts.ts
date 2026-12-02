import type { Asset, Snapshot } from "../engine/snapshot.js";
import type { PlanShot } from "../parts/story/storyPlanSchema.js";
import type { ShownItem } from "../project/takes/shownItems.js";
import type { Chapter } from "../project/takes/takeTypes.js";

export function shotIdOfAsset(asset: Asset | undefined): string | undefined {
  if (asset?.source.kind !== "tool") return undefined;
  const shotId = asset.source.input["shot_id"];
  return typeof shotId === "string" ? shotId : undefined;
}

export interface NumberedShot {
  shot: PlanShot;
  number: number;
}

export function shotsOfChapter(options: {
  snapshot: Snapshot;
  chapter: Chapter | undefined;
}): NumberedShot[] {
  const shots = options.snapshot.bible.storyPlan?.shots ?? [];
  return shots.flatMap((...[shot, index]) =>
    options.chapter === undefined || options.chapter.shotIds.includes(shot.id)
      ? [{ shot, number: index + 1 }]
      : [],
  );
}

export function shotNameOf(shot: PlanShot): string {
  return shot.name ?? shot.action;
}

export function newestPictureOf(options: {
  snapshot: Snapshot;
  shotId: string;
}): Asset | undefined {
  return options.snapshot.assets
    .filter(
      (asset) =>
        asset.kind === "image" && shotIdOfAsset(asset) === options.shotId,
    )
    .at(-1);
}

export interface ShotGroup {
  shot: NumberedShot;
  items: ShownItem[];
}

export function groupedByShot(options: {
  shots: readonly NumberedShot[];
  items: readonly ShownItem[];
}): { groups: ShotGroup[]; rest: ShownItem[] } {
  const shotIds = new Set(options.shots.map((each) => each.shot.id));
  const groups = options.shots
    .map((shot) => ({
      shot,
      items: options.items.filter(
        (shown) => shotIdOfAsset(shown.asset) === shot.shot.id,
      ),
    }))
    .filter((group) => group.items.length > 0);
  const rest = options.items.filter((shown) => {
    const shotId = shotIdOfAsset(shown.asset);
    return shotId === undefined || !shotIds.has(shotId);
  });
  return { groups, rest };
}
