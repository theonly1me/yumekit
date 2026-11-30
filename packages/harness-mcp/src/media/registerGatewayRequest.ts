import {
  gatewayRequestSchema,
  requestGateway,
  type ConfirmGatewayRequest,
} from "@yumekit/tools";
import type { HarnessContext } from "../context.js";
import { failureResult, successResult } from "../results.js";

export function registerGatewayRequest(
  context: HarnessContext & { confirm: ConfirmGatewayRequest },
) {
  context.tools.add({
    name: "request_gateway",
    description:
      "Send a native API request through the connected Cloudflare gateway using its stored provider key. Use a provider slug, API path, optional key alias, and JSON body. Use anthropic with v1/messages for Claude. Prefer the film media tools for generating assets. Each request asks the person to approve its unknown price. Binary responses use base64.",
    inputSchema: gatewayRequestSchema.shape,
    run: async ({ input }) => {
      const result = await requestGateway({
        request: input,
        confirm: context.confirm,
      });
      return result.ok
        ? successResult({
            line: "The gateway returned " + result.value.contentType + ".",
            data: result.value,
          })
        : failureResult({
            kind: "gateway-request-failed",
            message: result.failure,
            hint: "Report the gateway result to the person.",
          });
    },
  });
}
