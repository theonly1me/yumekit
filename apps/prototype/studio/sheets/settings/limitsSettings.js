import { onClick } from "../../actions.js";
import { notify, studio } from "../../store.js";
import { dollarsText } from "../../text.js";
import { rowMarkup, stepperMarkup, switchMarkup } from "./settingsParts.js";

const units = {
  budget: { step: 1, least: 1 },
  seconds: { step: 10, least: 0 },
};

const scopeWords = { every: "for every project", own: "for this project" };

export function applyLimits() {
  const settings = studio.settings;
  studio.spend.limit = (settings.own ?? settings.every).budget;
}

function limitRows(scope) {
  const limits = scope === "own" ? studio.settings.own : studio.settings.every;
  if (limits === undefined) return "";
  const attributes = `data-scope="${scope}"`;
  return `${rowMarkup({
    name: "Budget",
    about: "The lead stops and asks you before a project passes it.",
    control: stepperMarkup({
      action: "step-limit",
      attributes: `${attributes} data-name="budget"`,
      value: dollarsText(limits.budget),
      lowerOff: limits.budget <= units.budget.least,
      name: `budget ${scopeWords[scope]}`,
    }),
  })}
  ${rowMarkup({
    name: "Seconds of real video",
    about: "Clips from a video model count. Pictures and drawn scenes do not.",
    control: stepperMarkup({
      action: "step-limit",
      attributes: `${attributes} data-name="seconds"`,
      value: `${limits.seconds} seconds`,
      lowerOff: limits.seconds <= units.seconds.least,
      name: `seconds of real video ${scopeWords[scope]}`,
    }),
  })}`;
}

function usedText() {
  const settings = studio.settings;
  const seconds = (settings.own ?? settings.every).seconds;
  return `Spent ${dollarsText(studio.spend.used)} of ${dollarsText(studio.spend.limit)} on this project. ${settings.secondsUsed} of ${seconds} seconds of real video used.`;
}

export function limitsMarkup() {
  const isOwn = studio.settings.own !== undefined;
  return `<section class="setting-group">
      <h3>Limits for every project</h3>
      <p class="fact">Set these once. Each new project uses them, so you do not raise a limit for each project.</p>
      ${limitRows("every")}
      ${switchMarkup({
        action: "switch-own-limits",
        field: "own",
        isOn: isOwn,
        name: "Use other limits for this project",
        about: isOwn
          ? "This project keeps its own limits. A change of the limits for every project does not change them."
          : "This project uses the limits for every project.",
      })}
      ${isOwn ? `<div class="own-limits">${limitRows("own")}</div>` : ""}
      <p class="fact spend-line">${usedText()}</p>
    </section>`;
}

onClick({
  "step-limit": ({ data }) => {
    const settings = studio.settings;
    const limits = data.scope === "own" ? settings.own : settings.every;
    const unit = units[data.name];
    if (limits === undefined || unit === undefined) return;
    const next = limits[data.name] + Number(data.step) * unit.step;
    if (next < unit.least) return;
    limits[data.name] = next;
    applyLimits();
    notify();
  },
  "switch-own-limits": () => {
    const settings = studio.settings;
    settings.own =
      settings.own === undefined ? { ...settings.every } : undefined;
    applyLimits();
    notify();
  },
});
