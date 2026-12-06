import { dirname, join, normalize } from "node:path";

export const shippedSkillFolder = "skills/yumekit";

const relativeLink = /\]\((?!https?:|mailto:|#)([^)\s#]+)(?:#[^)]*)?\)/g;

export function isShippedSkillFile(path: string): boolean {
  return path === "SKILL.md" || /^references\/[^/]+\.md$/.test(path);
}

export function brokenSkillLinksOf(options: {
  files: { path: string; text: string }[];
  paths: string[];
}): string[] {
  const present = new Set(options.paths.map((path) => normalize(path)));
  return options.files.flatMap(({ path, text }) =>
    [...text.matchAll(relativeLink)].flatMap(([, target]) => {
      if (target === undefined) return [];
      const resolved = normalize(join(dirname(path), target));
      return present.has(resolved)
        ? []
        : [`${path} links to ${target}, which the package does not have.`];
    }),
  );
}
