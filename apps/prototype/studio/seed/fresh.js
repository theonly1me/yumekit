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
        text: "You approved the story. Next I make three pictures for each shot. You pick one on each shot and approve it. Clips start only from approved pictures.",
      },
    ],
    spend: { used: 0.06, limit: 8 },
    counter: 100,
  };
}
