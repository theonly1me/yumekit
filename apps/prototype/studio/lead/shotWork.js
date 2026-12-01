import { picturesOf, clipsOf } from "../board/shotFacts.js";
import { recordVersion } from "../edits.js";
import { captionClip, framesOf, mediaClip } from "../model/clips.js";
import { endOf, shotOfClip, trackOf } from "../model/facts.js";
import { priceOf, shotAsset } from "../seed/shots.js";
import { nextId, studio } from "../store.js";
import { askToSpend, leadSays, runLead } from "./run.js";

const works = {
  pictures: {
    count: 3,
    kind: "picture",
    stage: undefined,
    noun: "pictures",
    price: priceOf("picture"),
  },
  drafts: {
    count: 2,
    kind: "clip",
    stage: "draft",
    noun: "draft clips",
    price: priceOf("draft"),
  },
  finals: {
    count: 1,
    kind: "clip",
    stage: "final",
    noun: "final",
    price: priceOf("final"),
  },
};

export function placeInCut(shot) {
  const { timeline, assets, shots } = studio;
  const video = trackOf({ timeline, trackId: "video" });
  const existing = video.clips.find(
    (clip) => shotOfClip({ clip, assets, shots })?.id === shot.id,
  );
  const assetId = shot.usedClipId ?? shot.usedPictureId;
  if (existing !== undefined) {
    existing.assetId = assetId;
    return;
  }
  const start = Math.max(0, ...video.clips.map(endOf));
  const duration = framesOf(shot.seconds);
  video.clips.push(mediaClip({ id: nextId("c"), assetId, start, duration }));
  const lineStart = start + framesOf(0.4);
  const lineLength = framesOf(Math.max(2.5, shot.seconds - 1.5));
  trackOf({ timeline, trackId: "voice" }).clips.push(
    mediaClip({
      id: nextId("c"),
      assetId: `voice-${shot.id}`,
      start: lineStart,
      duration: lineLength,
    }),
  );
  trackOf({ timeline, trackId: "captions" }).clips.push(
    captionClip({
      id: nextId("c"),
      text: shot.line,
      start: lineStart,
      duration: lineLength,
    }),
  );
}

function makeFor(options) {
  const { work, shot } = options;
  const earlier =
    work.kind === "picture"
      ? picturesOf({ shot, assets: studio.assets })
      : clipsOf({ shot, assets: studio.assets }).filter(
          (asset) => asset.stage === work.stage,
        );
  const round = Math.max(
    1,
    ...studio.assets
      .filter((asset) => asset.shotId === shot.id)
      .map((asset) => asset.round + 1),
  );
  const made = [...Array(work.count).keys()].map((index) =>
    shotAsset({
      id: nextId("a"),
      shot,
      kind: work.kind,
      stage: work.stage,
      number: earlier.length + index + 1,
      round,
    }),
  );
  studio.assets.push(...made);
  shot.making = undefined;
  const [first] = made;
  if (work.kind === "picture" && shot.usedPictureId === undefined)
    shot.usedPictureId = first.id;
  if (work.stage === "final") {
    shot.usedClipId = first.id;
    placeInCut(shot);
  }
}

export function startShotWork(options) {
  const { kind, shots } = options;
  const work = works[kind];
  const price = shots.length * work.count * work.price;
  const names = shots.map((shot) => shot.number).join(", ");
  askToSpend({
    text: `Make ${work.noun} for ${shots.length === 1 ? "shot" : "shots"} ${names}?`,
    price,
    onYes: () => {
      shots.forEach((shot) => {
        shot.making = kind;
      });
      runLead({
        label: `Making ${work.noun} for ${shots.length === 1 ? "shot" : "shots"} ${names}`,
        steps: shots.map(
          (shot) => `Shot ${shot.number}: ${work.count} ${work.noun}`,
        ),
        price,
        onStep: (index) => makeFor({ work, shot: shots[index] }),
        onDone: () => {
          if (kind === "finals")
            recordVersion({
              by: "lead",
              summary: `Finals of shots ${names} in the cut`,
            });
          leadSays(
            kind === "finals"
              ? `The finals of shots ${names} are in the cut. Open the cut to watch them.`
              : `The ${work.noun} for shots ${names} are on the board. Pick the one you like on each shot.`,
          );
        },
      });
    },
  });
}
