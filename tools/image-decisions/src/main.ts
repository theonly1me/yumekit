#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { providerName } from "./providers.ts";
import { createDecisionServer } from "./server.ts";

const provider = providerName.parse(process.argv[2] ?? "openai");
const server = createDecisionServer({
  provider,
  environment: process.env,
  send: (request) => fetch(request),
});
await server.connect(new StdioServerTransport());
