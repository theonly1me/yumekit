import { onClick } from "../actions.js";
import { runLead } from "../lead/run.js";
import { startShotWork } from "../lead/shotWork.js";
import { freshProject } from "../seed/fresh.js";
import { filmName, firstShots } from "../seed/shots.js";
import { change, notify, replaceProject, studio } from "../store.js";
import { escapeText } from "../text.js";
import { destinationsMarkup, destinationsText } from "./destinations.js";

const sampleIdea =
  "A trailer for The Ninth Bell. A ferry pilot, Wren, crosses the fog to ring the broken ninth bell of her island.";

const questions = [
  {
    id: "length",
    text: "How long should the trailer be?",
    options: ["30 seconds", "48 seconds", "90 seconds"],
  },
  {
    id: "look",
    text: "Which look fits the film?",
    options: ["Paper cut", "Painted", "Live action"],
  },
];

const flow = { idea: sampleIdea, answers: {}, index: 0 };

function asked() {
  return studio.length === "Let the AI decide"
    ? questions
    : questions.filter((question) => question.id !== "length");
}

function ideaMarkup() {
  return `<div class="start">
    <h1>What do you want to make?</h1>
    <div class="chips">${["A trailer", "A movie", "A video"].map((name) => `<button type="button" class="chip" aria-pressed="${name === "A trailer"}">${name}</button>`).join("")}</div>
    <div class="idea-box">
      <textarea id="idea-text" rows="4">${escapeText(flow.idea)}</textarea>
      <div class="row-end"><button type="button" class="primary" data-action="start-film">Start</button></div>
    </div>
    ${destinationsMarkup()}
    <p class="fact">The lead asks a few questions, writes the story for you to approve, then makes pictures shot by shot.</p>
  </div>`;
}

function questionMarkup() {
  const questionList = asked();
  const question = questionList[flow.index];
  const chips = question.options
    .map(
      (option) =>
        `<button type="button" class="chip" data-action="answer-question" data-answer="${option}" aria-pressed="${flow.answers[question.id] === option}">${option}</button>`,
    )
    .join("");
  const last = flow.index === questionList.length - 1;
  return `<div class="start">
    <p class="fact">Question ${flow.index + 1} of ${questionList.length}</p>
    <h1 class="question-text">${question.text}</h1>
    <div class="chips">${chips}</div>
    <div class="row-end">
      ${flow.index === 0 ? "" : `<button type="button" data-action="question-step" data-step="-1">Back</button>`}
      <button type="button" class="primary" data-action="question-step" data-step="1" ${flow.answers[question.id] === undefined ? "disabled" : ""}>${last ? "Send my answers" : "Next"}</button>
    </div>
  </div>`;
}

function storyMarkup() {
  if (studio.activity !== undefined) {
    return `<div class="start"><p class="fact">The lead is writing the story.</p><span class="making-line wide" aria-hidden="true"></span></div>`;
  }
  const lines = firstShots()
    .map(
      (shot) =>
        `<li><strong>${shot.number}. ${escapeText(shot.title)}</strong> ${escapeText(shot.line)}</li>`,
    )
    .join("");
  return `<div class="start story">
    <p class="fact">The story for ${destinationsText()}, ${(flow.answers.look ?? "Paper cut").toLowerCase()}</p>
    <h1>${filmName}</h1>
    <p>A ferry pilot crosses a fog that has closed her island for three days. The bell ringer is ill, one bell is cracked, and only the ninth bell can call the boats home.</p>
    <ol class="story-shots">${lines}</ol>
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
  "start-film": () => {
    const text = document.getElementById("idea-text")?.value.trim() ?? "";
    flow.idea = text === "" ? sampleIdea : text;
    flow.index = 0;
    change({ startStep: "questions" });
  },
  "answer-question": ({ data }) => {
    flow.answers[asked()[flow.index].id] = data.answer;
    notify();
  },
  "question-step": ({ data }) => {
    const next = flow.index + Number(data.step);
    if (next < asked().length) {
      flow.index = Math.max(0, next);
      notify();
      return;
    }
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
    change({ view: "board", startStep: "idea" });
    startShotWork({ kind: "pictures", shots: studio.shots });
  },
});
