import { openAttribute } from "../../disclosure.js";
import { keysSettingsMarkup } from "./keysSettings.js";
import { leadSettingsMarkup } from "./leadSettings.js";
import { mediaSettingsMarkup } from "./mediaSettings.js";
import {
  limitsMarkup,
  placesMarkup,
  themeMarkup,
  thisVideoMarkup,
} from "./projectSettings.js";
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
