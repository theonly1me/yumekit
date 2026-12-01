import { onClick } from "../actions.js";
import { placeInCut, startShotWork } from "../lead/shotWork.js";
import { openComposer } from "../side/notes.js";
import { presetChoices } from "../seed/shots.js";
import { notify, showToast, studio } from "../store.js";

const shotOf = (shotId) => studio.shots.find((shot) => shot.id === shotId);

onClick({
  "make-shot-work": ({ data }) => {
    const shot = shotOf(data.shot);
    if (shot !== undefined) startShotWork({ kind: data.kind, shots: [shot] });
  },
  "select-shot": ({ data }) => {
    studio.selection = { clipIds: [], shotId: data.shot };
    notify();
  },
  "approve-picture": ({ data }) => {
    const shot = shotOf(data.shot);
    if (shot === undefined) return;
    shot.pictureApproved = true;
    showToast(`Shot ${shot.number}: draft clips start from this picture.`);
  },
  "lock-shot": ({ data }) => {
    const shot = shotOf(data.shot);
    if (shot === undefined) return;
    shot.locked = true;
    showToast(
      `Shot ${shot.number} is locked. The lead asks you before it changes it.`,
    );
  },
  "unlock-shot": ({ data }) => {
    const shot = shotOf(data.shot);
    if (shot === undefined) return;
    shot.locked = false;
    showToast(`Shot ${shot.number} is unlocked.`);
  },
  "use-version": ({ data }) => {
    const asset = studio.assets.find((each) => each.id === data.asset);
    const shot = shotOf(asset?.shotId);
    if (asset === undefined || shot === undefined) return;
    if (shot.locked) {
      showToast(
        `Shot ${shot.number} is locked. Unlock it to use another version.`,
      );
      return;
    }
    if (asset.kind === "picture") {
      const hadClip = shot.usedClipId !== undefined;
      shot.usedPictureId = asset.id;
      shot.pictureApproved = true;
      shot.usedClipId = undefined;
      placeInCut(shot);
      if (hadClip) {
        showToast(
          `Shot ${shot.number} now uses picture ${asset.number}. Its clips started from another picture, so make new drafts.`,
        );
        return;
      }
    } else {
      shot.usedClipId = asset.id;
      placeInCut(shot);
    }
    notify();
  },
  "cycle-preset": ({ data }) => {
    const shot = shotOf(data.shot);
    const choices = presetChoices[data.preset];
    if (shot === undefined || choices === undefined) return;
    const index = choices.indexOf(shot.presets[data.preset]);
    shot.presets[data.preset] = choices[(index + 1) % choices.length];
    shot.presetsChanged = true;
    notify();
  },
  "note-shot": ({ data }) => {
    const shot = shotOf(data.shot);
    if (shot === undefined) return;
    openComposer({
      target: { kind: "shot", shotId: shot.id },
      label: `Shot ${shot.number}, ${shot.title}`,
    });
  },
});
