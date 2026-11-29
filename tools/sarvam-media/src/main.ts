#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createSarvamMediaServer } from "./createSarvamMediaServer.ts";

const server = createSarvamMediaServer({
  environment: process.env,
  sendRequest: (request) => fetch(request),
});
await server.connect(new StdioServerTransport());
