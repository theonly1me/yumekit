import type { CurrentPick, MediaKind } from "./mediaChoices.js";

const sampleServer = "sample";

const testWords: Record<MediaKind, string> = {
  image: "test pictures",
  speech: "a test tone, not a voice",
  music: "a test tone, not music",
  video: "test clips",
  "sound-effect": "a test tone, not a real sound",
  "talking-clip": "your picture with the voice, with no moving lips",
  "review-image": "test findings",
  sharper: "a plain larger copy with no new detail",
};

export function currentNoteOf(options: {
  current: CurrentPick;
  kind: MediaKind;
}): string | undefined {
  const { current, kind } = options;
  if (current.state === "not-available") {
    return "This service is not set up now. Pick another one.";
  }
  if (current.state === "needs-key") return "This service needs a key.";
  if (current.state === "key-not-working") {
    return "The key of this service does not work. Add a new key, or pick another service.";
  }
  if (current.state === "not-ready") {
    return "This service is not ready. Pick it again after you fix it, or pick another service.";
  }
  if (current.server === sampleServer) {
    return `The free test service makes ${testWords[kind]}. Pick another service for a real video.`;
  }
  return current.source === "first-ready"
    ? "yumekit uses the first service that is ready."
    : undefined;
}
