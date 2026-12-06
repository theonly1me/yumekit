# 14. Install and release

The npm package installs the command, editor, engine, and bundled media servers together.

## Decisions

| Id  | Decision                                                                                                                                                                                                      | Why                                                                                                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| N1  | One npm package with the name `yumekit`. No `@yumekit/*` package is published                                                                                                                                 | One install and one version                                                                                                                                                                                                                                  |
| N2  | The package holds the command, the engine, the built editor, the harness, the renderer, the scene kit, and the bundled media servers                                                                          | A person needs nothing more to make a video                                                                                                                                                                                                                  |
| N3  | The workspace packages stay private. A build step makes the folder that is published                                                                                                                          | The repository keeps its package map and its import rules                                                                                                                                                                                                    |
| N4  | Each dependency from outside is a normal dependency with an exact version                                                                                                                                     | npm installs it. The package holds no copy of it                                                                                                                                                                                                             |
| N5  | The package has no install script. It downloads nothing at install                                                                                                                                            | An install script is a risk for each person who installs                                                                                                                                                                                                     |
| N6  | `yumekit doctor` checks what the computer needs. `yumekit setup` gets the browser of the renderer                                                                                                             | A person learns what is missing before the first render                                                                                                                                                                                                      |
| N7  | The owner approves publication by merging the release pull request. GitHub Actions publishes the tagged package to npm                                                                                        | A release is not reversible                                                                                                                                                                                                                                  |
| N8  | CI runs lint, the type check, the unit tests, and the build. It runs no end-to-end test and no install check. The release workflow installs the packed file in a clean folder and uses it before each publish | The owner: "don't run e2e tests on ci, i.e. if you're trying to spin up yumekit and dogfood it on ci, don't it makes no sense to do that". A package that works only inside the repository is still the usual defect, so the check stays before each publish |

## The package

- The name is `yumekit`, and the command is `yumekit`. `npx yumekit <command>` works.
- It needs Node.js 22 or later. The field `engines` says so.
- The first version is `0.1.0`. Each workspace package keeps `0.0.0` and `private`.
- `pnpm run pack-release` builds the repository, makes the publish folder, and runs `npm pack` there. The result is one `.tgz` file in a folder that git ignores.
- The installed package has these entry points:
  1. The scene code of a project imports the scene kit and React. The renderer and the preview resolve these from the installed package, not from the project folder. A project folder has no `node_modules`.
  2. The bundled media servers start as child processes with the full path of their file in the installed package.
  3. The editor is served from its built files in the installed package.
  4. `serverCommand` of document 11 names the installed command, so an agent configuration still works.
- The package has a `files` list. It holds the built code, the editor files, the fonts, the README, the license, and the skill for agents (`skills/yumekit/SKILL.md` and its `references/` guides). `yumekit skill` prints the path of `SKILL.md` in the install. It holds no test, no source of the repository, no design document, and no prototype.
- The package includes the root README.

## Details of the package

The packer cleans the compiled workspace output and builds it from the current sources. The compiled brain and harness include their Markdown passages. Installed programs read them locally.

