import { createServer, get } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createPreviewEvents } from "./previewEvents.js";

function isAddressInfo(address: unknown): address is AddressInfo {
  return typeof address === "object" && address !== null && "port" in address;
}

describe("previewEvents", () => {
  it("writes an initial SSE comment immediately so reverse proxies flush headers", async () => {
    const events = createPreviewEvents();
    const server = createServer((...[request, response]) => {
      if (request.url === "/events") {
        events.connect(response);
        return;
      }
      response.writeHead(404).end();
    });
    await new Promise<void>((resolve) => {
      server.listen({ host: "127.0.0.1", port: 0 }, () => {
        resolve();
      });
    });
    const address = server.address();
    if (!isAddressInfo(address)) throw new Error("server has no port");
    try {
      const chunks = await new Promise<string[]>((...[resolve, reject]) => {
        const received: string[] = [];
        const request = get(
          `http://127.0.0.1:${String(address.port)}/events`,
          (response) => {
            response.setEncoding("utf8");
            response.on("data", (chunk: string) => {
              received.push(chunk);
              if (received.length === 1) {
                events.sendRefresh(2);
              } else {
                request.destroy();
                resolve(received);
              }
            });
            response.on("error", reject);
          },
        );
        request.on("error", reject);
      });

      expect(chunks[0]).toBe(": connected\n\n");
      expect(chunks[1]).toBe("data: 2\n\n");
    } finally {
      events.close();
      await new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => {
          resolve();
        });
      });
    }
  });
});
