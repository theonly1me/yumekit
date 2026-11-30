import { readKeyStates, type MediaServerEntry } from "@yumekit/tools";

export async function wireMediaServerOf(entry: MediaServerEntry) {
  const keys = entry.description?.keys ?? [];
  const states = await readKeyStates({
    variables: keys.map((key) => key.variable),
  });
  return {
    server: entry.server,
    capabilities: entry.capabilities,
    can_check_key: entry.canCheckKey,
    ...(entry.keyProblem === undefined
      ? {}
      : { key_problem: entry.keyProblem }),
    ...(entry.description === undefined
      ? {}
      : {
          label: entry.description.label,
          runs: entry.description.runs,
          models: entry.description.models,
        }),
    ...(entry.descriptionFailure === undefined
      ? {}
      : { description_failure: entry.descriptionFailure }),
    keys: keys.map((key) => {
      const source =
        states.find((state) => state.variable === key.variable)?.source ??
        "missing";
      return {
        variable: key.variable,
        label: key.label,
        get_key_url: key.get_key_url,
        steps:
          source === "gateway"
            ? [
                "Use the connected gateway. Check the stored provider key in the gateway if it rejects the request.",
              ]
            : key.steps,
        source,
      };
    }),
  };
}
