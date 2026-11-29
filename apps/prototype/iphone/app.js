import { exportView, prepareShare } from "./export.js";
import { canSend } from "./attachments.js";
import { activeSection, projectHeader, projectNav } from "./projectNav.js";
import { footer } from "./dock.js";
import { viewedTake } from "./takeHistory.js";
import { takeList, review } from "./review.js";
import { projectActions } from "./actions.js";
import { templates } from "../templates.js";
import { settings, settingsButton } from "./settings.js";
import { setTheme, storedTheme } from "../theme.js";
import { bell, film, projects, session } from "./projects.js";
import { button, connection, create, project, studio, chat } from "./views.js";

const phone = document.querySelector("#phone");
const shortcuts = document.querySelector("#shortcuts");
const screens = {
  studio,
  create,
  project,
  takes: takeList,
  review,
  chat,
  export: exportView,
  connection,
  settings,
};
const labels = {
  studio: "Studio",
  create: "New project",
  project: "Project",
  takes: "Takes",
  chat: "Chat",
  export: "Export",
  connection: "Pairing",
  settings: "Settings",
};
const parent = {
  studio: "studio",
  create: "studio",
  project: "studio",
  takes: "studio",
  review: "takes",
  chat: "studio",
  export: "studio",
  connection: "studio",
  settings: "studio",
};

function render() {
  const home = session.page === "studio";
  const back = button({ action: "back", label: "‹ Back", style: "link-btn" });
  const showSettings = activeSection(session.page) || session.page === "create";
  const bar = activeSection(session.page) ? projectHeader() : back;
  const header = home
    ? ""
    : `<header class="phone-bar">${bar}${showSettings ? settingsButton() : ""}</header>`;
  const dock = footer();
  phone.innerHTML = `${header}<section class="screen">${screens[session.page]()}</section>${dock ? `<footer class="dock">${dock}</footer>` : ""}${projectNav()}`;
  if (session.page === "export") void prepareShare(phone);
  shortcuts.innerHTML = Object.entries(labels)
    .map(
      ([key, label]) =>
        `<button data-screen="${key}" aria-current="${session.page === key ? "page" : "false"}">${label}</button>`,
    )
    .join("");
}

function go(page) {
  if (page !== "settings" && session.page !== "settings")
    session.editingNote = false;
  session.page = page;
  render();
  phone.focus({ preventScroll: true });
}

function openProject(p) {
  session.project = p;
  parent.connection = "studio";
  go(session.online ? "project" : "connection");
}

function draftFiles() {
  return session.page === "create" ? session.files : session.project.draftFiles;
}

const actions = projectActions({ go, render, phone, openProject, parent });

phone.addEventListener("click", (event) => {
  const el = event.target.closest("button");
  if (!el) return;
  if (el.dataset.removeFile !== undefined) {
    draftFiles().splice(Number(el.dataset.removeFile), 1);
    render();
  }
  if (el.dataset.section) go(el.dataset.section);
  if (el.dataset.take) {
    session.project.selectedTake = Number(el.dataset.take);
    go("review");
  }
  if (el.dataset.action) actions[el.dataset.action]();
  if (el.dataset.project !== undefined)
    openProject(projects[Number(el.dataset.project)]);
  if (el.dataset.template) {
    const t = templates.find((item) => item.id === el.dataset.template);
    session.template = t.id;
    session.draft = t.guide;
    render();
    phone.querySelector("#brief").focus();
  }
  if (el.dataset.shot !== undefined) {
    viewedTake(session.project).shot = Number(el.dataset.shot);
    session.editingNote = false;
    render();
  }
});

phone.addEventListener("input", ({ target }) => {
  if (target.id === "brief") {
    session.draft = target.value;
    phone.querySelector('[data-action="start"]').disabled =
      !target.value.trim();
  }
  if (target.id === "message") {
    session.project.messageDraft = target.value;
    phone.querySelector('[data-action="send"]').disabled = !canSend(
      session.project,
    );
  }
  if (target.id === "shot-note") {
    const take = viewedTake(session.project);
    take.notes[take.scenes[take.shot].id] = target.value.trim();
    phone.querySelector("footer").innerHTML = footer();
  }
});

phone.addEventListener("change", ({ target }) => {
  if (target.name === "appearance") setTheme(target.value);
  if (target.id === "take-picker") {
    session.project.selectedTake = Number(target.value);
    go("review");
  }
  if (target.id === "format") session.format = target.value;
  if (target.matches("[data-attach]") && target.files.length) {
    draftFiles().push(...Array.from(target.files, (file) => file.name));
    render();
  }
});

shortcuts.addEventListener("click", (event) => {
  const page = event.target.closest("button")?.dataset.screen;
  if (!page) return;
  parent.settings = "studio";
  parent.connection = "studio";
  if (page === "connection") {
    session.paired = false;
    session.online = false;
  } else if (page !== "settings") {
    session.online = true;
    session.paired = true;
  }
  if (page === "takes" || page === "project" || page === "chat") {
    session.project = bell;
  }
  if (page === "export") session.project = film;
  go(page);
});

setTheme(storedTheme());
render();
