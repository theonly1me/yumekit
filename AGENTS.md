# Instructions for agents

These rules apply to each agent that works in this repository.

## Before you write code

1. Read `docs/design/README.md` and the design documents that cover your task.
2. The design decides interfaces, names, file formats, and package boundaries. If the design is wrong or has a gap, stop and report it. Do not choose a different design yourself.
3. Check each library version and interface in its current documents. Do not use memory for a version or an interface.

## Find the owner

Read the nearest AGENTS.md for the layer and package. Each CLAUDE.md imports the instructions next to it.
Edit film guidance under `skills/`. Add a delivery entry there to reach an existing role or tool.
Change a product decision in its owning package. Exercise each public writer that uses that decision.
For a new package edge, update the dependency table, manifest, and public interface together.
When a decision changes, replace its old rule in the design and link other guides to the current owner.
Link to a skill passage wherever a design document describes its wording.

## Code rules

- Strict TypeScript. No `any`, no non-null `!`, and no `as` cast. `as const` is permitted.
- A function with two or more arguments takes one options object. A callback that must take two arguments, such as in `sort` or `reduce`, uses `(...[first, second]) =>`.
- Use full words for names: `statement`, not `stmt`. Abbreviate only what the code base already abbreviates, such as `id` and `url`.
- Keep each file under 200 lines, tests included. Plan a folder with an `index.ts` before a file grows past the limit.
- Write no comments. Use a clear name, a named function, a type, or a test.
- Never disable a lint rule with `eslint-disable`.
- An expected failure is a return value with a `kind`. Throw a plain `Error` only for a defect.
- Never ignore a promise. Await it, or handle its failure.
- Put a file next to the code it belongs to. Name a folder for its meaning, not for the form of its files. Put each test next to the file it covers.
- A package uses another package only through its package name and its public interface.
- Follow the dependency table in `docs/design/01-architecture.md`.

## Keep the code small

- Before you write a helper, search the package for one that does the same thing. Use it, or move both callers to one helper.
- Export a name only when another file imports it.
- When a change removes the last use of a function, a type, or a constant, delete it in the same change.
- Never copy a file or a helper from one package to another. If two packages need the same code, propose one owner in the design first.
- Define a format that two packages exchange once, in the package that owns it. The other package imports it through the public interface.

## Dependencies

- Never add `gsap`, a HyperFrames package, or a Remotion package.
- A new dependency must have an MIT, BSD, ISC, Apache-2.0, or MPL-2.0 license. A font may use the SIL Open Font License. Ask the owner about any other license.
- Add a dependency only to the package that uses it.

## Tests

- Test through the public interface of a package.
- Each test names the behavior it protects, and fails without the code it covers.
- Get an expected value from an independent source, such as a formula or a value computed by hand.
- Replace a dependency only at an outside boundary: the network, a paid service, or another program.
- Tests use no paid service. The prompt smoke workflow may call the configured text model for synthetic cases within its cost and call limits.
- A unit test runs in the test process. A test that starts another program, or a server of yumekit, is an end-to-end test: its file name ends in `.e2e.test.ts`. CI runs no end-to-end test.

## Use what you build

Before you open a pull request, use your change in the way a user would:

- Use the free `tools/sample-media` server. A check never calls a paid API.
- Keep renders small: scale 0.25, and 90 frames or fewer.
- Use the public interface: the command line, an MCP client, or the editor in a browser.
- Look at the result. Open the picture or the video. A check that only reads an exit code is not a use of the change.
- Put 1 to 3 pictures in the pull request, each with one line that says what it shows.

Keep the prototype (`apps/prototype/studio`) and the editor (`apps/editor`) the same. A pull request that changes what a person sees in the editor changes the prototype too. When the two differ, the editor is the reference.

## Documents

- A design document says how yumekit works now and why: its interfaces, formats, rules, and the reason for each. Write it as the owner of the design would.
- Write no plan, status, work package, checklist of what is done, run report, timing of one run, date of a lookup or a decision, or quote of who asked for what. Give the reason, not the history.
- When a decision changes, rewrite its section to state the new decision, and delete the old one. Do not add a note that one text replaces another.
- A README says what a package or a tool is and how to use it. It has no status line such as "not tested yet".
- Put the evidence of a change in its pull request: test results, screenshots, and measurements.

## Text

- Write short sentences in the active voice. Put one idea in each sentence.
- Use the same word for the same thing. The word list is in `docs/design/README.md`.
- Never use an em dash or an en dash. Use a comma, a period, or parentheses. Write "2 to 5" for a range.
- Do not use words such as robust, seamless, or leverage.

## Git and pull requests

1. Run `git status` before `git add` and before `git commit`.
2. Work on a branch. Never commit to `main`.
3. Write each commit message as one line: `type(scope): subject`. Add no body, no trailer, and no attribution.
4. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, and `pnpm build` before each push.
5. Open one pull request for one change. Use the pull request template. Add no attribution line.
6. Use a pull request title in the same format as a commit message. The title becomes the commit on `main`.
7. Watch CI after each push until it is green. A red check on your pull request is your job.
8. Each pull request merges as one squash commit. The repository permits no other merge method.
9. Never commit a secret, an API key, or a file from outside the repository.
