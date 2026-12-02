import { currentTheme } from "../../../theme.js";
import { destinationsMarkup } from "../../start/destinations.js";
import { rowMarkup, segmentsMarkup } from "./settingsParts.js";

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
