import { mediaTools } from "../../../aiTools.js";
import { mediaKinds } from "../../seed/settings.js";
import { studio } from "../../store.js";
import { escapeText } from "../../text.js";

function serviceName(serviceId) {
  if (serviceId === "off") return "Off";
  return mediaTools.find((tool) => tool.id === serviceId)?.name ?? serviceId;
}

function choiceText(options) {
  const { kind, serviceId } = options;
  const model = kind.options.find(([id]) => id === serviceId)?.[1];
  return serviceId === "off" ? "Off" : `${serviceName(serviceId)}, ${model}`;
}

function needsKey(serviceId) {
  const tool = mediaTools.find((each) => each.id === serviceId);
  return (
    tool?.steps !== undefined &&
    !studio.settings.keys[serviceId] &&
    studio.settings.gateway === undefined
  );
}

function kindMarkup(kind) {
  const settings = studio.settings;
  const current = settings.services[kind.id];
  const isOpen = settings.openKind === kind.id;
  const picker = kind.options
    .map(
      ([serviceId]) =>
        `<button type="button" class="segment" data-action="pick-service" data-kind="${kind.id}" data-service="${serviceId}" aria-pressed="${serviceId === current}">${escapeText(choiceText({ kind, serviceId }))}${needsKey(serviceId) ? " <span>needs a key</span>" : ""}</button>`,
    )
    .join("");
  return `<li class="service-row">
      <div class="setting-row">
        <div><strong>${kind.name}</strong><p class="fact">${escapeText(choiceText({ kind, serviceId: current }))}${needsKey(current) ? ". Add its key below." : ""}</p></div>
        <button type="button" data-action="open-service" data-kind="${kind.id}" aria-expanded="${isOpen}" aria-label="Change ${kind.name}">${isOpen ? "Done" : "Change"}</button>
      </div>
      ${isOpen ? `<div class="segments wrap service-picker" role="group" aria-label="${kind.name}">${picker}</div>` : ""}
    </li>`;
}

function gatewayMarkup() {
  const gateway = studio.settings.gateway;
  const status =
    gateway === undefined
      ? "Off. Each service uses its own key."
      : `Requests go to ${escapeText(gateway.endpoint)}`;
  return `<div class="gateway">
      <div><strong>Media gateway${gateway === undefined ? "" : " (configured)"}</strong>
      <p class="fact">Cloudflare uses the provider keys saved on your gateway. Other OpenAI-compatible gateways support OpenAI media requests. ${status}</p></div>
      <label class="field">Gateway URL<input type="url" id="gateway-url" data-keep="true" placeholder="https://gateway.ai.cloudflare.com/v1/..." value="${escapeText(gateway?.endpoint ?? "")}" /></label>
      <label class="field">Gateway token or 1Password reference<input type="password" id="gateway-token" data-keep="true" autocomplete="off" placeholder="op://vault/item/field" /></label>
      <div class="row-end">
        ${gateway === undefined ? "" : `<button type="button" data-action="remove-gateway">Disconnect gateway</button>`}
        <button type="button" class="primary" data-action="save-gateway">Save gateway</button>
      </div>
    </div>`;
}

export function mediaSettingsMarkup() {
  return `<section class="setting-group">
      <h3>Media services</h3>
      <p class="fact">Pick which service and model makes each kind of media. A change applies to the next request.</p>
      <ul class="service-list">${mediaKinds.map(kindMarkup).join("")}</ul>
      ${gatewayMarkup()}
    </section>`;
}
