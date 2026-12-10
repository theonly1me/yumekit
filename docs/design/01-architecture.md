# 01 Architecture

## Processes

```mermaid
flowchart TB
  Brain["Agent: built-in adapter or external MCP client"]
  Editor["Editor: web app in a browser"]
  subgraph Engine["Engine: one Node process"]
    Harness["harness-mcp: the MCP tools"]
    Store["project: the store"]
    Tools["tools: MCP client for media tools"]
    Render["render: Chromium and FFmpeg"]
  end
  Media["Media tools: MCP servers"]
  Folder["Project folder"]
  Brain -- MCP --> Harness
  Editor -- "HTTP and WebSocket on localhost" --> Engine
  Harness --> Store
  Harness --> Tools
  Harness --> Render
  Tools -- MCP --> Media
  Store --> Folder
  Media -- "writes files" --> Folder
  Render -- "reads" --> Folder
```

With no editor, the engine is the process that `yumekit mcp` starts, and it serves one MCP client over stdio. `yumekit open` starts the engine with the editor server. One engine owns one project folder, and `yumekit mcp` then connects to it (document 11).

## Packages

| Package                 | Runs in        | Owns                                                                          | Public interface                                                                                                                                             |
| ----------------------- | -------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@yumekit/media-access` | Node           | Selects the endpoint and authorization header for a media request             | `mediaAccess`, `gatewayRoute`, `gatewayUrl`                                                                                                                  |
| `@yumekit/mp4-metadata` | Node           | Reads MP4 dimensions and duration                                             | `readMp4Facts`                                                                                                                                               |
| `@yumekit/scene`        | Browser        | The scene contract, the React adapter, the animation functions                | `SceneModule`, `defineReactScene`, `useFrame`, `useSceneContext`, `useHold`, `FrameWindow`, `tween`, `spring`, `stagger`, `easings`, `seededRandom`          |
| `@yumekit/scene-kit`    | Browser        | Ready scene components and style packs                                        | `kitScenes` for the browser, and `kitSceneSchemas` from the entry `@yumekit/scene-kit/schemas`, which has no browser code                                    |
| `@yumekit/project`      | Node           | The folder format, schemas, validation, edit commands, undo, change events    | `createProject`, `openProject`, the `ProjectStore` it returns, and `scenesRowOf`                                                                             |
| `@yumekit/stage`        | Browser        | Drawing one output at one frame from project data and scene modules           | `createStage`                                                                                                                                                |
| `@yumekit/render`       | Node           | Frames and video files. Hides Chromium, the bundler, and FFmpeg               | `renderFrame`, `renderSceneFrame`, `renderVideo`, `checkSceneCode`, `createPictureRenderer`, `probeMedia`, `cutAudio`, `measureClipMotion`, `saveVideoFrame` |
| `@yumekit/tools`        | Node           | Connections to media MCP servers and the media tool convention                | `connectMediaTools`                                                                                                                                          |
| `@yumekit/harness-mcp`  | Node           | The MCP tools that map to edits, media jobs, and renders                      | `createHarnessServer`                                                                                                                                        |
| `@yumekit/brain`        | Node           | Agent program adapters and assembly of role instructions                      | `createClaudeCodeAdapter`, `createCodexAdapter`, `createCursorAdapter`, `leadInstructionsOf`, `helperInstructionsOf`, `criticInstructionsOf`                 |
| `@yumekit/engine`       | Node           | The editor server: HTTP, events, and one engine for one project (document 11) | `startEngine`, `findRunningEngine`, `startHomeServer`, `recordRecentProject`                                                                                 |
| `apps/cli`              | Node           | The `yumekit` command                                                         | `yumekit`, `yumekit init`, `yumekit mcp`, `yumekit render`, `yumekit frame`, `yumekit keys`, `yumekit open`                                                  |
| `apps/editor`           | Browser        | The web editor (document 11)                                                  | A built web app that the engine serves                                                                                                                       |
| `apps/prototype`        | Browser        | Editor design with sample data                                                | Standalone prototype                                                                                                                                         |
| `tools/image-decisions` | `media-access` |
| `tools/*`               | Node           | Bundled media tool servers, one folder for each                               | One MCP server each                                                                                                                                          |

## Dependency rules

A package may import only the packages in its row. CI must fail on any other import between packages.

| Package                  | May import                                                                                                                                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `media-access`           | nothing from yumekit                                                                                                                                                                                                                                                                |
| `tools/beatapi-media`    | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/openai-media`     | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/elevenlabs-media` | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/epidemic-media`   | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/sarvam-media`     | `media-access`                                                                                                                                                                                                                                                                      |
| `mp4-metadata`           | nothing from yumekit                                                                                                                                                                                                                                                                |
| `scene`                  | nothing from yumekit                                                                                                                                                                                                                                                                |
| `scene-kit`              | `scene`                                                                                                                                                                                                                                                                             |
| `project`                | nothing from yumekit                                                                                                                                                                                                                                                                |
| `stage`                  | `scene`, types only from `project`                                                                                                                                                                                                                                                  |
| `render`                 | `project`, `stage`, `scene-kit`                                                                                                                                                                                                                                                     |
| `tools`                  | `media-access`                                                                                                                                                                                                                                                                      |
| `brain`                  | nothing from yumekit                                                                                                                                                                                                                                                                |
| `harness-mcp`            | `project`, `render`, `tools`, `scene-kit/schemas`                                                                                                                                                                                                                                   |
| `engine`                 | `project`, `render`, `tools`, `harness-mcp`, `scene-kit/schemas`, `brain`                                                                                                                                                                                                           |
| `apps/cli`               | `project`, `render`, `tools`, `harness-mcp`, `engine`                                                                                                                                                                                                                               |
| `apps/editor`            | `project/scenes-row`, `project/platforms`, `project/start-formats`, `project/asset-uses`, `project/asset-labels`, `project/camera-moves`, `project/voice-script`, `project/tempo`, `project/film-measure`, `project/plan-budget`, `project/file-size`, `project/takes`, `scene-kit` |
| `tools/gemini-media`     | `media-access`, `mp4-metadata`                                                                                                                                                                                                                                                      |
| `tools/sand-media`       | `media-access`, `mp4-metadata`                                                                                                                                                                                                                                                      |
| `apps/prototype`         | nothing from yumekit                                                                                                                                                                                                                                                                |
| `tools/xai-media`        | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/fal-media`        | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/image-decisions`  | `media-access`                                                                                                                                                                                                                                                                      |
| `tools/*`                | nothing from yumekit                                                                                                                                                                                                                                                                |

Two more rules:

1. A package imports another package only through its package name. It never imports a file path inside the other package.
2. Browser packages (`scene`, `scene-kit`, `stage`) never import a Node module.

### Package checks and delivery

pnpm manages the workspace. TypeScript project references compile its packages. The import checker runs with `pnpm lint`.
The checker reads the same manifests as the release packer. It verifies public exports, declared internal dependencies, and production dependency cycles.
A test can use a declared development dependency. Production code uses its declared dependencies or peers.
The tools client bundles the provider processes through its manifest. It starts `tools/image-decisions` with the selected provider identity for each decision service. It calls them over MCP.
Gemini and Sand each bundle the MP4 metadata reader for independent installation. Each server owns its duration fallback.

### Skills and review decisions

The build reads trusted Markdown from `skills/` and compiles passages into the brain and harness packages.
Each skill declares its readers and local files in its own `delivery.json`. See the [skill authoring instructions](../../skills/AGENTS.md) for an example.
The installed programs use their local compiled modules. The harness inserts the project's lessons when a tool requests the guide.
The lead asks for a critic turn. The critic supplies structured findings and clean ranges. The story plan stores the review.
The harness connects the tool handlers. `place_video`, `set_timeline`, and `put_work` use the same clip check.
The [story review decisions](20-story-craft.md#current-review-decisions) specify when a finding changes placement.
The role instructions and the tool descriptions explain the decisions that these packages implement.

## Errors

An expected failure is a return value with a `kind` field. Examples are a missing file, an invalid edit, and a tool that fails.

```ts
type Outcome<Value, Failure> =
  { ok: true; value: Value } | { ok: false; failure: Failure };
```

Each package defines its own failure union and its own `Outcome` alias. A thrown `Error` means a defect in yumekit. Code that calls a library that throws catches the error at that call and converts it.

## Identifiers

Each id is a string that the caller can supply. If the caller gives no id, the store makes one with `crypto.randomUUID()`. An id matches `^[a-z0-9][a-z0-9-]{0,63}$`. An agent should supply readable ids, such as `intro` or `chart-revenue`.

## Technology choices

| Need                              | Choice                                                       | Reason                                                         |
| --------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| Schemas and validation            | `zod`                                                        | One definition gives the type and the runtime check            |
| Scene bundling and the stage page | `vite`                                                       | It serves TSX to Chromium now and to the editor later          |
| Headless browser                  | `playwright-core` with Chromium                              | One driver for the renderer and for browser tests              |
| Video and audio encoding          | `ffmpeg` and `ffprobe` from the `PATH`                       | Standard, free, and already on most creator machines           |
| MCP server and client             | `@modelcontextprotocol/sdk`                                  | The reference SDK. Use the 1.x line, which npm marks as latest |
| Tests                             | `vitest`. Browser tests use its browser mode with Playwright | Already in the repository                                      |

Read the current documents of a library before use. Versions come from the registry, never from memory.

## What the core must never depend on

- `gsap`, or any package that requires it.
- Any HyperFrames or Remotion package.
- A package with a license that is not MIT, BSD, ISC, Apache-2.0, or MPL-2.0. A font may use the SIL Open Font License. Ask the owner about any other license.
