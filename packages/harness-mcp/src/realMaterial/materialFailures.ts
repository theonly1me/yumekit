import type { MaterialFailure } from "@yumekit/render";
import type { HarnessFailure } from "../results.js";

export function materialFailureOf(failure: MaterialFailure): HarnessFailure {
  return {
    kind: failure.kind,
    message: failure.message,
    hint:
      failure.hint ?? "Tell the person what failed, and use other material.",
  };
}
