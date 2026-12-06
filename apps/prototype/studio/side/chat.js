import { onClick } from "../actions.js";
import { sendNotes } from "../lead/answerNotes.js";
import { leadSays, stopLead } from "../lead/run.js";
import { change, notify, studio } from "../store.js";
import { escapeText } from "../text.js";
import { addNote } from "./notes.js";

function outsideMarkup(entry) {
  const steps = entry.steps
    .map((step) =>
      step.told !== undefined
        ? `<li class="step-told"><p>${escapeText(step.told)}</p></li>`
        : `<li><span class="step-what">${escapeText(step.text)} <code>${escapeText(step.tool)}</code></span><span>${escapeText(step.state)}</span>${step.result === "" ? "" : `<p class="step-summary">${escapeText(step.result)}</p>`}</li>`,
    )
    .join("");
  const running = entry.steps.findLast((step) => step.state === "Running");
  return `<li class="entry outside"><span class="who">Agent outside the editor</span><details class="outside-steps" open><summary>${escapeText(running?.text ?? "What the agent did")}</summary><ol aria-label="Tool calls">${steps}</ol></details></li>`;
}

function entryMarkup(entry) {
  if (entry.kind === "outside") return outsideMarkup(entry);
  if (entry.kind === "question") {
    const choices =
      entry.answered === undefined
        ? `<div class="row-end">${entry.options.map((option) => `<button type="button" class="${option.choice === "leave" ? "" : "primary"}" data-action="answer-locked" data-note="${entry.noteId}" data-choice="${option.choice}">${option.text}</button>`).join("")}</div>`
        : `<p class="fact">You chose: ${escapeText(entry.answered)}</p>`;
    return `<li class="entry question" data-open="${entry.answered === undefined}"><span class="who">Lead asks</span><p>${escapeText(entry.text)}</p>${choices}</li>`;
  }
  return `<li class="entry" data-from="${entry.from}"><span class="who">${entry.from === "you" ? "You" : "Lead"}</span><p>${escapeText(entry.text)}</p></li>`;
}

function outsideStatusMarkup() {
  const working = studio.chat.some(
    (entry) => entry.kind === "outside" && entry.working,
  );
  return working
    ? `<p class="turn-status" role="status">An agent outside the editor is working</p>`
    : "";
}

function activityMarkup() {
  const activity = studio.activity;
  if (activity === undefined) return outsideStatusMarkup();
  const done = activity.steps.filter((step) => step.done).length;
  const steps = activity.open
    ? `<ol class="activity-steps">${activity.steps.map((step) => `<li data-done="${step.done}">${escapeText(step.text)}</li>`).join("")}</ol>`
    : "";
  return `<div class="activity">
    <div class="activity-line">
      <span class="pulse" aria-hidden="true"></span>
      <button type="button" class="link" data-action="toggle-activity" aria-expanded="${activity.open}">${escapeText(activity.label)}, ${done} of ${activity.steps.length}</button>
      <button type="button" class="quiet" data-action="stop-lead">Stop</button>
    </div>
    <span class="progress" style="--done:${done / activity.steps.length}" aria-hidden="true"></span>
    ${steps}
  </div>`;
}

function scopeMarkup() {
  if (studio.scope === undefined) return "";
  return `<span class="scope-chip">About: ${escapeText(studio.scope.label)}<button type="button" class="quiet" data-action="clear-scope" aria-label="Remove">×</button></span>`;
}

export function renderChat(element) {
  element.innerHTML = `<ol class="entries">${studio.chat.map(entryMarkup).join("")}</ol>
    ${activityMarkup()}
    <form class="ask" data-form="ask">
      ${scopeMarkup()}
      <textarea id="ask-text" rows="1" aria-describedby="ask-hint" placeholder="${studio.scope === undefined ? "Ask the lead" : "What should change here?"}"></textarea>
      <div class="row-end"><span class="fact" id="ask-hint">Enter sends. Shift and Enter add a line.</span><button type="submit" class="primary">Send</button></div>
    </form>`;
  const entries = element.querySelector(".entries");
  if (entries !== null) entries.scrollTop = entries.scrollHeight;
  element
    .querySelector('[data-form="ask"]')
    ?.addEventListener("submit", (event) => {
      event.preventDefault();
      const field = document.getElementById("ask-text");
      const text = field?.value.trim() ?? "";
      if (field === null || text === "") return;
      field.value = "";
      const scope = studio.scope;
      studio.chat.push({
        from: "you",
        text: scope === undefined ? text : `${text} (about ${scope.label})`,
      });
      studio.scope = undefined;
      if (scope !== undefined) {
        addNote({ target: scope.target, text });
        sendNotes();
        return;
      }
      notify();
      setTimeout(() => {
        leadSays(
          "I can change the cut, a shot, or the music. Select the part you mean and press Ask the lead about this, so I touch only that part.",
        );
        notify();
      }, 700);
    });
}

onClick({
  "toggle-activity": () => {
    if (studio.activity === undefined) return;
    studio.activity.open = !studio.activity.open;
    notify();
  },
  "clear-scope": () => change({ scope: undefined }),
  "stop-lead": () => {
    studio.shots.forEach((shot) => {
      shot.making = undefined;
    });
    stopLead();
  },
});
