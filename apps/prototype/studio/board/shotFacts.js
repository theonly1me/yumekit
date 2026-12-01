import { priceOf } from "../seed/shots.js";
import { dollarsText } from "../text.js";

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
  "pick-picture": "Pick a picture, then approve it",
  "needs-drafts": "Picture approved. Ready for draft clips",
  "pick-draft": "Pick a draft clip",
  "needs-final": "Draft picked. Ready for the final",
  final: "Final in the cut. Approve it to lock it",
  locked: "Approved and locked",
};

function shotsAt(options) {
  const { shots, assets, stage } = options;
  return shots.filter((shot) => stageOf({ shot, assets }) === stage);
}

export function nextBoardAction(options) {
  const { shots, assets } = options;
  const at = (stage) => shotsAt({ shots, assets, stage });
  const empty = at("empty");
  if (empty.length > 0) {
    const price = empty.length * 3 * priceOf("picture");
    return {
      kind: "pictures",
      shots: empty,
      text: `Make pictures for ${empty.length === 1 ? "shot" : "shots"} ${empty.map((shot) => shot.number).join(", ")}, about ${dollarsText(price)}`,
    };
  }
  const picked = at("pick-picture");
  if (picked.length > 0) {
    return {
      kind: "approve",
      shots: picked,
      text: `Approve the ${picked.length === 1 ? "picked picture" : `${picked.length} picked pictures`}`,
    };
  }
  const drafts = at("needs-drafts");
  if (drafts.length > 0) {
    const price = drafts.length * 2 * priceOf("draft");
    return {
      kind: "drafts",
      shots: drafts,
      text: `Draft clips for ${drafts.length === 1 ? "1 shot" : `${drafts.length} shots`}, about ${dollarsText(price)}`,
    };
  }
  const finals = at("needs-final");
  if (finals.length > 0) {
    const price = finals.length * priceOf("final");
    return {
      kind: "finals",
      shots: finals,
      text: `Make ${finals.length === 1 ? "the final" : `${finals.length} finals`}, about ${dollarsText(price)}`,
    };
  }
  return { kind: "cut", shots: [], text: "Open the cut" };
}
