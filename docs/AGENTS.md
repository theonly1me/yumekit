# Design documents

Start with the [design index](design/README.md). It links each decision to the document that owns it.

- When a decision changes, replace its description in the owning document. Search the older designs for the same rule and tool names.
- Link other documents to the owning section. Follow the rules for documents in the root `AGENTS.md`: the current design only, and open work in GitHub issues.
- Link to the Markdown passage when describing a role prompt or the story guide. Record runtime conditions in the design that owns the behavior.
- When an import changes, update the dependency table and run `pnpm lint` and `pnpm test`. The architecture tests compare the table with the import rules.
