import { stableJson } from "../folder/stableJson.js";
import type { Asset } from "../format/asset.js";
import type { ProjectState } from "../format/state.js";
import type { Timeline } from "../format/timeline.js";
import { shotIdOfScene } from "../takes/chapterTimes.js";

function shotIdOfAsset(asset: Asset): string | undefined {
  if (asset.source.kind !== "tool") return undefined;
  const shotId = asset.source.input["shot_id"];
  return typeof shotId === "string" ? shotId : undefined;
}

function recordsOfShots<Value>(options: {
  values: readonly Value[];
  shotOf: (value: Value) => string | undefined;
  lockedIds: ReadonlySet<string>;
}): Map<string, string[]> {
  const records = new Map<string, string[]>();
  for (const value of options.values) {
    const shotId = options.shotOf(value);
    if (shotId === undefined || !options.lockedIds.has(shotId)) continue;
    records.set(shotId, [...(records.get(shotId) ?? []), stableJson(value)]);
  }
  return records;
}

function sceneShotFinder(
  state: ProjectState,
): (sceneId: string) => string | undefined {
  return (sceneId) =>
    shotIdOfScene({
      scene: state.scenes.find((scene) => scene.id === sceneId),
      assets: state.assets,
    });
}

function clipContents(options: {
  timelines: readonly Timeline[];
  shotOfScene: (sceneId: string) => string | undefined;
}): { sceneId: string; content: unknown }[] {
  return options.timelines.flatMap((timeline) =>
    timeline.tracks.flatMap((track) =>
      track.kind === "scene"
        ? track.clips.map((clip) => ({
            sceneId: clip.sceneId,
            content: {
              outputId: timeline.outputId,
              sceneId: clip.sceneId,
              durationFrames: clip.durationFrames,
              sceneStartFrame: clip.sceneStartFrame,
            },
          }))
        : [],
    ),
  );
}

function clipRecords(options: {
  state: ProjectState;
  lockedIds: ReadonlySet<string>;
}): Map<string, string[]> {
  const shotOfScene = sceneShotFinder(options.state);
  return recordsOfShots({
    values: clipContents({ timelines: options.state.timelines, shotOfScene }),
    shotOf: (clip) => shotOfScene(clip.sceneId),
    lockedIds: options.lockedIds,
  });
}

function sortedRecords(options: {
  records: Map<string, string[]>;
  shotId: string;
}): string {
  return (options.records.get(options.shotId) ?? []).toSorted().join("");
}

function changedOf(options: {
  before: Map<string, string[]>;
  after: Map<string, string[]>;
  lockedIds: ReadonlySet<string>;
}): string[] {
  return [...options.lockedIds].filter(
    (shotId) =>
      sortedRecords({ records: options.before, shotId }) !==
      sortedRecords({ records: options.after, shotId }),
  );
}

export function changedLockedShots(options: {
  before: ProjectState;
  after: ProjectState;
}): string[] {
  const { before, after } = options;
  const beforeShots = before.bible.storyPlan?.shots ?? [];
  const afterShots = after.bible.storyPlan?.shots ?? [];
  const lockedIds = new Set(
    beforeShots.filter((shot) => shot.locked === true).map((shot) => shot.id),
  );
  const newlyLocked = afterShots
    .filter((shot) => shot.locked === true && !lockedIds.has(shot.id))
    .map((shot) => shot.id);
  const shotRecords = (state: ProjectState) =>
    recordsOfShots({
      values: state.bible.storyPlan?.shots ?? [],
      shotOf: (shot) => shot.id,
      lockedIds,
    });
  const assetRecords = (state: ProjectState) =>
    recordsOfShots({ values: state.assets, shotOf: shotIdOfAsset, lockedIds });
  const sceneRecords = (state: ProjectState) =>
    recordsOfShots({
      values: state.scenes,
      shotOf: (scene) => sceneShotFinder(state)(scene.id),
      lockedIds,
    });
  const changed = [shotRecords, assetRecords, sceneRecords].flatMap(
    (recordsOf) =>
      changedOf({
        before: recordsOf(before),
        after: recordsOf(after),
        lockedIds,
      }),
  );
  const changedClips = changedOf({
    before: clipRecords({ state: before, lockedIds }),
    after: clipRecords({ state: after, lockedIds }),
    lockedIds,
  });
  return [...new Set([...newlyLocked, ...changed, ...changedClips])];
}
