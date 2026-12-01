import { onClick } from "../actions.js";
import { applyChangeState, isApplied } from "../changes/review.js";
import { recordVersion } from "../edits.js";
import { notify, studio } from "../store.js";
import {
  changesShot,
  kindOf,
  planChange,
  priceOfNote,
  shotOfNote,
} from "./notePlans.js";
import { askToSpend, leadSays, runLead } from "./run.js";

function lockedShotOf(note) {
  const kind = kindOf(note);
  if (!changesShot(kind)) return undefined;
  const shot = shotOfNote({ note, timeline: studio.timeline });
  return shot?.locked ? shot : undefined;
}

function askAboutLocked(options) {
  const { note, shot } = options;
  studio.chat.push({
    from: "lead",
    kind: "question",
    noteId: note.id,
    text: `Note ${note.number} asks me to change shot ${shot.number}, but you approved and locked it. Change it anyway?`,
    options: [
      { choice: "change", text: "Change it" },
      { choice: "leave", text: "Leave it as approved" },
    ],
  });
}

function startReview(changes) {
  if (changes.length === 0) return;
  [...changes]
    .reverse()
    .forEach((each) => applyChangeState({ change: each, applied: false }));
  const before = structuredClone(studio.timeline);
  changes.forEach((each) =>
    applyChangeState({ change: each, applied: isApplied(each) }),
  );
  studio.review = {
    changes: [...(studio.review?.changes ?? []), ...changes],
    before,
    index: 0,
  };
  studio.view = "cut";
  if (studio.changesVariant !== "suggestions") {
    recordVersion({
      by: "lead",
      summary: changes.map((each) => each.summary).join("; "),
    });
  }
}

function answer(notes) {
  const working = studio.timeline;
  const changes = notes
    .map((note) => {
      const made = planChange({ note, timeline: working, kind: kindOf(note) });
      note.state = "answered";
      note.answer =
        made?.summary ??
        "I found nothing to change at this spot. Can you say more?";
      return made;
    })
    .filter((made) => made !== undefined);
  startReview(changes);
  const count = changes.length;
  leadSays(
    count === 0
      ? "I could not place those notes on the cut."
      : `I made ${count === 1 ? "1 change" : `${count} changes, one for each note`}. Nothing else in the cut moved. Review ${count === 1 ? "it" : "them"} above the timeline.`,
  );
}

function work(notes) {
  if (notes.length === 0) return;
  const price = notes.reduce(
    (...[sum, note]) => sum + priceOfNote(kindOf(note)),
    0,
  );
  const run = () =>
    runLead({
      label: `Working on ${notes.length === 1 ? "1 note" : `${notes.length} notes`}`,
      steps: notes.map(
        (note) => `Note ${note.number}: ${note.text.slice(0, 48)}`,
      ),
      price,
      onDone: () => answer(notes),
    });
  if (price === 0) {
    run();
    return;
  }
  askToSpend({
    text: `Your notes need ${price === 0.4 ? "1 new final" : "new finals"}. Make them?`,
    price,
    onYes: run,
  });
}

export function sendNotes() {
  const drafts = studio.notes.filter((note) => note.state === "draft");
  drafts.forEach((note) => {
    note.state = "sent";
  });
  const free = drafts.filter((note) => {
    const shot = lockedShotOf(note);
    if (shot !== undefined) askAboutLocked({ note, shot });
    return shot === undefined;
  });
  studio.sideTab = "chat";
  notify();
  work(free);
}

onClick({
  "answer-locked": ({ data }) => {
    const entry = studio.chat.find(
      (each) =>
        each.kind === "question" &&
        each.noteId === data.note &&
        each.answered === undefined,
    );
    const note = studio.notes.find((each) => each.id === data.note);
    if (entry === undefined || note === undefined) return;
    entry.answered =
      data.choice === "change" ? "Change it" : "Leave it as approved";
    if (data.choice === "change") {
      work([note]);
      return;
    }
    note.state = "answered";
    note.answer = "Left as you approved it.";
    notify();
  },
});
