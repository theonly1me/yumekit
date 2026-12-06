import { describe, expect, it } from "vitest";
import { brokenSkillLinksOf, isShippedSkillFile } from "./skillLinks.ts";

describe("the links of the shipped skill", () => {
  it("accepts a link to a guide in the package and a web link", () => {
    expect(
      brokenSkillLinksOf({
        paths: [
          "package/skills/yumekit/SKILL.md",
          "package/skills/yumekit/references/audio-mix.md",
        ],
        files: [
          {
            path: "package/skills/yumekit/SKILL.md",
            text: "[mix](references/audio-mix.md#the-music) and [site](https://nodejs.org)",
          },
        ],
      }),
    ).toEqual([]);
  });

  it("names a link to a guide that the package lacks, also from a guide", () => {
    expect(
      brokenSkillLinksOf({
        paths: ["package/skills/yumekit/references/story-film.md"],
        files: [
          {
            path: "package/skills/yumekit/SKILL.md",
            text: "[short](references/explainer-short.md)",
          },
          {
            path: "package/skills/yumekit/references/story-film.md",
            text: "[cast](recurring-characters.md)",
          },
        ],
      }),
    ).toEqual([
      "package/skills/yumekit/SKILL.md links to references/explainer-short.md, which the package does not have.",
      "package/skills/yumekit/references/story-film.md links to recurring-characters.md, which the package does not have.",
    ]);
  });

  it("ships the skill and its guides, not the delivery list", () => {
    expect(
      ["SKILL.md", "references/audio-mix.md", "delivery.json"].map(
        isShippedSkillFile,
      ),
    ).toEqual([true, true, false]);
  });
});
