import { randomUUID } from "node:crypto";
import { trackRoles, type Timeline, type Track } from "@yumekit/project";
import { z } from "zod";
import { durationInput, frameInput, idInput } from "../inputs.js";
import {
  audioClipOf,
  wireAudioClip,
  wireAudioClipOf,
} from "./wireAudioClip.js";
import {
  storedTransitionOf,
  wireTransition,
  wireTransitionOf,
} from "../transitions/wireTransition.js";
import { duckingOfWire, wireDucking, wireDuckingOf } from "./wireDucking.js";

const clipIdInput = idInput(
  "The id of the clip, unique in the timeline. Optional: a random id is made when it is missing.",
).optional();

export const wireSceneClip = z.strictObject({
  id: clipIdInput,
  scene_id: idInput("The scene that the clip shows."),
  start_frame: frameInput("The frame of the output where the clip starts."),
  duration_frames: durationInput("The length of the clip."),
  scene_start_frame: frameInput(
    "The frame of the scene that the clip shows first. Default 0. Use it to cut the start of a scene.",
  ).optional(),
  transition: wireTransition.optional(),
});

export const wireTrack = z.discriminatedUnion("kind", [
  z.strictObject({
    id: idInput("The id of the track."),
    kind: z.literal("scene"),
    clips: z
      .array(wireSceneClip)
      .describe("Scene clips. They must not overlap."),
    off: z
      .boolean()
      .optional()
      .describe(
        "true switches the track off: the preview and the render skip it. Default false.",
      ),
    role: z
      .enum(trackRoles)
      .optional()
      .describe(
        "What the track holds above the scenes row: overlay for titles, logos, and pictures over the film, or captions for the words of the voice. Leave it out for the scenes row and other scene tracks.",
      ),
  }),
  z.strictObject({
    id: idInput("The id of the track."),
    kind: z.literal("audio"),
    clips: z
      .array(wireAudioClip)
      .describe("Audio clips. They must not overlap."),
    off: z
      .boolean()
      .optional()
      .describe(
        "true switches the track off: the preview and the render skip it. Default false.",
      ),
    duck_under: idInput(
      "The id of the voice track. The music of this track gets quieter while that track speaks. See set_ducking.",
    ).optional(),
    ducking: wireDucking
      .optional()
      .describe(
        "Only with duck_under: the depth, threshold, attack, and release of the ducking. See set_ducking.",
      ),
  }),
]);

export type WireSceneClip = z.infer<typeof wireSceneClip>;
export type WireTrack = z.infer<typeof wireTrack>;

export function sceneClipOf(options: {
  clip: WireSceneClip;
  framesPerSecond: number;
}) {
  const { clip } = options;
  return {
    id: clip.id ?? randomUUID(),
    sceneId: clip.scene_id,
    startFrame: clip.start_frame,
    durationFrames: clip.duration_frames,
    sceneStartFrame: clip.scene_start_frame ?? 0,
    ...storedTransitionOf({
      wire: clip.transition,
      framesPerSecond: options.framesPerSecond,
    }),
  };
}

export function trackOf(options: {
  track: WireTrack;
  framesPerSecond: number;
}): Track {
  const { track, framesPerSecond } = options;
  const switched = track.off === true ? { off: true } : {};
  return track.kind === "scene"
    ? {
        id: track.id,
        kind: "scene",
        clips: track.clips.map((clip) =>
          sceneClipOf({ clip, framesPerSecond }),
        ),
        ...switched,
        ...(track.role === undefined ? {} : { role: track.role }),
      }
    : {
        id: track.id,
        kind: "audio",
        clips: track.clips.map(audioClipOf),
        ...switched,
        ...(track.duck_under === undefined
          ? {}
          : { duckUnder: track.duck_under }),
        ...(track.duck_under === undefined || track.ducking === undefined
          ? {}
          : { ducking: duckingOfWire(track.ducking) }),
      };
}

export function lengthFramesOf(timeline: Timeline): number {
  return Math.max(
    0,
    ...timeline.tracks.flatMap((track) =>
      track.clips.map((clip) => clip.startFrame + clip.durationFrames),
    ),
  );
}

function wireTrackOf(track: Track) {
  return track.kind === "scene"
    ? {
        id: track.id,
        kind: track.kind,
        off: track.off === true,
        ...(track.role === undefined ? {} : { role: track.role }),
        clips: track.clips.map((clip) => ({
          id: clip.id,
          scene_id: clip.sceneId,
          start_frame: clip.startFrame,
          duration_frames: clip.durationFrames,
          scene_start_frame: clip.sceneStartFrame,
          ...wireTransitionOf(clip.transition),
        })),
      }
    : {
        id: track.id,
        kind: track.kind,
        off: track.off === true,
        ...(track.duckUnder === undefined
          ? {}
          : { duck_under: track.duckUnder }),
        ...(track.ducking === undefined
          ? {}
          : { ducking: wireDuckingOf(track.ducking) }),
        clips: track.clips.map(wireAudioClipOf),
      };
}

export function wireTimelineOf(timeline: Timeline) {
  return {
    output_id: timeline.outputId,
    length_frames: lengthFramesOf(timeline),
    tracks: timeline.tracks.map(wireTrackOf),
  };
}
