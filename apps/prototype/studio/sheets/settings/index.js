import { openAttribute } from "../../disclosure.js";
import { keysSettingsMarkup } from "./keysSettings.js";
import { leadSettingsMarkup } from "./leadSettings.js";
import { mediaSettingsMarkup } from "./mediaSettings.js";
import { limitsMarkup } from "./limitsSettings.js";
import { placesMarkup, themeMarkup } from "./projectSettings.js";
import { thisVideoMarkup } from "./videoSettings.js";
import "./settingsActions.js";

export function settingsMarkup() {
  return `<h2>Settings</h2>
    ${leadSettingsMarkup()}
    ${limitsMarkup()}
    ${placesMarkup()}
    ${themeMarkup()}
    <details class="more-settings" data-disclosure="more-settings" ${openAttribute({ key: "more-settings", openFirst: false })}>
      <summary>More settings</summary>
      ${thisVideoMarkup()}
      ${mediaSettingsMarkup()}
      ${keysSettingsMarkup()}
    </details>`;
}
