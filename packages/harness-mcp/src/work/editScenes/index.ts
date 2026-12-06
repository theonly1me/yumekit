import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Edit } from "@yumekit/project";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { failureResult } from "../../results.js";
import { checkWork, workFailureOf } from "../checkWork.js";
import { sceneEditOf } from "../registerPutWork.js";
import { editedWorkOf } from "./editedWork.js";
import { editScenesInput, type EditScenesInput } from "./editScenesInput.js";

async function editScenes(options: {
  context: HarnessContext;
  input: EditScenesInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const snapshot = context.store.read();
  const edited = editedWorkOf({ input, snapshot });
  if (!edited.ok) return failureResult(edited.failure);
  const { sharedCode, scenes } = edited.value;
  if (sharedCode.length + scenes.length === 0) {
    return failureResult({
      kind: "work-empty",
      message: "edit_scenes got no code edit and no prop change.",
      hint: "Give code_edits, prop_changes, or both.",
    });
  }
  const checked = await checkWork({
    input: { shared_code: sharedCode, scenes },
    snapshot,
  });
  if (checked.failures.length > 0) {
    return failureResult(
      workFailureOf({ failures: checked.failures, toolName: "edit_scenes" }),
    );
  }
  const edits: Edit[] = [
    ...sharedCode.map((module): Edit => ({ kind: "putSharedCode", ...module })),
    ...scenes.map(sceneEditOf),
  ];
  const sceneIds = scenes.map((scene) => scene.scene_id);
  const sharedNames = sharedCode.map((module) => module.name);
  return applyEditsResult({
    store: context.store,
    edits,
    line: `Changed ${String(sceneIds.length)} scenes and ${String(sharedNames.length)} shared modules as one change. Each scene that uses a changed module passed its check again. One undo removes the change.`,
    data: { scene_ids: sceneIds, shared_code: sharedNames },
  });
}

export function registerEditScenes(context: HarnessContext): void {
  context.tools.add({
    name: "edit_scenes",
    description:
      "Change part of the code or the props of scenes and shared modules, without sending the whole code. Each code edit replaces old_text with new_text, as an editor does, and old_text must occur once unless replace_all is true. One call can change many scenes, for example the same fix in nine scenes. The harness checks each changed scene, and each scene that imports a changed module, and changes nothing when one check fails. One undo removes the whole call. Read the code first with get_scene.",
    inputSchema: editScenesInput,
    run: ({ input }) => editScenes({ context, input }),
  });
}
