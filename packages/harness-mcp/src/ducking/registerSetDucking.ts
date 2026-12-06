import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Edit, Timeline, Track } from "@yumekit/project";
import { z } from "zod";
import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { failureResult } from "../results.js";
import { duckingOfWire, wireDuckingFields } from "../timeline/wireDucking.js";

const setDuckingInput = {
  track_id: idInput(
    "The id of the audio track to make quieter, usually the music.",
  ),
  under_track_id: idInput(
    "The id of the audio track that speaks, usually the voice. Leave it out to remove the ducking.",
  ).optional(),
  ...wireDuckingFields,
  output_ids: z
    .array(z.string())
    .min(1)
    .optional()
    .describe(
      "The outputs to change. Default: each output that has both tracks.",
    ),
};

type SetDuckingInput = z.infer<z.ZodObject<typeof setDuckingInput>>;

function isAudioTrack(options: {
  timeline: Timeline;
  trackId: string;
}): boolean {
  return options.timeline.tracks.some(
    (track) => track.id === options.trackId && track.kind === "audio",
  );
}

function duckedTrack(options: { track: Track; input: SetDuckingInput }): Track {
  const { track, input } = options;
  if (track.kind !== "audio") return track;
  const plain: Track = {
    id: track.id,
    kind: "audio",
    clips: track.clips,
    ...(track.off === undefined ? {} : { off: track.off }),
    ...(track.madeBy === undefined ? {} : { madeBy: track.madeBy }),
  };
  if (input.under_track_id === undefined) return plain;
  const ducking = duckingOfWire(input);
  return {
    ...plain,
    duckUnder: input.under_track_id,
    ...(Object.keys(ducking).length === 0 ? {} : { ducking }),
  };
}

function setDucking(options: {
  context: HarnessContext;
  input: SetDuckingInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  if (input.under_track_id === input.track_id) {
    return Promise.resolve(
      failureResult({
        kind: "invalid-value",
        message: "A track cannot duck under itself.",
        hint: "Give the id of the voice track as under_track_id.",
      }),
    );
  }
  const timelines = context.store
    .read()
    .timelines.filter(
      (timeline) =>
        (input.output_ids?.includes(timeline.outputId) ?? true) &&
        isAudioTrack({ timeline, trackId: input.track_id }) &&
        (input.under_track_id === undefined ||
          isAudioTrack({ timeline, trackId: input.under_track_id })),
    );
  if (timelines.length === 0) {
    return Promise.resolve(
      failureResult({
        kind: "not-found",
        message: `No output has the audio track "${input.track_id}"${input.under_track_id === undefined ? "" : ` and the audio track "${input.under_track_id}"`}.`,
        hint: "Call get_timeline to see the ids of the audio tracks.",
      }),
    );
  }
  const edits: Edit[] = timelines.map((timeline) => ({
    kind: "setTimeline",
    timeline: {
      ...timeline,
      tracks: timeline.tracks.map((track) =>
        track.id === input.track_id ? duckedTrack({ track, input }) : track,
      ),
    },
  }));
  const outputs = timelines.map((timeline) => timeline.outputId);
  return applyEditsResult({
    store: context.store,
    edits,
    line:
      input.under_track_id === undefined
        ? `The track "${input.track_id}" no longer ducks, in ${outputs.join(", ")}.`
        : `The track "${input.track_id}" gets quieter while "${input.under_track_id}" speaks, in ${outputs.join(", ")}.`,
    data: { output_ids: outputs },
  });
}

export function registerSetDucking(context: HarnessContext): void {
  context.tools.add({
    name: "set_ducking",
    description:
      "Make the music quieter while the voice speaks, and loud again between the lines (ducking). Give the audio track of the music as track_id and the audio track of the voice as under_track_id. While the voice is above threshold_db, the music goes down by up to depth_db, then comes back over release_ms. The default is a light duck. Each call sets every value: a value you leave out goes back to its default. The duck only shapes the music around the words: set the level of the music itself with the gain of its clips. render_video then reports the loudness of each track alone and how far the music dips under the voice, so you can check the mix. Leave out under_track_id to remove the ducking.",
    inputSchema: setDuckingInput,
    run: ({ input }) => setDucking({ context, input }),
  });
}
