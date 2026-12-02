import { priceOf } from "../seed/shots.js";
import { dollarsText } from "../text.js";
import { shotsText } from "../lead/run.js";

export function versionsOf(options) {
  const { shot, assets } = options;
  return assets.filter(
    (asset) =>
      asset.shotId === shot.id &&
      !asset.discarded &&
      (asset.kind === "picture" || asset.kind === "clip"),
  );
}

export function picturesOf(options) {
  return versionsOf(options).filter((asset) => asset.kind === "picture");
}

export function clipsOf(options) {
  return versionsOf(options).filter((asset) => asset.kind === "clip");
}

export function shownAssetId(shot) {
  return shot.usedClipId ?? shot.usedPictureId;
}

export function stageOf(options) {
  const { shot } = options;
  if (shot.making !== undefined) return "making";
  if (picturesOf(options).length === 0) return "empty";
  if (!shot.pictureApproved) return "pick-picture";
  const clips = clipsOf(options);
  if (clips.length === 0) return "needs-drafts";
  const used = clips.find((asset) => asset.id === shot.usedClipId);
  if (used === undefined) return "pick-draft";
  if (used.stage === "draft") return "needs-final";
  return shot.locked ? "locked" : "final";
}

export const stageTexts = {
  making: "The lead is making it",
  empty: "No pictures yet",
  "pick-picture": "Pictures ready. Mark what is wrong, or use one",
  "needs-drafts": "Picture approved. Ready for draft clips",
  "pick-draft": "Draft clips ready. Mark what is wrong, or use one",
  "needs-final": "Draft picked. Ready for the final",
  final: "Final in the cut. Approve it to lock it",
  locked: "Approved and locked",
};

export function isMarked(asset) {
  return asset.verdict === "mistakes" && asset.replacedBy === undefined;
}

export function markedVersions(options) {
  const { shots, assets } = options;
  return shots.flatMap((shot) => versionsOf({ shot, assets }).filter(isMarked));
}

export function previewAsset(options) {
  const { shot, assets } = options;
  const shown = assets.find((asset) => asset.id === shownAssetId(shot));
  return shown ?? picturesOf(options).at(-1);
}

const remakePrice = (asset) =>
  priceOf(asset.kind === "picture" ? "picture" : asset.stage);

function shotsAt(options) {
  const { shots, assets, stages } = options;
  return shots.filter((shot) => stages.includes(stageOf({ shot, assets })));
}

export function nextChapterAction(options) {
  const { shots, assets } = options;
  const at = (...stages) => shotsAt({ shots, assets, stages });
  const marked = markedVersions(options);
  if (marked.length > 0) {
    const price = marked.reduce(
      (...[sum, asset]) => sum + remakePrice(asset),
      0,
    );
    return {
      kind: "remake",
      shots: [],
      versions: marked,
      text: `Remake ${marked.length === 1 ? "1 version" : `${marked.length} versions`} from your marks, about ${dollarsText(price)}`,
    };
  }
  const empty = at("empty");
  if (empty.length > 0) {
    return {
      kind: "pictures",
      shots: empty,
      text: `Make pictures for ${shotsText(empty)}, about ${dollarsText(empty.length * 3 * priceOf("picture"))}`,
    };
  }
  const drafts = at("pick-picture", "needs-drafts");
  if (drafts.length > 0) {
    return {
      kind: "drafts",
      shots: drafts,
      text: `All good. Make draft clips for ${shotsText(drafts)}, about ${dollarsText(drafts.length * 2 * priceOf("draft"))}`,
    };
  }
  const finals = at("pick-draft", "needs-final");
  if (finals.length > 0) {
    return {
      kind: "finals",
      shots: finals,
      text: `All good. Make the final of ${shotsText(finals)}, about ${dollarsText(finals.length * priceOf("final"))}`,
    };
  }
  const unlocked = at("final");
  if (unlocked.length > 0) {
    return {
      kind: "lock",
      shots: unlocked,
      text: `All good. Approve ${shotsText(unlocked)}`,
    };
  }
  return { kind: "cut", shots: [], text: "Watch it in the cut" };
}
