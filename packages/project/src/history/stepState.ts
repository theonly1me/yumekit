import { filesSource } from "../folder/fileSources.js";
import { readState } from "../folder/readState.js";
import type { ProjectState } from "../format/state.js";
import { readStep } from "./history.js";

export async function stateOfStep(options: {
  folder: string;
  stepId: string;
}): Promise<ProjectState> {
  const stepState = await readState(filesSource(await readStep(options)));
  if (!stepState.ok) {
    throw new Error(
      `The undo step ${options.stepId} is not a valid project: ${stepState.failure.message}`,
    );
  }
  return stepState.value;
}
