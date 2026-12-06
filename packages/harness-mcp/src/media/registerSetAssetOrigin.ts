import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { findAsset } from "../lookups.js";
import { failureResult } from "../results.js";
import { importOriginOf, originInput } from "./importAsset/importAssetInput.js";

export function registerSetAssetOrigin(context: HarnessContext): void {
  context.tools.add({
    name: "set_asset_origin",
    description:
      "Record where an imported file came from, for example the music track that the person gave you: the service, the title, the artists, the license, and the page. credits.md of the next export lists it. It replaces an origin that the asset has. The asset and its clips stay as they are.",
    inputSchema: {
      asset_id: idInput("The id of the imported asset."),
      origin: originInput,
    },
    run: ({ input: { asset_id, origin } }) => {
      const found = findAsset({
        snapshot: context.store.read(),
        assetId: asset_id,
      });
      if (!found.ok) return failureResult(found.failure);
      const { source } = found.value;
      const fileName =
        source.kind === "import" ? source.originalName : found.value.file;
      return applyEditsResult({
        store: context.store,
        edits: [
          {
            kind: "setAssetOrigin",
            assetId: asset_id,
            origin: importOriginOf({ origin, fileName }),
          },
        ],
        line: `The origin of "${asset_id}" is saved. credits.md of the next export lists it.`,
        data: { asset_id },
        hints: {
          "invalid-value":
            "Only an imported file has an origin. A picture, a voice, or music that a model made in yumekit needs no credit.",
        },
      });
    },
  });
}
