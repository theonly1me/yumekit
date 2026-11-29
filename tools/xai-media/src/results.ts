import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { keyVariable } from "./catalog.ts";

export type Outcome<Value, Failure> =
  { ok: true; value: Value } | { ok: false; failure: Failure };

export type FailureKind = "usage-limit-reached" | "service-quota";

export const missingKeyMessage = `Add ${keyVariable} in Settings or run yumekit keys set ${keyVariable}.`;

export function successResult(
  structuredContent: Record<string, unknown>,
): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent) }],
    structuredContent,
  };
}

export function failureResult(options: {
  message: string;
  kind?: FailureKind;
}): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: options.message }],
    ...(options.kind === undefined
      ? {}
      : {
          _meta: { "yumekit/failure": options.kind },
        }),
  };
}
