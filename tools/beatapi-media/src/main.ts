#!/usr/bin/env node
import { setTimeout } from "node:timers/promises";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createBeatApiMediaServer } from "./createBeatApiMediaServer.ts";

const server = createBeatApiMediaServer({
  environment: process.env,
  sendRequest: (request) => fetch(request),
  wait: ({ seconds, signal }) =>
    setTimeout(seconds * 1000, undefined, { signal }),
});
await server.connect(new StdioServerTransport());
