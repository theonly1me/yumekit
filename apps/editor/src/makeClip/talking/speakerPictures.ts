import { sameAspectRatio } from "@yumekit/project/platforms";
import type { Asset, Snapshot } from "../../engine/snapshot.js";
import type { ShapeOutputs } from "../clipOutputs.js";
import type { Speaker } from "./talkingFacts.js";

export function speakerPictures(options: {
  speaker: Speaker | undefined;
  groups: ShapeOutputs[];
  snapshot: Snapshot;
}) {
  const { speaker, snapshot } = options;
  if (speaker === undefined) return [];
  const member = snapshot.bible.cast.find(
    (entry) => `cast:${entry.id}` === speaker.key,
  );
  const ids = member?.referenceAssetIds ?? [speaker.assetId];
  const candidates = ids
    .map((id) => snapshot.assets.find((asset) => asset.id === id))
    .filter((asset): asset is Asset => asset?.kind === speaker.kind);
  return options.groups.map((outputs) => ({
    outputs,
    picture: candidates.find(
      ({ widthPixels, heightPixels }) =>
        widthPixels !== undefined &&
        heightPixels !== undefined &&
        sameAspectRatio({
          first: { widthPixels, heightPixels },
          second: outputs[0],
        }),
    ),
  }));
}
