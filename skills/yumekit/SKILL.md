---
name: yumekit
description: Set up yumekit on this computer and make a video with it. Use when a person asks to install yumekit, to make or change a video with yumekit, or to connect an agent to a yumekit project.
---

# yumekit

yumekit makes videos on the computer of the person. It has no server and no account. This file tells an agent how to set it up and how to make a video with it. The guides under `references/` are guidance, not rules: choose what serves the video.

## Rules

- Never ask the person to paste a key or a token into the chat. A key goes in through `yumekit keys set <VARIABLE>`, which reads it from a hidden prompt that the person types into.
- Never export a video unless the person asks. An export takes minutes.
- Never pick a paid model unless the person asks for it or the project has the style `ai-video` or `mix`.
- Tell the person each command that you run, in one plain sentence.
- You cannot watch a video or hear sound. Look at stills (`contact_sheet`, `preview_frames`), and tell the person what to watch and what to listen for.
- Use only material that you may use: your own, public domain or CC0 material, or what the person gives you. Keep its source, so the export lists it in `credits.md`.

## Set up

1. Check Node.js: `node --version` must be 22 or later. If it is older or missing, tell the person to install Node.js 22 from https://nodejs.org, and stop.
2. Install yumekit: `npm install -g yumekit`.
3. Check the computer: `yumekit doctor`. It prints one line for each need, with "ok" or what to do.
4. If the line for the browser is not "ok", run `yumekit setup`. It downloads the browser that draws the video.
5. If the line for FFmpeg is not "ok", run the install command that `yumekit doctor` printed for this system.
6. Run `yumekit doctor` again. Continue when it exits with 0.
7. `yumekit skill` prints the path of this file in the install. The guides under `references/` are next to it, so the links of this file work offline.

## The easy way: the person uses the screen

1. Run `yumekit`. It prints an address and opens the start screen in the browser. It runs until the person stops it, so start it in the background or in its own terminal.
2. Tell the person to pick a template ("A trailer", "A movie", or "A video"), to write the idea in the box, and to click "Start". yumekit then asks the AI program of the person (Claude Code, Codex, or Cursor) to make the video. The AI asks its questions on a card in the chat, and each step of the work comes back as a take to review.
3. The projects are folders in `~/Documents/yumekit`.

## The agent way: you make the video with the yumekit tools

1. Make a project folder: `yumekit init <folder> --name "<name>"`. For a tall video, add `--output tall:1080x1920`.
2. Connect your agent program to it: `yumekit agent connect --agent claude-code --project <folder>`. Use `codex` or `cursor` for those programs. For another MCP client, the server command is `npx -y yumekit mcp --project <folder>`.
3. Start a new session of the agent program in that folder, so it loads the yumekit tools.
4. Call `get_work` first. Then choose the approach (the next part). The server instructions give a usual order of the tools. Follow it where it serves the video.
5. To let the person watch and change the video, run `yumekit open <folder>`. The chat of the editor then shows each of your tool calls with the first line of its result. Call `tell_person` with what you do and why before each step, so the person can follow.
6. Export only on request: the person clicks "Export" in the top bar, or you call `render_video`. Rendered and exported videos appear in the Ready video card at the top of Board and inside Export with direct Play and Download controls. Open Cut for the live timeline preview.

## Choose the approach

Start from the goal: who watches, where, for how long, and what they must feel or learn. Then choose how to make it. Mix the guides, or make your own way, when the video needs it.

| The video                                                | A guide to start from                                         |
| -------------------------------------------------------- | ------------------------------------------------------------- |
| A fast short drawn by code, with real pages and pictures | [explainer-short.md](references/explainer-short.md)           |
| A story film: a trailer, a short, an anime               | [story-film.md](references/story-film.md)                     |
| The same people or things in many shots of a model       | [recurring-characters.md](references/recurring-characters.md) |
| The voice, the music, and the sounds                     | [audio-mix.md](references/audio-mix.md)                       |
| Work that the person reviews step by step                | [review-with-person.md](references/review-with-person.md)     |
| Shots and pictures from a picture or video model         | [pictures-and-video.md](references/pictures-and-video.md)     |

## Make a code-drawn short with yumekit

This is the shortest path to a finished short. [explainer-short.md](references/explainer-short.md) gives the detail.

1. Write the words of the voice with `set_script`.
2. Make the voice with `generate_asset` (capability `speech`). The natural voice of this computer is free and gives word timings. When the voice waits long between sentences, shorten the pauses with `tighten_voice`.
3. Collect the material: `capture_page` for a page, `find_public_media` and `import_public_media` for a public domain picture, and `cut_out_subject` to free a person or a thing from its background.
4. Write one scene with `put_scene` and `code`. Read `get_scene_guide`, part Code scenes, first. Time each change to a word with `useWordCues`, and use the overlay parts of `@yumekit/scene-kit`.
5. Make or import music. Place the scene, the voice, and the music with `set_timeline`, then call `set_ducking` for the music under the voice, and `set_captions` for captions on the words.
6. Call `contact_sheet` with `at_seconds` at the words that matter, and with `at_clip_edges` before each render. Read every still, and correct each fault and each warning.
7. When the person asks, call `render_video`. It writes the video at the size of the output, at -14 LUFS, and `credits.md` next to it. Check the loudness of the music alone and its dip in `tracks` (audio-mix.md).

## Keys

- The AI needs no key. yumekit uses the sign-in of the agent program.
- A voice needs no key. yumekit has a natural voice that runs on the computer after one download of 148 MB.
- Use the connected gateway for its providers. Check the source in `list_media_tools`. If it says `gateway`, use the service and report any gateway error. Never ask for a local key for that service. For another provider, use `request_gateway` in the editor. It asks the person before each unpriced request. Without a gateway, `yumekit keys` shows the direct key sources.

## When something fails

- Each failure of a tool has a `kind`, a message, and often a hint. Read the hint first.
- `browser-not-installed`: run `yumekit setup`.
- `would-remove-the-work-of-the-person`: the call would remove a file, a clip, or a transition that the person made. Keep each thing that the failure lists. Give `remove_person_work: true` only when the person asked for that removal.
- `media-key-missing`: say which key is missing and that the person can add it in Settings. Then make the rest of the video.
- `page-not-loaded`: check the address, or capture another page.
- `cutout-needs-macos`, `cutout-tool-missing`, or `no-subject-found`: use the picture as it is, or choose another picture.
- For anything else, run `yumekit doctor` and report its lines to the person.
