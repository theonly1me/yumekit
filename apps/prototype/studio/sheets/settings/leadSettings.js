import { agents } from "../../../aiTools.js";
import { efforts, leadModels } from "../../seed/settings.js";
import { studio } from "../../store.js";
import { leadAccessMarkup } from "./leadAccessSettings.js";
import { rowMarkup, segmentsMarkup } from "./settingsParts.js";

function agentMarkup(agent) {
  const settings = studio.settings;
  const action = !agent.found
    ? `<span class="fact">Not found on this computer</span>`
    : agent.id === settings.agentId
      ? `<span class="in-use">In use</span>`
      : `<button type="button" data-action="set-setting" data-field="agentId" data-value="${agent.id}">Use this</button>`;
  return rowMarkup({
    name: agent.name,
    about: agent.found
      ? "Found on this computer. Uses the plan you already pay for."
      : "Install it, then open Settings again.",
    control: action,
  });
}

function accessText(access) {
  const program =
    agents.find((agent) => agent.id === studio.settings.agentId)?.name ??
    "your AI app";
  return access === "yumekit-only"
    ? "The lead only makes the film with yumekit. It cannot open a web page, run a command, or read your files."
    : `The lead uses the tools of ${program} on this computer. It can open a web page, run a command, or record the screen. When it needs your yes, a card shows in the chat.`;
}

export function leadSettingsMarkup() {
  const settings = studio.settings;
  return `<section class="setting-group">
      <h3>Who makes the film</h3>
      <p class="fact">The lead is an AI app on this computer. It uses the plan you already pay for.</p>
      ${agents.map(agentMarkup).join("")}
      ${rowMarkup({
        name: "The AI that makes the film",
        about:
          "It writes the story, plans the shots, and builds the video. A change applies to the next request.",
        control: segmentsMarkup({
          label: "Model of the lead",
          field: "leadModel",
          choices: leadModels.map((model) => [model, model]),
          current: settings.leadModel,
        }),
      })}
      ${rowMarkup({
        name: "Effort",
        about:
          "How long the AI thinks before it acts. More effort is slower and uses more of your plan.",
        control: segmentsMarkup({
          label: "Effort",
          field: "effort",
          choices: efforts,
          current: settings.effort,
        }),
      })}
    </section>
    <section class="setting-group">
      <h3>What the lead may do</h3>
      ${segmentsMarkup({
        label: "What the lead may do",
        field: "access",
        choices: [
          ["ask-me", "Ask me when it needs to"],
          ["yumekit-only", "Only yumekit's tools"],
        ],
        current: settings.access,
      })}
      <p class="fact">${accessText(settings.access)}</p>
      ${settings.access === "ask-me" ? leadAccessMarkup() : ""}
    </section>`;
}
