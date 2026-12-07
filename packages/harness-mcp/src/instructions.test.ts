import { describe, expect, it } from "vitest";
import { serverInstructions } from "./index.js";

describe("the server instructions", () => {
  it("routes requested BeatAPI video through the harness after a key check", () => {
    expect(serverInstructions).toMatch(
      /If the person asks for BeatAPI, .*list_media_tools/,
    );
    expect(serverInstructions).toMatch(
      /If the key is ready, .*generate_asset.*server: "beatapi"/,
    );
  });

  it("send custom scenes through Motion design and check each scene during its entry and settled", () => {
    expect(serverInstructions).toContain(
      "3. Add each scene with put_scene. Prefer a kit scene. Call get_scene_guide before you write custom code, and follow its part Motion design. Put code that two or more custom scenes share in put_shared_code, and load a font file for the whole video with set_fonts. Check each new scene with preview_scenes twice: with frame 10 for its entry, and with no frame for its settled picture.",
    );
  });

  it("send a film cut to the beat to the film scenes and to mark_asset", () => {
    expect(serverInstructions).toContain(
      "For a film cut to the beat, use the film scenes footage, wall, shapes, lines, look-swap, command, and counts",
    );
    expect(serverInstructions).toContain("mark_asset");
  });

  it("check the whole video with one contact sheet, and give times in beats with music", () => {
    expect(serverInstructions).toContain(
      "8. Check the whole video with one call of contact_sheet after each build of a timeline, and once with at_clip_edges before each render.",
    );
    expect(serverInstructions).toContain(
      "With music, call set_tempo with its tempo first, and give each time in beats (start_beat, duration_beats), so each cut lands on a beat.",
    );
  });

  it("set the transitions once for the whole video", () => {
    expect(serverInstructions).toContain(
      "Call set_transitions once for the whole video, not once for each clip.",
    );
  });

  it("send a film to the guide and through takes with a note and what to check, and end the turn when a take is ready", () => {
    expect(serverInstructions).toContain(
      "A film with AI video, or a story, follows get_story_guide: it gives each step of the work with the person and its craft.",
    );
    expect(serverInstructions).toContain(
      "Ask with ask_person when the request leaves open a choice that changes the film.",
    );
    expect(serverInstructions).toContain(
      "A take starts with open_take and ends with ready_take, with an honest note on each item and what_to_check on each clip, music, and cut, because you cannot watch motion or hear sound.",
    );
    expect(serverInstructions).toContain(
      "Then end the turn: the notes of the person come back as the next request, and an item with no note is approved.",
    );
    expect(serverInstructions).not.toContain(
      "show it to the person in plain words",
    );
  });

  it("read the whole work first, write it as one piece, and keep the film calm", () => {
    expect(serverInstructions).toContain(
      "1. Call get_work (the whole video in one text",
    );
    expect(serverInstructions).toContain(
      "send the shared code, the scenes, the frame, and the timeline in one put_work call",
    );
    expect(serverInstructions).toContain(
      "Show few things on screen, and one idea in each scene. Cut on the bar. Use the same margins in each scene. Make no voice unless the person asks for one; a voice is one read of the whole script, never one recording for each line.",
    );
  });
});
