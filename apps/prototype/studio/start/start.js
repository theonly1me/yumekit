import { onClick, onInput } from "../actions.js";
import { runLead } from "../lead/run.js";
import { startShotWork } from "../lead/shotWork.js";
import { freshProject } from "../seed/fresh.js";
import { chapterTextMarkup, editableMarkup } from "../inlineEdit.js";
import { shotRangeText } from "../seed/story.js";
import { change, notify, replaceProject, studio } from "../store.js";
import { escapeText } from "../text.js";
import { destinationsMarkup, destinationsText } from "./destinations.js";

const sampleIdea =
  "A trailer for The Ninth Bell. A ferry pilot, Wren, crosses the fog to ring the broken ninth bell of her island.";

const kinds = ["A trailer", "A movie", "A video", "An ad", "A music video"];

const looks = [
  "Paper cut",
  "Painted",
  "Live action",
  "Anime",
  "3D animation",
  "Stop motion",
  "Watercolor",
  "Pixel art",
  "Black and white film",
  "Comic book",
  "Let the lead decide",
];

const flow = { idea: sampleIdea, kind: "A trailer", look: undefined };

function ideaMarkup() {
  return `<div class="start">
    <h1>What do you want to make?</h1>
    <div class="chips">${kinds.map((kind) => `<button type="button" class="chip" data-action="pick-kind" data-kind="${kind}" aria-pressed="${kind === flow.kind}">${kind}</button>`).join("")}</div>
    <div class="idea-box">
      <textarea id="idea-text" rows="4">${escapeText(flow.idea)}</textarea>
      <div class="row-end"><button type="button" class="primary" data-action="start-film">Start</button></div>
    </div>
    ${destinationsMarkup()}
    <p class="fact">The lead asks a few questions, writes the story for you to approve, then makes pictures shot by shot.</p>
  </div>`;
}

function questionMarkup() {
  const ownLook = looks.includes(flow.look ?? "") ? "" : (flow.look ?? "");
  const chips = looks
    .map(
      (look) =>
        `<button type="button" class="chip" data-action="pick-look" data-look="${look}" aria-pressed="${flow.look === look}">${look}</button>`,
    )
    .join("");
  return `<div class="start">
    <h1 class="question-text">Which look fits the film?</h1>
    <div class="chips">${chips}</div>
    <label class="own-look"><span>Or describe your own</span><input id="look-text" type="text" data-input="own-look" placeholder="For example: grainy 1970s film, warm light, handheld" value="${escapeText(ownLook)}" /></label>
    <div class="row-end">
      <button type="button" class="primary" data-action="send-answers" ${flow.look === undefined ? "disabled" : ""}>Send my answers</button>
    </div>
  </div>`;
}

function chapterMarkup(chapter) {
  return `<section class="story-chapter">
    ${editableMarkup({ tag: "h2", field: "chapter-name", owner: chapter.id, text: chapter.name, label: "Chapter name" })}
    <p class="fact">${shotRangeText(chapter)}</p>
    ${chapterTextMarkup(chapter)}
  </section>`;
}

function storyMarkup() {
  if (studio.activity !== undefined) {
    return `<div class="start"><p class="fact">The lead is writing the story.</p><span class="making-line wide" aria-hidden="true"></span></div>`;
  }
  return `<div class="start story">
    <p class="fact">${flow.kind} for ${escapeText(destinationsText())}. Look: ${escapeText(flow.look?.trim() ?? "Let the lead decide")}. Click any text to change it.</p>
    ${editableMarkup({ tag: "h1", field: "title", text: studio.story.title, label: "Film name" })}
    ${editableMarkup({ tag: "p", field: "logline", text: studio.story.logline, label: "Logline", className: "logline" })}
    ${studio.story.chapters.map(chapterMarkup).join("")}
    <div class="row-end"><button type="button" data-action="restart-film">Start again</button><button type="button" class="primary" data-action="approve-story">Approve the story</button></div>
  </div>`;
}

export function renderStart(element) {
  const steps = {
    idea: ideaMarkup,
    questions: questionMarkup,
    story: storyMarkup,
  };
  element.innerHTML = steps[studio.startStep]();
}

onClick({
  "pick-kind": ({ data }) => {
    flow.kind = data.kind;
    notify();
  },
  "start-film": () => {
    const text = document.getElementById("idea-text")?.value.trim() ?? "";
    flow.idea = text === "" ? sampleIdea : text;
    change({ startStep: "questions" });
  },
  "pick-look": ({ data }) => {
    flow.look = data.look;
    notify();
  },
  "send-answers": () => {
    studio.startStep = "story";
    runLead({
      label: "Writing the story",
      steps: [
        "Reading your idea",
        "Writing the story",
        "Splitting it into shots",
      ],
      onDone: () => undefined,
    });
  },
  "restart-film": () => change({ startStep: "idea" }),
  "approve-story": () => {
    replaceProject(freshProject(flow.idea));
    change({
      view: "board",
      chapterId: "c1",
      chapterTab: "shots",
      startStep: "idea",
    });
    startShotWork({ kind: "pictures", shots: studio.shots });
  },
});

onInput({
  "own-look": ({ target }) => {
    const text = target instanceof HTMLInputElement ? target.value : "";
    flow.look = text.trim() === "" ? undefined : text;
    document
      .querySelectorAll('[data-action="pick-look"]')
      .forEach((chip) => chip.setAttribute("aria-pressed", "false"));
    document
      .querySelector('[data-action="send-answers"]')
      ?.toggleAttribute("disabled", flow.look === undefined);
  },
});
