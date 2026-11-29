import type { Asset, ProjectSnapshot, Shot, StoryPlan } from "@yumekit/project";

export function clipEndIdOf(shot: Shot): string | undefined {
  const checked = (shot.designChecks ?? []).findLast(
    (check) => check.endPictureAssetId !== undefined,
  )?.endPictureAssetId;
  if (checked !== undefined) return checked;
  return (shot.reviews ?? []).findLast(
    (review) =>
      review.by === "critic" && review.endPictureAssetId !== undefined,
  )?.endPictureAssetId;
}

export function continuedShotOf(options: {
  plan: StoryPlan;
  shot: Shot;
}): Shot | undefined {
  const { continuesShotId } = options.shot;
  if (continuesShotId === undefined) return undefined;
  return options.plan.shots.find((shot) => shot.id === continuesShotId);
}

export function previousEndOf(options: {
  snapshot: ProjectSnapshot;
  plan: StoryPlan;
  shotIndex: number;
}): Asset | undefined {
  const shot = options.plan.shots[options.shotIndex];
  const before =
    shot === undefined
      ? undefined
      : continuedShotOf({ plan: options.plan, shot });
  const pictureId = before === undefined ? undefined : clipEndIdOf(before);
  return options.snapshot.assets.find((asset) => asset.id === pictureId);
}
