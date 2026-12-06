import type { JsonObject, ProjectSnapshot, Scene } from "@yumekit/project";
import type { HarnessFailure, Outcome } from "../../results.js";
import type { WorkScene } from "../putWorkInput.js";
import type {
  CodeEdit,
  EditScenesInput,
  PropChange,
} from "./editScenesInput.js";

export interface EditedWork {
  sharedCode: { name: string; code: string }[];
  scenes: WorkScene[];
}

interface Drafts {
  code: Map<string, string>;
  shared: Map<string, string>;
  props: Map<string, JsonObject>;
}

function countOf(options: { text: string; part: string }): number {
  return options.text.split(options.part).length - 1;
}

function editFailureOf(options: {
  edit: CodeEdit;
  index: number;
  place: string;
  count: number;
}): HarnessFailure | undefined {
  const { edit, index, place, count } = options;
  if (count === 0) {
    return {
      kind: "edit-text-not-found",
      message: `Edit ${String(index)}: the code of ${place} does not contain old_text.`,
      hint: "Read the code with get_scene or get_work, and copy old_text exactly, with its spaces and line breaks. Nothing of this call is saved.",
    };
  }
  if (count > 1 && edit.replace_all !== true) {
    return {
      kind: "edit-text-not-unique",
      message: `Edit ${String(index)}: old_text occurs ${String(count)} times in the code of ${place}.`,
      hint: "Give a longer old_text that occurs once, or replace_all true to change every place. Nothing of this call is saved.",
    };
  }
  return undefined;
}

function applyCodeEdit(options: {
  edit: CodeEdit;
  index: number;
  snapshot: ProjectSnapshot;
  drafts: Drafts;
}): HarnessFailure | undefined {
  const { edit, index, snapshot, drafts } = options;
  const { scene_id: sceneId, shared_name: sharedName } = edit;
  if ((sceneId === undefined) === (sharedName === undefined)) {
    return {
      kind: "edit-target-missing",
      message: `Edit ${String(index)} needs exactly one of scene_id and shared_name.`,
      hint: "Give scene_id for a custom scene, or shared_name for a shared module.",
    };
  }
  const drafted = sceneId === undefined ? drafts.shared : drafts.code;
  const key = sceneId ?? sharedName ?? "";
  const stored =
    sceneId === undefined ? snapshot.sharedCode[key] : snapshot.sceneCode[key];
  const code = drafted.get(key) ?? stored;
  const place =
    sceneId === undefined ? `shared module "${key}"` : `scene "${key}"`;
  if (code === undefined) {
    return {
      kind: "not-found",
      message: `Edit ${String(index)}: the project has no custom ${place}.`,
      hint: "Call get_project for the scenes, or get_work for the shared modules. A kit scene has no code: change its props with prop_changes.",
    };
  }
  const count = countOf({ text: code, part: edit.old_text });
  const failure = editFailureOf({ edit, index, place, count });
  if (failure !== undefined) return failure;
  drafted.set(key, code.split(edit.old_text).join(edit.new_text));
  return undefined;
}

function applyPropChange(options: {
  change: PropChange;
  scenes: Scene[];
  drafts: Drafts;
}): HarnessFailure | undefined {
  const { change, drafts } = options;
  const scene = options.scenes.find(
    (candidate) => candidate.id === change.scene_id,
  );
  if (scene === undefined) {
    return {
      kind: "not-found",
      message: `The project has no scene "${change.scene_id}".`,
      hint: "Call get_project for the ids of the scenes.",
    };
  }
  const removed = new Set(change.remove ?? []);
  const props = Object.fromEntries(
    Object.entries({
      ...(drafts.props.get(scene.id) ?? scene.source.props),
      ...change.set,
    }).filter(([name]) => !removed.has(name)),
  );
  drafts.props.set(scene.id, props);
  return undefined;
}

function workSceneOf(options: {
  scene: Scene;
  drafts: Drafts;
  snapshot: ProjectSnapshot;
}): WorkScene {
  const { scene, drafts } = options;
  const common = {
    scene_id: scene.id,
    title: scene.title,
    notes: scene.notes,
    props: drafts.props.get(scene.id) ?? scene.source.props,
  };
  return scene.source.kind === "kit"
    ? { ...common, kit_component: scene.source.component }
    : {
        ...common,
        code: drafts.code.get(scene.id) ?? options.snapshot.sceneCode[scene.id],
      };
}

export function editedWorkOf(options: {
  input: EditScenesInput;
  snapshot: ProjectSnapshot;
}): Outcome<EditedWork, HarnessFailure> {
  const { input, snapshot } = options;
  const drafts: Drafts = {
    code: new Map(),
    shared: new Map(),
    props: new Map(),
  };
  for (const [index, edit] of (input.code_edits ?? []).entries()) {
    const failure = applyCodeEdit({ edit, index, snapshot, drafts });
    if (failure !== undefined) return { ok: false, failure };
  }
  for (const change of input.prop_changes ?? []) {
    const failure = applyPropChange({
      change,
      scenes: snapshot.scenes,
      drafts,
    });
    if (failure !== undefined) return { ok: false, failure };
  }
  const changedIds = new Set([...drafts.code.keys(), ...drafts.props.keys()]);
  return {
    ok: true,
    value: {
      sharedCode: [...drafts.shared].map(([name, code]) => ({ name, code })),
      scenes: snapshot.scenes
        .filter((scene) => changedIds.has(scene.id))
        .map((scene) => workSceneOf({ scene, drafts, snapshot })),
    },
  };
}