- The publish folder is `release/package`. It holds `package.json`, `README.md`, `LICENSE`, `skills/yumekit` (`SKILL.md` and the Markdown files of `references/`, not `delivery.json`), and `lib/node_modules/@yumekit/<name>` for each workspace package in the package.
- Node.js finds `@yumekit/*` in `lib/node_modules` by its normal search. The outside dependencies are in the `node_modules` folder that npm makes.
- The packages stay side by side, as in `packages/` and `apps/`. So the relative paths of the code still work, for example the path from the command to the built editor.
- The assembled `yumekit` CLI tarball uses the layout above. With npm bundled dependencies, a global install on macOS failed with npm 11.11.0. npm ran the install script of the registry metadata of `fsevents`, an optional dependency of Vite, in a folder with no `binding.gyp`.
- The package does not bundle the Node.js code. The renderer gives the scene kit, the stage, and its page files to Vite as files, and finds them by package name.
- The set of packages is `@yumekit/cli` and each workspace package that it needs through `dependencies`. `@yumekit/editor` adds its built files only.
- `@yumekit/tools` declares each bundled media server as a distribution dependency, so they are in the set. `findBundledServers` finds `@yumekit/<server>/package.json` by name and starts `dist/main.js` in that folder. Gemini and Sand each include the private MP4 reader in their own `pnpm pack` tarball. Either server can run outside this workspace.
- `pack-release` gathers the `dependencies` of each package in the set, except `@yumekit/*` and the editor. The editor has its dependencies in its built files.
- `pack-release` stops when a version is not exact, when two packages need different versions, or when no package in the set gives a peer dependency. It names each problem.
- The version of a release is the `version` of the root `package.json`. The publish folder writes it into each copied `package.json`. So `yumekit --version` and the engine show the release version.
- Each copy holds the `files` entries of its workspace package: `dist`, and also `fonts` for the scene kit. The copy leaves out tests, `testing` folders, source maps, and `.tsbuildinfo` files.
- Declaration files (`.d.ts`) ship. The check of custom scene code reads the types of `@yumekit/scene`, the scene kit, and React.
- Each copied `package.json` has only `name`, `version`, `type`, and `exports`. So no copy has a script or a dependency.
- `pack-release` reads the `.tgz` with `tar`. It stops for a file outside the folders of the set, `skills/yumekit`, `package.json`, `README.md`, and `LICENSE`. It also stops when the package has no `skills/yumekit/SKILL.md`, or when a relative link of a skill file names a file that the package lacks. The install check runs `yumekit skill` and checks the same links in the installed folder.
- It also stops for a test, a test helper, a source map, an `.env` file, TypeScript source, a design file, a key file, a value in the form of an API key, and an install script in any `package.json`.
- `pack-release` prints the layout, the dependencies, the size, and the file count. The full file list is in `release/files.txt`.
- `pnpm run check-release` installs the `.tgz` in a temporary folder, with a temporary npm cache, and runs check 2. With `--global` it uses a temporary npm prefix.
- `yumekit setup` runs `install chromium` of the `playwright-core` package in yumekit. That gets Chromium and the Chromium headless shell, as CI does.
- `yumekit doctor` starts and stops Chromium with the code of the renderer. So it finds what a render finds.
- `main.js` checks the version of Node.js before it loads the other modules.
- `serverCommand` names `process.execPath` and the real path of the installed `main.js`. For a global or a local install, that path stays.
- With `npx`, the path is in the npx cache (`_npx/<hash>`), and it works until the cache is cleared. yumekit keeps this path. The README says to install yumekit for an agent entry that stays, and gives the `npx -y yumekit` form for an entry by hand.

## What the computer needs

| Need                    | How yumekit finds it             | When it is missing                                               |
| ----------------------- | -------------------------------- | ---------------------------------------------------------------- |
| Node.js 22 or later     | `process.versions.node`          | The command stops with one sentence                              |
| FFmpeg                  | `ffmpeg` on the `PATH`           | `doctor` gives the install command for macOS, Linux, and Windows |
| Chromium for Playwright | The browser folder of Playwright | `doctor` says to run `yumekit setup`                             |
| An agent program        | `listAgents` of document 11      | `doctor` lists which ones it found. None is not a failure        |

- `yumekit doctor` prints one line for each need, with "ok" or what to do. It exits with 1 when FFmpeg, Chromium, or Node.js is missing.
- `yumekit setup` runs the browser install of Playwright for Chromium only, with the Playwright version of the package. It prints the progress of that install.
- A render or a preview that cannot start the browser gives a failure whose hint names `yumekit setup`.

## Release

Each version is published by GitHub Actions with npm trusted publishing: the workflow proves who it is with a short-lived identity token, so no npm token exists and no one types a one-time code.

1. On each push to `main`, Release Please checks the commits and updates a release pull request when they warrant a version change.
   - Before `1.0.0`, the commit type decides the step. `fix` and `feat` raise the patch version, for example `0.4.0` to `0.4.1`. A breaking change (`feat!` or a `BREAKING CHANGE` footer) raises the minor version. `chore`, `docs`, `ci`, `test`, and `refactor` make no release. The settings are `bump-patch-for-minor-pre-major` and `bump-minor-pre-major` in `release-please-config.json`.
