import { mkdir, mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listVideoFiles } from "./listVideoFiles.js";

describe("listVideoFiles", () => {
  it("lists top-level video files from exports and renders newest first and skips chapters", async () => {
    const project = await mkdtemp(join(tmpdir(), "yumekit-videos-"));
    try {
      await mkdir(join(project, "exports"), { recursive: true });
      await mkdir(join(project, "renders", "chapters"), { recursive: true });
      const olderRender = join(project, "renders", "first.mp4");
      const newerExport = join(project, "exports", "final.mp4");
      const chapterCut = join(project, "renders", "chapters", "ch1-wide.mp4");
      const ignoredText = join(project, "renders", "credits.md");
      await writeFile(olderRender, "render-bytes");
      await writeFile(newerExport, "export-bytes-longer");
      await writeFile(chapterCut, "chapter");
      await writeFile(ignoredText, "# credits");
      await utimes(olderRender, new Date(10_000), new Date(10_000));
      await utimes(newerExport, new Date(20_000), new Date(20_000));

      const files = await listVideoFiles(project);

      expect(files.map((file) => `${file.folder}/${file.fileName}`)).toEqual([
        "exports/final.mp4",
        "renders/first.mp4",
      ]);
      expect(files[0]?.bytes).toBe(19);
      expect(files[1]?.bytes).toBe(12);
    } finally {
      await rm(project, { recursive: true, force: true });
    }
  });
});
