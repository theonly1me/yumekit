# yumekit

The open source video harness for AI agents.

**Directed, not just generated.** Reels, explainers, trailers, and films, with one story, one cast, and one look in every shot.

https://github.com/user-attachments/assets/16d412da-7d59-4053-bff8-73b35345bfd0

This trailer was made with yumekit. Its new pictures, clips, and music cost $2.07, and it reuses shots of [_Unwritten_](#made-with-yumekit-unwritten). It is also on [YouTube](https://www.youtube.com/watch?v=3fW_o0VGqNc).

## How it works

```mermaid
flowchart LR
    idea["Your idea<br/>and your files"] --> story["Story<br/>and script"]
    story -- "you approve" --> plan["Chapters<br/>and shots"]
    subgraph chapter ["For each chapter"]
        pictures["Pictures"] -- "you approve" --> clips["Video clips"]
        clips -- "you approve" --> cut["The cut"]
    end
    plan -- "you approve" --> pictures
    cut -- "you approve" --> export["Export"]
```

1. **You give the idea.** Pick a trailer, a movie, or a video, and tell the lead agent as much as you can. Drop in pictures or character sheets that you already have.
2. **The lead writes the story.** It asks you questions first. Then it writes the whole story and the script.
3. **The lead plans the work.** A long film gets chapters. Each chapter gets its shots.
4. **The lead makes each step as a take.** Character sheets, costumes, places, and the first picture of each shot come first. Video clips come only from pictures that you approved.
5. **You review each take.** Approve or decline each item, pin a comment on a picture, or mark a moment in a clip. Your notes make the next take.
6. **The lead cuts the film.** It puts the clips, the music, and the title cards together. You approve the cut, then go to the next chapter or export.

## Use a media gateway

In Settings, open Services and select **Media gateway**. Enter your Cloudflare gateway root and a gateway token or 1Password reference.
You can also run `yumekit keys gateway <URL>`. Cloudflare supplies the stored keys for hosted media services, including Gemini and xAI. The lead can call other gateway providers, including Anthropic, with `request_gateway`. Yumekit asks before each unpriced request.
See [media gateways and secret stores](docs/design/10-providers-models-and-keys.md#media-gateways-and-secret-stores) for custom provider slugs and LiteLLM setup.

## What it does

**Make**

- **Story first.** The lead writes the whole story and the script before the first shot.
- **One design for each character.** Character sheets and costumes for each scene. yumekit checks each picture and clip against them.
- **Real video clips.** From a first picture, and a last picture if you want, with a camera move.
- **Scenes drawn by code.** 26 scene types and 5 looks, with motion and transitions. The text is exact, and a change costs nothing.
- **Music and a voice.** From a model with a key, or made on your computer for free.

**Review and change**

- **Takes.** Every picture, clip, and music track comes to you as a take. Mark what is wrong, and the rest is approved.
- **An editor.** Change a text with a click, drag scenes and chapters, and undo each change.
- **Your own files.** Bring a picture, a sound, or a video, and keep each file that yumekit makes.

**Publish**

- **One video for each platform.** YouTube, YouTube Shorts, TikTok, Instagram Reel, Instagram post, X, LinkedIn, and square, each in its own shape.

**Own it**

- **Everything stays on your computer.** A project is a folder of plain files. yumekit has no server and no account.
- **Open source.** Apache License 2.0.

## Use what you already have

You choose the tool for each job, in Settings.

| Job                                                | Your choices                                                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| The lead agent, and the agent that checks its work | Claude Code, Codex, or Cursor, on the plan that you already pay for. You also choose the model, and the effort for Claude Code and Codex.  |
| Pictures                                           | Codex signed in with ChatGPT, with no API key. Or an API key for OpenAI GPT Image, Google Nano Banana and the Gemini image models, or fal. |
| Video clips                                        | Google Gemini Omni Flash, the BeatAPI video catalog, Grok Imagine through xAI, MAGI-2 through Sand AI, and fal models.                     |
| Music                                              | Your own royalty-free track, music that yumekit composes on your computer with no key, or Google Lyria.                                    |
| Voice                                              | A voice that runs on your computer with no key, or the OpenAI and Gemini voices.                                                           |
| Anything else                                      | Any media tool that is an MCP server, also one that runs a model on your computer.                                                         |

## Get started

You need Node.js 22 or later, and FFmpeg. If FFmpeg is missing, `yumekit doctor` gives the command that installs it on your system.

```sh
npm install -g yumekit
yumekit setup
yumekit
```

1. `npm install -g yumekit` installs yumekit.
2. `yumekit setup` downloads the browser that draws your videos. It runs one time.
3. `yumekit` opens the start screen in your browser. Pick what you want to make, describe it, and start.

One agent program (Claude Code, Codex, or Cursor) must be installed and signed in. Your projects are folders in `~/Documents/yumekit`.

If something does not work, run `yumekit doctor`. It checks Node.js, FFmpeg, the browser, and the agent programs. Each line that is not "ok" says what to do.

## Or let your agent do it

Paste this into Claude Code, Codex, Cursor, or another coding agent:

```text
Read https://github.com/theonly1me/yumekit/blob/main/skills/yumekit/SKILL.md and set up yumekit on this computer. Then start it for me.
```

The file tells the agent how to install yumekit, how to check the computer, and how to make a video with the yumekit tools. The npm package has the same file and its guides: `yumekit skill` prints its path. In a clone of this repository, the file is `skills/yumekit/SKILL.md`.

## Keys

- **The agent needs no key.** yumekit uses the sign-in of your agent program.
- **A voice and music from your computer need no key.** The voice downloads once (148 MB).
- **Pictures need no key with Codex.** Each picture uses your ChatGPT plan.
- **To classify review pictures**, open Settings, then Services, then Critic picture review. Select OpenAI Decisions, TypeSafe Jev, or Cloudflare Clef. The critic sends that service the review picture, relevant cast facts and an available reference. It uses the finding to choose a closer look. Turn off picture classification in the same setting.
- **A service that you connect to Claude Code needs no key in yumekit.** For ElevenLabs voices, also your cloned voice, run `claude mcp add --transport http elevenlabs https://api.elevenlabs.io/v1/mcp`, then sign in with `/mcp` in Claude Code. The lead uses your sign-in and asks before each call.
- **Every other service needs its own key.** Add it in Settings, or run `yumekit keys set <VARIABLE>`.
- **Your keys stay on your computer.** yumekit sends each key only to its own service.
- **New models are marked.** A model that nobody has run with yumekit yet shows "Not tested with yumekit yet".

| Service       | Key                  | Get it at                                   | What it makes                                                                                 |
| ------------- | -------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| fal           | `FAL_KEY`            | https://fal.ai/dashboard/keys               | Video clips (Seedance, Kling, Veo, Wan, MiniMax, LTX, PixVerse, FLUX, Grok), pictures, sounds |
| Google Gemini | `GEMINI_API_KEY`     | https://aistudio.google.com/apikey          | Video clips (Gemini Omni Flash), pictures (Nano Banana), music (Lyria), voices                |
| Sarvam AI     | `SARVAM_API_KEY`     | https://indus.sarvam.ai/                    | Voices (Bulbul v4 Flash and v3 in 11 languages)                                               |
| ElevenLabs    | `ELEVENLABS_API_KEY` | https://elevenlabs.io/app/settings/api-keys | Voices with word timings, also your cloned voice                                              |
| BeatAPI       | `BEATAPI_API_KEY`    | https://beatapi.io/dashboard/apikeys        | Video clips (Wan, Seedance, MAGI-2, Kling, and more)                                          |
| xAI           | `XAI_API_KEY`        | https://console.x.ai/                       | Video clips (Grok Imagine Video 1.5 and Lite)                                                 |
| Sand AI       | `SAND_API_KEY`       | https://platform.sand.ai/app/keys/          | Video clips (MAGI-2)                                                                          |
| OpenAI        | `OPENAI_API_KEY`     | https://platform.openai.com/api-keys        | Pictures (GPT Image), voices                                                                  |

To pick a model and add its key:

1. In yumekit, open Settings, then "More settings", then "Services".
2. Next to "Video clips" (or pictures, music, or voice), click "Change" and pick a model. Each model shows its service and its price.
3. If its service needs a key, the steps to get one show there. Paste the key, and click "Save the key".
4. Or add the key in a terminal, for example `yumekit keys set FAL_KEY`. It asks for the key and does not show it.

## Use an agent from the terminal

Connect Claude Code, Codex, or Cursor to a project:

```sh
yumekit agent connect --agent claude-code --project my-video
```

Any other MCP client can start the yumekit MCP server with `npx`:

```sh
npx -y yumekit mcp --project /path/to/my-video
```

## Under the hood

```mermaid
flowchart LR
    you["You, in the editor"] <--> yumekit["yumekit<br/>on your computer"]
    agent["Your agent<br/>Claude Code, Codex, or Cursor"] <-->|"yumekit tools"| yumekit
    yumekit --> media["Media tools<br/>pictures, video, music, voice"]
    yumekit --> project[("Project folder<br/>plain files")]
    yumekit --> render["Render<br/>Chromium and FFmpeg"]
```

- **The agent is the brain.** Any MCP client works.
- **Each media tool is an MCP server.** Add your own next to the built-in ones.
- **A project is a folder of plain files.** It works with git.
- **The render is our own open stack.** Headless Chromium and FFmpeg draw each frame, so each frame stays editable.
- **One way to change a project.** The agent and the person use the same edit operations.

## Made with yumekit: Unwritten

[![Unwritten, an anime trailer made with yumekit](https://raw.githubusercontent.com/theonly1me/yumekit/main/docs/media/unwritten-eyes.jpg)](https://www.youtube.com/watch?v=Libmx_5CuEk)

_Unwritten_ is a 56 second anime trailer. It started as a rough story. The lead agent wrote the whole story and the script, designed the cast, planned the shots, and cut the trailer. A person approved each step. [Watch it on YouTube](https://www.youtube.com/watch?v=Libmx_5CuEk).

### What Unwritten cost

| Part                                                              | Made with                             | Made     | In the trailer | Cost                   |
| ----------------------------------------------------------------- | ------------------------------------- | -------- | -------------- | ---------------------- |
| Story, script, shot plan, and edit                                | Claude Code as the lead agent         |          |                | Part of a Claude plan  |
| Pictures: character sheets, costumes, places, props, first frames | Codex, signed in with ChatGPT         | 69       |                | Part of a ChatGPT plan |
| Video clips of 3 and 4 seconds at 720p                            | Gemini Omni 1.2 Flash, $0.07 a second | 21 clips | 13 clips       | $4.59                  |
| Music                                                             | Lyria 3.5, $0.08 a track              | 3 tracks | 1 track        | $0.24                  |
| Title cards, edit, and render                                     | yumekit, on your computer             |          |                | $0                     |
| **Total**                                                         |                                       |          |                | **$4.83**              |

The clips and the music in the final cut cost $2.93. The other $1.90 went on retakes and on two music tracks that were not picked. The costs are the list prices of the models.

## Design and code

Find the owner of a feature in the [design index](docs/design/README.md). For local builds, tests, and skill changes, see the [contributor guide](CONTRIBUTING.md).

## License

yumekit uses the Apache License 2.0. See `LICENSE`.
