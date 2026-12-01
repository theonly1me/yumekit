import { onClick } from "../actions.js";
import { placeInCut, startShotWork } from "../lead/shotWork.js";
import { openComposer } from "../side/notes.js";
import { presetChoices } from "../seed/shots.js";
import { change, notify, showToast, studio } from "../store.js";
import { escapeText } from "../text.js";
import { shotCardMarkup } from "./shotCard.js";
import { nextBoardAction, stageOf } from "./shotFacts.js";

const shotOf = (shotId) => studio.shots.find((shot) => shot.id === shotId);

export function renderBoard(element) {
  const { shots, assets } = studio;
  const next = nextBoardAction({ shots, assets });
  const locked = shots.filter((shot) => shot.locked).length;
  const waiting = shots.filter((shot) =>
    ["pick-picture", "pick-draft"].includes(stageOf({ shot, assets })),
  ).length;
  element.innerHTML = `<div class="board-head">
      <div>
        <h2>Board</h2>
        <p class="fact">${shots.length} shots. ${locked} approved and locked. ${waiting} wait for your pick. Pictures come first, then cheap draft clips, then the final of the draft you pick.</p>
      </div>
      <button type="button" class="primary" data-action="board-next" data-kind="${next.kind}">${escapeText(next.text)}</button>
    </div>
    <div class="board-grid">${shots.map(shotCardMarkup).join("")}</div>`;
}

onClick({
  "board-next": () => {
    const next = nextBoardAction({
      shots: studio.shots,
      assets: studio.assets,
    });
    if (next.kind === "cut") {
      change({ view: "cut" });
      return;
    }
    if (next.kind === "approve") {
      next.shots.forEach((shot) => {
        shot.pictureApproved = true;
      });
      showToast(
        `Approved ${next.shots.length === 1 ? "1 picture" : `${next.shots.length} pictures`}. Draft clips start from them.`,
      );
      return;
    }
    startShotWork({ kind: next.kind, shots: next.shots });
  },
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
    showToast(
      `Shot ${shot.number}: picture approved. Its clips start from it.`,
    );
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
      shot.pictureApproved = false;
      shot.usedClipId = undefined;
      placeInCut(shot);
      if (hadClip) {
        showToast(
          `Shot ${shot.number} now shows picture ${asset.number} in the cut. Its clips started from another picture, so approve this one and make new drafts.`,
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
