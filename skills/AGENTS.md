# Authoring skills

Create `skills/<name>/SKILL.md` with a name, description, and workflow. Put optional passages under `references/`.

To deliver passages at runtime, add a `delivery.json` in the same directory. Map a reader to an ordered list of Markdown files.

The readers are `lead`, `helper`, `critic`, `guide`, and `mcp`. Several readers can use one passage. A setup-only skill needs no delivery entry.

For example, `{"critic":["SKILL.md"],"guide":["SKILL.md"]}` delivers the body to the critic and the story guide.

The build reads `yumekit` first, then other skills in directory-name order. It excludes the front matter of `SKILL.md`.

Run `pnpm run build-skills` after a content change. Change tool behavior only in the package that owns the operation.
