# Design documents

Start with the [design index](design/README.md). It links each decision to the document that owns it.

- When a decision changes, replace its description in the owning document. Search the older designs for the same rule and tool names.
- Link other documents to the owning section. Keep dated observations and identify the version or run that produced them.
- Link to the Markdown passage when describing a role prompt or the story guide. Record runtime conditions in the design that owns the behavior.
- When an import changes, update the dependency table and run `pnpm lint` and `pnpm test`. The architecture tests compare the table with the import rules.
