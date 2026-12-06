import type { ProjectState } from "../format/state.js";
import { succeed } from "../outcome.js";
import type { EditOfKind } from "./edit.js";
import { problem, type EditResult } from "./editFailure.js";

export function setAssetOrigin(options: {
  state: ProjectState;
  edit: EditOfKind<"setAssetOrigin">;
}): EditResult {
  const { state, edit } = options;
  const asset = state.assets.find((candidate) => candidate.id === edit.assetId);
  if (asset === undefined) {
    return problem({
      kind: "not-found",
      message: `The asset "${edit.assetId}" does not exist.`,
    });
  }
  if (asset.source.kind !== "import") {
    return problem({
      kind: "invalid-value",
      message: `The asset "${asset.id}" was made in yumekit, so it has no origin outside. Only an imported file has an origin.`,
    });
  }
  const source = { ...asset.source, origin: edit.origin };
  return succeed({
    ...state,
    assets: state.assets.map((candidate) =>
      candidate === asset ? { ...asset, source } : candidate,
    ),
  });
}
