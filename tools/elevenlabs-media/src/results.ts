import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { keyVariable } from "./catalog.ts";

export type Outcome<Value, Failure> =
  { ok: true; value: Value } | { ok: false; failure: Failure };

export const missingKeyMessage = `Add ${keyVariable} in Settings or run yumekit keys set ${keyVariable}.`;

export function successResult(
  structuredContent: Record<string, unknown>,
): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent) }],
    structuredContent,
  };
}

export function errorResult(options: {
  message: string;
  usageLimitReached?: boolean;
}): CallToolResult {
  return {
    content: [{ type: "text", text: options.message }],
    isError: true,
    ...(options.usageLimitReached
      ? { _meta: { "yumekit/failure": "usage-limit-reached" } }
      : {}),
  };
}
