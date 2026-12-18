import { describe, expect, it } from "vitest";
import { createFileLinkStore, isAllowedFileTicket } from "./fileLinks.js";

describe("createFileLinkStore", () => {
  it("issues scoped tickets that expire after their lifetime", () => {
    let now = 1_000;
    const store = createFileLinkStore({
      now: () => now,
      lifetimeMilliseconds: 5_000,
    });
    const issued = store.issue({ folder: "exports", fileName: "my film.mp4" });

    expect(issued.streamUrl).toBe(
      `/api/exports/my%20film.mp4?ticket=${encodeURIComponent(issued.ticket)}`,
    );
    expect(issued.downloadUrl).toBe(
      `/api/exports/my%20film.mp4?ticket=${encodeURIComponent(issued.ticket)}&download=1`,
    );
    expect(
      isAllowedFileTicket({
        fileLinks: store,
        method: "GET",
        segments: ["api", "exports", "my film.mp4"],
        query: new URLSearchParams({ ticket: issued.ticket }),
      }),
    ).toBe(true);
    expect(
      isAllowedFileTicket({
        fileLinks: store,
        method: "GET",
        segments: ["api", "exports", "other.mp4"],
        query: new URLSearchParams({ ticket: issued.ticket }),
      }),
    ).toBe(false);
    expect(
      isAllowedFileTicket({
        fileLinks: store,
        method: "POST",
        segments: ["api", "exports", "my film.mp4"],
        query: new URLSearchParams({ ticket: issued.ticket }),
      }),
    ).toBe(false);

    now = 6_000;
    expect(
      isAllowedFileTicket({
        fileLinks: store,
        method: "GET",
        segments: ["api", "exports", "my film.mp4"],
        query: new URLSearchParams({ ticket: issued.ticket }),
      }),
    ).toBe(false);
  });
});
