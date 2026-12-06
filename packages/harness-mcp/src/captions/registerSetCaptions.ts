import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { ProjectSnapshot } from "@yumekit/project";
import { z } from "zod";
import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { findOutput } from "../lookups.js";
import { failureResult } from "../results.js";
import {
  captionStyleInput,
  captionStyleProps,
  type CaptionStyleInput,
} from "./captionStyleInput.js";
import { planCaptions, voiceClipsOf } from "./captionsPlan.js";

const setCaptionsInput = {
  output_id: idInput("The id of the output."),
  asset_id: idInput(
    "The speech asset to caption. Default: each speech asset with word timings that the output plays.",
  ).optional(),
  style: captionStyleInput.optional(),
};

type SetCaptionsInput = z.infer<z.ZodObject<typeof setCaptionsInput>>;

const lookFonts = ["display", "body"];

function unknownFontFailure(options: {
  snapshot: ProjectSnapshot;
  style: CaptionStyleInput;
}): CallToolResult | undefined {
  const { font } = options.style;
  const families = (options.snapshot.project.fonts ?? []).map(
    (each) => each.family,
  );
  if (font === undefined || [...lookFonts, ...families].includes(font)) {
    return undefined;
  }
  return failureResult({
    kind: "font-not-found",
    message: `The project has no font "${font}".`,
    hint: `Use "display", "body", or a family of set_fonts: ${families.join(", ") || "none yet"}. To add a font, import it with import_asset (kind font) and call set_fonts.`,
  });
}

function setCaptions(options: {
  context: HarnessContext;
  input: SetCaptionsInput;
}): Promise<CallToolResult> | CallToolResult {
  const { context, input } = options;
  const snapshot = context.store.read();
  const output = findOutput({ snapshot, outputId: input.output_id });
  if (!output.ok) return failureResult(output.failure);
  const style = input.style ?? {};
  const fontFailure = unknownFontFailure({ snapshot, style });
  if (fontFailure !== undefined) return fontFailure;
  const voiceClips = voiceClipsOf({
    timeline: output.value.timeline,
    assets: snapshot.assets,
    assetId: input.asset_id,
  });
  if (voiceClips.length === 0) {
    return failureResult({
      kind: "no-voice-with-words",
      message: `The output "${input.output_id}" plays no ${input.asset_id === undefined ? "speech asset" : `clip of "${input.asset_id}"`} with word timings, so captions have no words to follow.`,
      hint: "Place the voice first (place_narration, set_timeline, or put_work). A voice needs word timings: generate_asset with capability speech, import_asset with speech.words_file, or align_words.",
    });
  }
  const plan = planCaptions({
    snapshot,
    timeline: output.value.timeline,
    voiceClips,
    style: captionStyleProps(style),
  });
  const assetIds = [...new Set(voiceClips.map((clip) => clip.assetId))];
  return applyEditsResult({
    store: context.store,
    edits: plan.edits,
    line: `Captions for ${assetIds.map((id) => `"${id}"`).join(", ")} on "${input.output_id}": ${String(plan.clipIds.length)} caption clip${plan.clipIds.length === 1 ? "" : "s"} on track "${plan.trackId}", one on each voice clip. Check them with contact_sheet and at_seconds at a few words. Where a caption covers the text of a scene, move the caption with style y or move the text of the scene.`,
    data: {
      output_id: input.output_id,
      asset_ids: assetIds,
      caption_scene_ids: plan.sceneIds,
      caption_clip_ids: plan.clipIds,
      track_id: plan.trackId,
    },
  });
}

export function registerSetCaptions(context: HarnessContext): void {
  context.tools.add({
    name: "set_captions",
    description:
      "Show the words of the voice as short captions on an output, with no scene code: a few words at a time, each caption on the words that it matches, with one highlighted word (the word that the voice says now, or each key word). Give a style: the font, the colors, a backing band, capital letters, the place, and the safe band at the top and the bottom that captions keep clear (default: the bottom 15% of a tall output, for the buttons of a phone app). It needs a voice with word timings on the output. It puts one caption clip on each voice clip, on the caption track, timed to the same frames, and replaces the captions of that voice on this output. Call it again to change the style; the style applies to each output that shows the captions of that voice. One undo removes it.",
    inputSchema: setCaptionsInput,
    run: ({ input }) => setCaptions({ context, input }),
  });
}
