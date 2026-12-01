import { recordVersion } from "../edits.js";
import { priceOf, shotAsset } from "../seed/shots.js";
import { remadeName } from "../seed/versionNames.js";
import { nextId, studio } from "../store.js";
import { countText } from "../text.js";
import { canSpend, leadSays, runLead } from "./run.js";
import { placeInCut } from "./shotWork.js";

const priceOfVersion = (asset) =>
  priceOf(asset.kind === "picture" ? "picture" : asset.stage);

function remakeOne(old) {
  const shot = studio.shots.find((each) => each.id === old.shotId);
  if (shot === undefined) return;
  const sameKind = studio.assets.filter(
    (asset) =>
      asset.shotId === shot.id &&
      asset.kind === old.kind &&
      asset.stage === old.stage,
  );
  const made = shotAsset({
    id: nextId("a"),
    shot,
    kind: old.kind,
    stage: old.stage,
    number: sameKind.length + 1,
    round: old.round + 1,
  });
  made.name = remadeName(old);
  made.replaces = old.id;
  old.replacedBy = made.id;
  studio.assets.push(made);
  studio.newIds.push(made.id);
  shot.making = undefined;
  if (shot.usedPictureId === old.id) shot.usedPictureId = made.id;
  if (shot.usedClipId === old.id) shot.usedClipId = made.id;
  if (shownInCut({ shot, made })) placeInCut(shot);
}

function shownInCut(options) {
  const { shot, made } = options;
  return shot.usedClipId === made.id || shot.usedPictureId === made.id;
}

export function remakeVersions(versions) {
  const price = versions.reduce(
    (...[sum, asset]) => sum + priceOfVersion(asset),
    0,
  );
  if (!canSpend(price)) return;
  studio.newIds = [];
  versions.forEach((asset) => {
    const shot = studio.shots.find((each) => each.id === asset.shotId);
    if (shot !== undefined) shot.making = "remake";
  });
  const count = countText({
    count: versions.length,
    one: "version",
    many: "versions",
  });
  runLead({
    label: `Remaking ${count} from your marks`,
    steps: versions.map((asset) => `Remaking ${asset.name}`),
    price,
    onStep: (index) => remakeOne(versions[index]),
    onDone: () => {
      recordVersion({ by: "lead", summary: `Remade ${count} from your marks` });
      leadSays(
        `I remade ${count} from your marks. Each new one sits under its shot, next to the one it replaces.`,
      );
    },
  });
}
