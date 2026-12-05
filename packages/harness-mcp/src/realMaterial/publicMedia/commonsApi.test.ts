import { describe, expect, it } from "vitest";
import { isFreeLicense, plainTextOf } from "./commonsApi.js";

describe("the text of a Commons file", () => {
  it("drops the hidden copy of an author name and keeps the visible one", () => {
    expect(
      plainTextOf(
        '<span lang="en">Anonymous</span><span style="display:none">Unknown author</span>',
      ),
    ).toBe("Anonymous");
    expect(
      plainTextOf(
        'Unknown author<span style="display: none;">Unknown author</span>',
      ),
    ).toBe("Unknown author");
    expect(plainTextOf('<a href="/wiki/User:Ann">Ann &amp; Lee</a>')).toBe(
      "Ann & Lee",
    );
  });

  it("takes public domain and CC0 as free, and a license with conditions as not free", () => {
    expect(isFreeLicense({ shortName: "Public domain", code: "pd" })).toBe(
      true,
    );
    expect(isFreeLicense({ shortName: "CC0", code: "cc0" })).toBe(true);
    expect(isFreeLicense({ shortName: "PD-old-70", code: "" })).toBe(true);
    expect(
      isFreeLicense({ shortName: "CC BY-SA 4.0", code: "cc-by-sa-4.0" }),
    ).toBe(false);
  });
});
