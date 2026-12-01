import { mediaTools } from "../../../aiTools.js";
import { setTheme } from "../../../theme.js";
import { onClick } from "../../actions.js";
import { notify, showToast, studio } from "../../store.js";

const agentPrompt = [
  "Connect yourself to my yumekit project.",
  "1. Run this command. Use your own name for <agent>: claude-code, codex, or cursor.",
  "   yumekit agent connect --agent <agent> --project ~/films/the-ninth-bell",
  "2. Tell me how to reload your tool servers, or reload them if you can.",
  "3. Then call the yumekit tool get_project and tell me what the project holds.",
].join("\n");

function fieldValue(id) {
  const field = document.getElementById(id);
  return field instanceof HTMLInputElement ? field.value.trim() : "";
}

function toggleOpen(options) {
  const { field, value } = options;
  studio.settings[field] = studio.settings[field] === value ? undefined : value;
  notify();
}

onClick({
  "open-settings": () => {
    studio.sheet = "settings";
    notify();
  },
  "step-budget": ({ data }) => {
    const next = studio.spend.limit + Number(data.step);
    if (next < studio.spend.used || next < 1) return;
    studio.spend.limit = next;
    notify();
  },
  "step-seconds": ({ data }) => {
    const next = studio.settings.secondsLimit + Number(data.step) * 30;
    if (next < 30) return;
    studio.settings.secondsLimit = next;
    notify();
  },
  "set-setting": ({ data }) => {
    if (data.field === "theme") setTheme(data.value);
    else studio.settings[data.field] = data.value;
    notify();
  },
  "toggle-setting": ({ data }) => {
    studio.settings[data.field] = !studio.settings[data.field];
    notify();
  },
  "open-service": ({ data }) =>
    toggleOpen({ field: "openKind", value: data.kind }),
  "pick-service": ({ data }) => {
    studio.settings.services[data.kind] = data.service;
    notify();
  },
  "save-gateway": () => {
    const endpoint = fieldValue("gateway-url");
    if (
      !endpoint.startsWith("https://") ||
      fieldValue("gateway-token") === ""
    ) {
      showToast("Enter an https gateway URL and its token.");
      return;
    }
    studio.settings.gateway = { endpoint };
    showToast("Gateway saved.");
  },
  "remove-gateway": () => {
    studio.settings.gateway = undefined;
    showToast("Gateway disconnected.");
  },
  "open-tool": ({ data }) =>
    toggleOpen({ field: "openTool", value: data.tool }),
  "save-key": ({ data }) => {
    const tool = mediaTools.find((each) => each.id === data.tool);
    if (tool === undefined) return;
    if (fieldValue(`key-${tool.id}`) === "") {
      showToast(`Paste the ${tool.keyName} first.`);
      return;
    }
    studio.settings.keys[tool.id] = true;
    showToast(`The ${tool.keyName} is saved on this computer.`);
  },
  "remove-key": ({ data }) => {
    studio.settings.keys[data.tool] = false;
    showToast("The key is removed from this computer.");
  },
  "add-tool": () =>
    showToast(
      "Add a tool to media-tools.json. Settings reads it when it opens.",
    ),
  "copy-agent-prompt": () => {
    navigator.clipboard.writeText(agentPrompt).then(
      () => showToast("Copied the prompt."),
      () => showToast("Cannot copy here. Select the prompt by hand."),
    );
  },
});