2. Review the proposed version and changelog. Merge the release pull request to approve publication.
3. Release Please creates the tag and GitHub Release. It starts `release.yml` on that tag through a workflow dispatch.
4. The publish job checks the GitHub Release, the commit on `main`, and the package version. It builds and tests the packed file before publishing it to npm.
5. If publication fails, fix the cause and rerun the failed job for that tag.

## Details of the release workflow

- The trusted publisher on npmjs.com (the package settings, "Trusted publishing") has the user `theonly1me`, the repository `yumekit`, the workflow file `release.yml`, the environment `npm`, and "Allow npm publish". These fields cannot change. To change one, delete the connection and make a new one.
- A new connection expires when it has no successful publish within 2 days.
- The GitHub environment `npm` accepts only tags that match `v*`. The release pull request provides the approval.
- Enable “Allow GitHub Actions to create and approve pull requests” in the repository. Release Please uses the repository token to maintain release pull requests.
- A tag created with the repository token does not start a push workflow. An explicit dispatch starts the npm job on the tag.
- npm needs `id-token: write`, a GitHub-hosted runner, npm 11.5.1 or later, and Node.js 22.14 or later. The job uses Node.js 24 and stops when its npm is older. It passes no npm token.
- The `repository.url` of the published `package.json` must name this repository exactly.
- After the first publish from the workflow, the package setting "Require two-factor authentication and disallow tokens" (the package settings, "Publishing access") turns off publishing with a token. The trusted publisher still works.

## Tests and CI

The tests are in two sets, so CI stays fast and never starts a program.

### Two sets of tests

1. A unit test runs in the test process. It starts no other program.
2. An end-to-end test starts another program or a server of yumekit: the CLI, the home server, the engine over HTTP, an MCP server, a media server, an agent program, Chromium, or FFmpeg. It can also drive the editor in a browser. The name of its file ends in `.e2e.test.ts`. The editor browser tests (`*.browser.test.ts` in `apps/editor`) are all end to end and keep their names.
3. A test of browser code in the browser of Vitest (the browser tests of `packages/scene`, `packages/scene-kit`, `packages/stage`, and the page of `packages/render`) is a unit test. That browser is where the code under test runs, and the test starts no program of its own.
4. The set of a file follows what the file does, not its folder.
5. A fake of a paid service on a local port does not make a test end to end. Only a program does.

### The commands

6. `pnpm test` runs the unit set (`--project=unit-*`). `pnpm test:e2e` runs the end-to-end set (`--project=e2e-*`). `pnpm test:all` runs both. Each one runs `scripts/testFolders/main.ts`, so the guard for the temporary folder covers each set.
7. The Vitest projects are `unit-node`, `unit-scene-browser`, `unit-scene-kit-browser`, `unit-stage-browser`, `unit-render-page-browser`, `e2e-node`, and `e2e-editor-browser`. The prefix decides the set. Vitest takes a pattern with `*` in `--project` (the CLI document of Vitest).
8. Each unit test file gets the setup file `unitTestGuard.ts`. It replaces the functions of `node:child_process` that start a program. A unit test that starts a program fails with "A unit test started <program>. A unit test runs in the test process only. Rename the test file to end in .e2e.test.ts, so that pnpm test:e2e runs it.". So a new test cannot bring a process back into CI by mistake.

### CI

9. CI runs `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` on Node.js 22 and 24. It installs the Chromium of Playwright for the unit browser tests. It installs no FFmpeg, because no unit test may start a program. It runs no end-to-end test, no `pack-release`, and no `check-release`.
10. `.github/workflows/release.yml` runs `pack-release` and `check-release` before each publish (rule N8).
11. The check names stay `Check (Node 22)` and `Check (Node 24)`.
12. CI has no shards. Vitest splits files into shards by count, not by time (the source of `BaseSequencer.shard` in Vitest 5.1.1).
