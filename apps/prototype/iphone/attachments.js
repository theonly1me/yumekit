import { escapeText as text } from "../state.js";

export function attachmentPicker(files) {
  const chips = Array.from(
    files.entries(),
    ([index, name]) =>
      `<li><span>${text(name)}</span><button type="button" data-remove-file="${index}" aria-label="Remove ${text(name)}">×</button></li>`,
  ).join("");
  return `<div class="attachments"><details><summary>＋ Add files</summary><div class="file-options">
    <label>Photos or videos<input type="file" multiple accept="image/*,video/*" data-attach></label>
    <label>Browse files<input type="file" multiple data-attach></label>
    </div></details>${chips ? `<ul aria-label="Files to send">${chips}</ul>` : ""}</div>`;
}

export function fileList(files) {
  if (!files?.length) return "";
  return `<ul class="sent-files" aria-label="Attachments">${files.map((name) => `<li>${text(name)}</li>`).join("")}</ul>`;
}

export function canSend(project) {
  return Boolean(project.messageDraft?.trim()) || project.draftFiles.length > 0;
}
