import { onClick } from "../actions.js";
import { change, studio } from "../store.js";
import { renderChat } from "./chat.js";
import { renderNotes } from "./notes.js";

export function renderSide(element) {
  const open = studio.notes.filter((note) => note.state === "draft").length;
  const unanswered = studio.chat.filter(
    (entry) => entry.kind === "question" && entry.answered === undefined,
  ).length;
  element.innerHTML = `<div class="side-tabs" role="tablist">
      <button type="button" class="tab" role="tab" data-action="side-tab" data-tab="chat" aria-pressed="${studio.sideTab === "chat"}">Chat${unanswered > 0 ? ` <span class="count attention">${unanswered}</span>` : ""}</button>
      <button type="button" class="tab" role="tab" data-action="side-tab" data-tab="notes" aria-pressed="${studio.sideTab === "notes"}">Notes${open > 0 ? ` <span class="count">${open}</span>` : ""}</button>
    </div>
    <div class="side-body" data-tab="${studio.sideTab}"></div>`;
  const body = element.querySelector(".side-body");
  if (body === null) return;
  if (studio.sideTab === "notes") renderNotes(body);
  else renderChat(body);
}

onClick({
  "side-tab": ({ data }) => change({ sideTab: data.tab }),
});
