import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { frameInput, idInput } from "../inputs.js";

export function registerSplitClip(context: HarnessContext): void {
  context.tools.add({
    name: "split_clip",
    description:
      "Cut one clip of a timeline in two at a frame. The first part keeps the clip id. The second part gets new_clip_id, starts at at_frame, and starts later inside its scene or audio by the same frames. Both parts keep the crop and the gain.",
    inputSchema: {
      output_id: idInput("The id of the output."),
      clip_id: idInput("The id of the clip from get_timeline."),
      at_frame: frameInput(
        "The frame of the timeline where the second part starts. It must be inside the clip, after its first frame.",
      ),
      new_clip_id: idInput("The id of the second part."),
    },
    run: ({ input }) =>
      applyEditsResult({
        store: context.store,
        edits: [
          {
            kind: "splitClip",
            outputId: input.output_id,
            clipId: input.clip_id,
            atFrame: input.at_frame,
            newClipId: input.new_clip_id,
          },
        ],
        line: `Clip "${input.clip_id}" is cut in two at frame ${String(input.at_frame)}. The second part is "${input.new_clip_id}".`,
      }),
  });
}
