import type { Shot, StoryPlan } from "../format/storyPlan.js";
import type { ProjectState } from "../format/state.js";
import { succeed } from "../outcome.js";
import type { EditOfKind } from "./edit.js";
import { problem, type EditResult } from "./editFailure.js";

function withPlan(options: {
  state: ProjectState;
  storyPlan: StoryPlan;
}): ProjectState {
  const { state, storyPlan } = options;
  return { ...state, bible: { ...state.bible, storyPlan } };
}

function noPlan(): EditResult {
  return problem({
    kind: "not-found",
    message: "The project has no story plan.",
  });
}

function changedShot(options: {
  state: ProjectState;
  shotId: string;
  change: (shot: Shot) => Shot;
}): EditResult {
  const { state, shotId } = options;
  const plan = state.bible.storyPlan;
  if (plan === undefined) return noPlan();
  if (!plan.shots.some((shot) => shot.id === shotId)) {
    return problem({
      kind: "not-found",
      message: `The plan has no shot ${shotId}.`,
    });
  }
  return succeed(
    withPlan({
      state,
      storyPlan: {
        ...plan,
        shots: plan.shots.map((shot) =>
          shot.id === shotId ? options.change(shot) : shot,
        ),
      },
    }),
  );
}

export function setChapterText(options: {
  state: ProjectState;
  edit: EditOfKind<"setChapterText">;
}): EditResult {
  const { state, edit } = options;
  const plan = state.bible.storyPlan;
  if (plan === undefined) return noPlan();
  const chapters = plan.chapters ?? [];
  if (!chapters.some((chapter) => chapter.id === edit.chapterId)) {
    return problem({
      kind: "not-found",
      message: `The plan has no chapter ${edit.chapterId}.`,
    });
  }
  return succeed(
    withPlan({
      state,
      storyPlan: {
        ...plan,
        chapters: chapters.map((chapter) => {
          if (chapter.id !== edit.chapterId) return chapter;
          const rest = { ...chapter };
          delete rest.paragraphs;
          return edit.paragraphs.length === 0
            ? rest
            : { ...rest, paragraphs: edit.paragraphs };
        }),
      },
    }),
  );
}

export function renameShot(options: {
  state: ProjectState;
  edit: EditOfKind<"renameShot">;
}): EditResult {
  const { state, edit } = options;
  return changedShot({
    state,
    shotId: edit.shotId,
    change: (shot) => ({ ...shot, name: edit.name }),
  });
}

function withChoice<Value extends string>(options: {
  current: Value | undefined;
  wanted: Value | null | undefined;
}): { value?: Value } {
  const value = options.wanted === undefined ? options.current : options.wanted;
  return value === null || value === undefined ? {} : { value };
}

export function setShotLook(options: {
  state: ProjectState;
  edit: EditOfKind<"setShotLook">;
}): EditResult {
  const { state, edit } = options;
  return changedShot({
    state,
    shotId: edit.shotId,
    change: (shot) => {
      const camera = { ...shot.camera };
      delete camera.light;
      delete camera.color;
      const light = withChoice({
        current: shot.camera.light,
        wanted: edit.light,
      });
      const color = withChoice({
        current: shot.camera.color,
        wanted: edit.color,
      });
      return {
        ...shot,
        camera: {
          ...camera,
          ...(light.value === undefined ? {} : { light: light.value }),
          ...(color.value === undefined ? {} : { color: color.value }),
        },
      };
    },
  });
}

export function setShotLock(options: {
  state: ProjectState;
  edit: EditOfKind<"setShotLock">;
}): EditResult {
  const { state, edit } = options;
  return changedShot({
    state,
    shotId: edit.shotId,
    change: (shot) => {
      const rest = { ...shot };
      delete rest.locked;
      return edit.locked ? { ...rest, locked: true } : rest;
    },
  });
}

export function setAssetLabel(options: {
  state: ProjectState;
  edit: EditOfKind<"setAssetLabel">;
}): EditResult {
  const { state, edit } = options;
  if (!state.assets.some((asset) => asset.id === edit.assetId)) {
    return problem({
      kind: "not-found",
      message: `The project has no asset ${edit.assetId}.`,
    });
  }
  return succeed({
    ...state,
    assets: state.assets.map((asset) =>
      asset.id === edit.assetId ? { ...asset, label: edit.label } : asset,
    ),
  });
}

export function setAssetDiscarded(options: {
  state: ProjectState;
  edit: EditOfKind<"setAssetDiscarded">;
}): EditResult {
  const { state, edit } = options;
  if (!state.assets.some((asset) => asset.id === edit.assetId)) {
    return problem({
      kind: "not-found",
      message: `The project has no asset ${edit.assetId}.`,
    });
  }
  return succeed({
    ...state,
    assets: state.assets.map((asset) => {
      if (asset.id !== edit.assetId) return asset;
      const kept = { ...asset };
      delete kept.discarded;
      return edit.discarded ? { ...kept, discarded: true } : kept;
    }),
  });
}
