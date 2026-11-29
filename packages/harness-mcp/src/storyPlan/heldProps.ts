import type { StoryPlan } from "@yumekit/project";

export function heldPropsOf(options: {
  plan: StoryPlan | undefined;
  personId: string;
}): string[] {
  const held = (options.plan?.shots ?? []).flatMap((shot) =>
    [shot.startState, shot.endState].flatMap((state) =>
      typeof state === "string"
        ? []
        : state.flatMap((entry) =>
            entry.heldBy?.castId === options.personId ? [entry.castId] : [],
          ),
    ),
  );
  return [...new Set(held)];
}
