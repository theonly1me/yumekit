import { assembleCut } from "../model/assemble.js";
import { audioAssets, firstShots, shotAsset } from "./shots.js";

function makeIds() {
  const ids = { counter: 100 };
  ids.idOf = (prefix) => {
    ids.counter += 1;
    return `${prefix}${ids.counter}`;
  };
  return ids;
}

function versionsFor(options) {
  const { shot, ids, pictures, drafts, finals } = options;
  const made = [];
  const add = (fields) => {
    const asset = shotAsset({ id: ids.idOf("a"), shot, ...fields });
    made.push(asset);
    return asset;
  };
  const pictureList = [...Array(pictures).keys()].map((index) =>
    add({ kind: "picture", number: index + 1, round: 1 }),
  );
  const draftList = [...Array(drafts).keys()].map((index) =>
    add({ kind: "clip", stage: "draft", number: index + 1, round: 2 }),
  );
  const finalList = [...Array(finals).keys()].map((index) =>
    add({ kind: "clip", stage: "final", number: index + 1, round: 3 }),
  );
  return { made, pictureList, draftList, finalList };
}

const plan = [
  { pictures: 2, drafts: 2, finals: 1, picked: 1, locked: true },
  { pictures: 2, drafts: 2, finals: 1, picked: 0, locked: true },
  { pictures: 3, drafts: 2, finals: 1, picked: 2, locked: true },
  { pictures: 2, drafts: 2, finals: 1, picked: 0, locked: true },
  { pictures: 2, drafts: 2, finals: 1, picked: 1, locked: false },
  { pictures: 2, drafts: 2, finals: 0, picked: 0, locked: false },
  { pictures: 3, drafts: 0, finals: 0, picked: 0, locked: false },
  { pictures: 0, drafts: 0, finals: 0, picked: 0, locked: false },
];

export function progressProject() {
  const ids = makeIds();
  const shots = firstShots();
  const assets = [];
  shots.forEach((shot) => {
    const counts = plan[shot.number - 1];
    const versions = versionsFor({ shot, ids, ...counts });
    assets.push(...versions.made);
    shot.usedPictureId = versions.pictureList[counts.picked]?.id;
    shot.pictureApproved = counts.drafts > 0;
    shot.usedClipId = versions.finalList[0]?.id;
    shot.locked = counts.locked;
  });
  const firstPicture = assets.find(
    (asset) => asset.shotId === "s1" && asset.kind === "picture",
  );
  if (firstPicture !== undefined) firstPicture.discarded = true;
  assets.push(...audioAssets(shots));
  const timeline = assembleCut({ shots, idOf: ids.idOf, upToShot: 6 });
  return {
    phase: "progress",
    shots,
    assets,
    timeline,
    notes: [],
    history: [
      {
        id: "h1",
        number: 1,
        by: "lead",
        summary: "First cut of shots 1 to 6",
        at: "Today, 10:42",
        timeline: structuredClone(timeline),
      },
    ],
    chat: [
      { from: "you", text: "A 48 second trailer for The Ninth Bell." },
      {
        from: "lead",
        text: "The first cut of shots 1 to 6 is ready. Shot 6 still shows its picture, because you have not picked a draft. Shot 7 waits for you to pick a picture, and shot 8 has none yet.",
      },
      {
        from: "lead",
        text: "Mark anything in the cut, on a picture, or on a moment. I change this same cut and show you each change.",
      },
    ],
    spend: { used: 4.12, limit: 8 },
    counter: ids.counter,
  };
}
