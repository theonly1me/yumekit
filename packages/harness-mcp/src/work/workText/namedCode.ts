import type { ProjectSnapshot, Scene } from "@yumekit/project";
import { sceneText, sharedModuleText } from "./codeText.js";

export interface NamedCode {
  blocks: string[];
  leftOut: string[];
  sharedLeftOut: string[];
}

interface Part {
  name: string;
  full: string;
  outline: string;
}

function fill(options: {
  parts: Part[];
  budget: number;
  firstInFull: boolean;
}): {
  blocks: string[];
  leftOut: string[];
  left: number;
} {
  let left = options.budget;
  const leftOut: string[] = [];
  const blocks = options.parts.map((...[part, index]) => {
    const alwaysFull = options.firstInFull && index === 0;
    if (part.full.length + 1 <= left || alwaysFull) {
      left -= part.full.length + 1;
      return part.full;
    }
    leftOut.push(part.name);
    left -= part.outline.length + 1;
    return part.outline;
  });
  return { blocks, leftOut, left };
}

function scenePart(options: { snapshot: ProjectSnapshot; scene: Scene }): Part {
  const { scene } = options;
  const code = options.snapshot.sceneCode[scene.id];
  return {
    name: scene.id,
    full: sceneText({ scene, code, detail: "code" }),
    outline: sceneText({ scene, code, detail: "outline" }),
  };
}

export function namedCodeOf(options: {
  snapshot: ProjectSnapshot;
  sceneIds: readonly string[];
  sharedNames: readonly string[] | undefined;
  budget: number;
}): NamedCode {
  const { snapshot, sharedNames } = options;
  const scenes = fill({
    parts: options.sceneIds.flatMap((sceneId) => {
      const scene = snapshot.scenes.find((each) => each.id === sceneId);
      return scene === undefined ? [] : [scenePart({ snapshot, scene })];
    }),
    budget: options.budget,
    firstInFull: true,
  });
  const shared = fill({
    parts: Object.entries(snapshot.sharedCode)
      .filter(
        ([name]) => sharedNames === undefined || sharedNames.includes(name),
      )
      .map(([name, code]) => ({
        name,
        full: sharedModuleText({ name, code, detail: "code" }),
        outline: sharedModuleText({ name, code, detail: "outline" }),
      })),
    budget: scenes.left,
    firstInFull: scenes.blocks.length === 0,
  });
  return {
    blocks: [
      [
        "## Scenes",
        ...(scenes.blocks.length === 0 ? ["None named."] : scenes.blocks),
      ].join("\n"),
      [
        "## Shared code",
        ...(shared.blocks.length === 0 ? ["None named."] : shared.blocks),
      ].join("\n"),
    ],
    leftOut: scenes.leftOut,
    sharedLeftOut: shared.leftOut,
  };
}
