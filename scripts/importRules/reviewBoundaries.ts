export function reviewBoundaryError(options: {
  packageName: string;
  file: string;
  target: string;
}): string | undefined {
  if (options.packageName !== "@yumekit/harness-mcp") return undefined;
  const { file, target } = options;
  if (
    file.startsWith("src/critic/") &&
    target.startsWith("src/storyPlan/") &&
    target !== "src/storyPlan/reviewContext.js"
  ) {
    return "imports story-plan internals outside reviewContext";
  }
  if (
    file.startsWith("src/storyPlan/") &&
    target.startsWith("src/critic/") &&
    target !== "src/critic/reviewResult.js" &&
    target !== "src/critic/reviewSession.js"
  ) {
    return "imports critic internals outside reviewResult";
  }
  return undefined;
}
