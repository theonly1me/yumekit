import { currentTheme } from "../theme.js";
import { session } from "./projects.js";

export function settingsButton() {
  return `<button type="button" class="settings-button" data-action="settings" aria-label="Settings" title="Settings">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
  <path d="M4 7h8m5 0h3M4 17h3m5 0h8"/><circle cx="14.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/></svg></button>`;
}

export function settings() {
  const status = session.online ? "Connected" : "Offline";
  const theme = currentTheme();
  return `<h2>Settings</h2>
  <fieldset class="appearance"><legend>Appearance</legend>
  <div class="theme-options">${["Light", "Dark"]
    .map((label) => {
      const value = label.toLowerCase();
      return `<label><input type="radio" name="appearance" value="${value}" ${theme === value ? "checked" : ""}><span>${label}</span></label>`;
    })
    .join("")}</div></fieldset>
  <section class="settings-connection"><h3>Mac connection</h3>
  <button class="project-row" data-action="connection"><span class="info"><b>${session.paired ? "Studio Mac" : "Pair your Mac"}</b><span class="meta">${session.paired ? status : "No paired Mac"}</span></span><span class="arrow" aria-hidden="true">›</span></button></section>`;
}
