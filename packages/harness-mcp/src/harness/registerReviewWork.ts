import type { HarnessContext } from "../context.js";
import { registerCheckMusic } from "../music/registerCheckMusic.js";
import { registerReviewClip } from "../storyPlan/registerReviewClip.js";
import { createCriticDesk } from "../critic/criticDesk.js";
import { registerCheckDesign } from "../critic/design/registerCheckDesign.js";
import type { AskCritic } from "../critic/criticTypes.js";
import { registerReviewPlan } from "../critic/plan/registerReviewPlan.js";
import { registerCriticTools } from "../critic/registerCriticTools.js";
import { registerReviewSeveral } from "../critic/registerReviewSeveral.js";
import { registerReviewStart } from "../critic/start/registerReviewStart.js";
import { registerReviewSheet } from "../critic/sheet/registerReviewSheet.js";

export function registerReviewWork(
  context: HarnessContext & { askCritic: AskCritic | undefined },
): void {
  const reviewContext = { ...context, critics: createCriticDesk() };
  registerReviewClip(reviewContext);
  registerReviewSheet(reviewContext);
  registerReviewPlan(reviewContext);
  registerReviewStart(reviewContext);
  registerReviewSeveral(reviewContext);
  registerCheckMusic(context);
  registerCheckDesign(context);
  if (context.askCritic !== undefined) registerCriticTools(reviewContext);
}
