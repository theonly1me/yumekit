import { leadModels } from "../../seed/settings.js";
import {
  betweenScenes,
  sceneLooks,
  videoStyles,
} from "../../seed/videoChoices.js";
import { studio } from "../../store.js";
import { rowMarkup, segmentsMarkup, switchMarkup } from "./settingsParts.js";

function lineOf(options) {
  const { choices, id } = options;
  return choices.find((choice) => choice.id === id)?.line ?? "";
}

function choiceRow(options) {
  const { name, about, field, choices } = options;
  const current = studio.settings[field];
  return rowMarkup({
    name,
    about: `${about} ${lineOf({ choices, id: current })}`,
    control: segmentsMarkup({
      label: name,
      field,
      choices: choices.map((choice) => [choice.id, choice.name]),
      current,
    }),
  });
}

function styleMarkup() {
  const style = studio.settings.videoStyle;
  return `<p class="fact">How the video is made. The AI follows this choice in the next request.</p>
    ${segmentsMarkup({
      label: "How the video is made",
      field: "videoStyle",
      choices: videoStyles.map((choice) => [choice.id, choice.name]),
      current: style,
    })}
    <p class="fact">${lineOf({ choices: videoStyles, id: style })}${style === "graphics" ? "" : " AI video stays inside the limits above. Each second of AI video costs money."}</p>`;
}

export function thisVideoMarkup() {
  const settings = studio.settings;
  return `<section class="setting-group">
      <h3>This video</h3>
      ${styleMarkup()}
      ${choiceRow({
        name: "Look",
        about: "The colors and the fonts of each drawn scene.",
        field: "look",
        choices: sceneLooks,
      })}
      ${switchMarkup({
        field: "calm",
        isOn: settings.calm,
        name: "Calm motion",
        about: "Scenes fade in with no move.",
      })}
      ${choiceRow({
        name: "Between scenes",
        about:
          "How each scene changes to the next, in each shape of the video.",
        field: "betweenScenes",
        choices: betweenScenes,
      })}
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
    </section>`;
}
