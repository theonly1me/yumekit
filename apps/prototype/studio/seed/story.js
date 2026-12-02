import { storyChapters } from "../../storyText.js";

const chapterRows = [
  { id: "c1", name: "The last crossing", shots: [1, 3] },
  { id: "c2", name: "Into the fog", shots: [4, 6] },
  { id: "c3", name: "Snow on Hollin", shots: [7, 7] },
  { id: "c4", name: "The ninth bell", shots: [8, 8] },
];

export function firstStory() {
  return {
    title: "The Ninth Bell",
    logline:
      "A ferry pilot crosses a fog that has closed her island for three days. The bell ringer is ill, one bell is cracked, and only the ninth bell can call the boats home.",
    chapters: chapterRows.map((chapter) => ({
      ...chapter,
      paragraphs: [...storyChapters[chapter.id].story],
    })),
  };
}

export function shotRangeText(chapter) {
  const [first, last] = chapter.shots;
  return first === last ? `Shot ${first}` : `Shots ${first} to ${last}`;
}
