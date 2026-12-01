import { currentTheme } from "../../../theme.js";
import { leadModels } from "../../seed/settings.js";
import { destinationsMarkup } from "../../start/destinations.js";
import { studio } from "../../store.js";
import { dollarsText } from "../../text.js";
import {
  rowMarkup,
  segmentsMarkup,
  stepperMarkup,
  switchMarkup,
} from "./settingsParts.js";

export function limitsMarkup() {
  const { used, limit } = studio.spend;
  const seconds = studio.settings.secondsLimit;
  return `<section class="setting-group">
      <h3>Limits for this project</h3>
      <p class="fact">The lead stops and asks you before a project passes them. ${dollarsText(used)} is spent so far.</p>
      ${rowMarkup({
        name: "Budget",
        about: "Every picture, clip, and voice line counts.",
        control: stepperMarkup({
          action: "step-budget",
          value: dollarsText(limit),
          lowerOff: limit - 1 < used,
          name: "budget",
        }),
      })}
      ${rowMarkup({
        name: "Seconds of real video",
        about:
          "Clips from a video model count. Pictures and drawn scenes do not.",
        control: stepperMarkup({
          action: "step-seconds",
          value: `${seconds} seconds`,
          lowerOff: seconds <= 30,
          name: "seconds of real video",
        }),
      })}
    </section>`;
}

export function themeMarkup() {
  return `<section class="setting-group">${rowMarkup({
    name: "Dark or light",
    about: "Dark is the default. The choice applies to every screen.",
    control: segmentsMarkup({
      label: "Dark or light",
      field: "theme",
      choices: [
        ["dark", "Dark"],
        ["light", "Light"],
      ],
      current: currentTheme(),
    }),
  })}</section>`;
}

export function placesMarkup() {
  return `<section class="setting-group">${destinationsMarkup()}</section>`;
}

export function thisVideoMarkup() {
  const settings = studio.settings;
  return `<section class="setting-group">
      <h3>This video</h3>
      ${switchMarkup({
        field: "approveFirst",
        isOn: settings.approveFirst,
        name: "Approve pictures before clips",
        about:
          "Clips cost the most. The lead makes them only from pictures you use. Turn it off for a quick draft.",
      })}
      ${rowMarkup({
        name: "How the AI checks the film",
        about:
          settings.checks === "careful"
            ? "A second AI checks each picture and clip."
            : "One hard check: the design of each character.",
        control: segmentsMarkup({
          label: "How the AI checks the film",
          field: "checks",
          choices: [
            ["draft", "Fast draft"],
            ["careful", "Careful"],
          ],
          current: settings.checks,
        }),
      })}
      ${rowMarkup({
        name: "The AI that checks the work",
        about:
          "It looks at each picture and clip, and says what to keep and what to make again.",
        control: segmentsMarkup({
          label: "Model of the critic",
          field: "criticModel",
          choices: leadModels.map((model) => [model, model]),
          current: settings.criticModel,
        }),
      })}
      ${switchMarkup({
        field: "calm",
        isOn: settings.calm,
        name: "Calm motion",
        about: "Scenes fade in with no move.",
      })}
    </section>`;
}
