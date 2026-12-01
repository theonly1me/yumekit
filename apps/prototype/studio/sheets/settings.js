import { onClick } from "../actions.js";
import { destinationsMarkup } from "../start/destinations.js";
import { notify, studio } from "../store.js";
import { dollarsText } from "../text.js";

export function settingsMarkup() {
  const { used, limit } = studio.spend;
  return `<h2>Settings</h2>
    <section class="setting-row">
      <div>
        <strong>Budget</strong>
        <p class="fact">The lead stops and asks before it spends past this. ${dollarsText(used)} is spent so far.</p>
      </div>
      <span class="stepper">
        <button type="button" data-action="step-budget" data-step="-1" aria-label="Lower the budget" ${limit - 1 < used ? "disabled" : ""}>-</button>
        <output aria-live="polite">${dollarsText(limit)}</output>
        <button type="button" data-action="step-budget" data-step="1" aria-label="Raise the budget">+</button>
      </span>
    </section>
    ${destinationsMarkup()}`;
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
});
