#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createEpidemicMediaServer } from "./createEpidemicMediaServer.ts";

const server = createEpidemicMediaServer({
  environment: process.env,
  sendRequest: (request) => fetch(request),
});
await server.connect(new StdioServerTransport());
