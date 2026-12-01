import { emptyTimeline } from "../model/clips.js";
import { audioAssets, firstShots } from "./shots.js";

export function freshProject(idea) {
  const shots = firstShots();
  return {
    phase: "fresh",
    shots,
    assets: audioAssets(shots),
    timeline: emptyTimeline(),
    notes: [],
    history: [],
    chat: [
      { from: "you", text: idea },
      {
        from: "lead",
        text: "You approved the story. I am making three pictures for each shot, starting with chapter 1. Pick the picture you like on each shot. Clips start from the pictures you use.",
      },
    ],
    spend: { used: 0.06, limit: 8 },
    counter: 100,
  };
}
