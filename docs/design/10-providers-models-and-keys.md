# 10 Providers, models, and keys

yumekit is a harness. It supports each provider that has a media server, and the person chooses the model and its settings for each asset. This document defines how a server describes its models, how a person selects one, and where an API key lives.

## Decisions

| Id  | Decision                                                                                                           | Why                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| P1  | yumekit bundles a server for each provider that it supports, and no provider is the only one                       | The person chooses the model. A harness that supports one provider is not a harness       |
| P2  | A server describes its own models, their settings, and their prices                                                | The editor and the agent show real choices with no list inside yumekit                    |
| P3  | A server describes the keys that it needs and how a person gets each one                                           | The editor guides a person who has no key                                                 |
| P4  | The user selects a gateway, a vault reference, or a direct key. Direct environment keys win over saved direct keys | A person adds a key in the editor. A project folder and a shared file never hold a secret |
| P5  | A key never goes through an MCP tool or an agent                                                                   | A chat record and an agent provider must not see a secret                                 |

## The tool `describe_media_server`

A server can list the tool `describe_media_server`. It has no input. A server without it still works with `generate_asset`, and yumekit then shows only its name and its capabilities.

```ts
type MediaServerDescription = {
  label: string;
  runs: "hosted" | "on-this-computer";
  keys: MediaServerKey[];
  models: MediaModel[];
};

type MediaServerKey = {
  variable: string;
  label: string;
  get_key_url: string;
  steps: string[];
};

type MediaModel = {
  id: string;
  label: string;
  capability:
    | "image"
    | "speech"
    | "align"
    | "music"
    | "video"
    | "sound-effect"
    | "talking-clip"
    | "sharper";
  is_default: boolean;
  settings: MediaModelSetting[];
  prices: MediaModelPrice[];
  read_on: string;
  shutdown_on?: string;
  accepts?: (
    | "first_frame"
    | "last_frame"
    | "reference_images"
    | "image_input"
    | "video_input"
  )[];
  tested?: boolean;
  download?: { bytes: number; ready: boolean };
};

type MediaModelSetting =
  | {
      name: string;
      label: string;
      kind: "choice";
      choices: string[];
      default: string;
      choice_details?: {
        choice: string;
        label: string;
        line: string;
        approved: boolean;
      }[];
    }
  | {
      name: string;
      label: string;
      kind: "whole-number";
      minimum: number;
      maximum: number;
      default: number;
    }
  | { name: string; label: string; kind: "switch"; default: boolean }
  | { name: string; label: string; kind: "image-file" }
  | { name: string; label: string; kind: "image-files"; maximum: number };

type MediaModelPrice = {
  usd: number;
  unit: "second" | "image" | "minute" | "thousand-characters";
  when: { [settingName: string]: string };
};
```

Rules:

1. `name` of a setting is the name of an input field of the generate tool, for example `duration_seconds` or `resolution`. The editor builds its form from `settings` and sends the values as `input`.
2. Each generate tool of the server accepts the optional input `model`. Its value is the `id` of a model of that capability. With no `model`, the server uses the model with `is_default`. Exactly one model of each capability has `is_default`.
3. A server rejects a setting value that the model does not support, before any request. The message names the setting and the supported values.
4. `prices` is a list, because a price can depend on a setting. `when` gives the setting values that the price is for, for example `{ "resolution": "720p" }`. An empty `when` applies to each case. A free model has one price with `usd` 0.
5. `read_on` is the date when a person read the model facts and the prices in the documents of the provider. The editor shows a price as "about", with that date.
6. `steps` are short sentences that a person follows to get the key. `get_key_url` is the page where the person makes it.
7. `describe_media_server` works with no key, and makes no network request. One exception: a server whose voices belong to the account of the person, such as ElevenLabs, lists them with one free request when it has a key, with a limit of 3 seconds.
8. The harness validates the result against the schema. A result that does not match is `media-tool-invalid-result`, and the server stays usable without a description.
9. `accepts` and `tested` are optional, so an older description stays valid. Document 16 gives their meaning.
10. `download` is optional. A model that runs on this computer and needs one download gives its size in bytes and whether its files are there. Such a server has the tool `prepare_model`. Document 18, "Details of voices, the download, and step reasons", gives the rules.
11. `choice_details` is optional. It gives a name and one plain line for the person for each choice, and `approved: false` for a choice that waits for the approval of the owner. Document 19 ("Details of local music") gives the rules.

A model catalog is a constant in the server package. The price rule of document 06 changes: a server can return `cost_usd` as an estimate from its catalog when the response of the provider gives no amount. The result then has `cost_is_estimate: true`.

### The catalog of `tools/openai-media`

From the OpenAI pricing page and the speech guide:

| Model                 | Settings in the catalog                                    | Price in the catalog                   |
| --------------------- | ---------------------------------------------------------- | -------------------------------------- |
| `gpt-image-2.5-flare` | `transparent_background`, `reference_image_paths`          | None. The page gives token prices only |
| `gpt-4o-mini-tts`     | `voice`, one of the 13 built-in voices, `marin` by default | None. The page gives token prices only |
| `whisper-1`           | None                                                       | 0.006 US dollars for each minute       |

- Document 16 ("Details of the Gemini and OpenAI catalogs") adds more picture and voice models to this catalog, and the catalog of `tools/gemini-media`.
- A price in tokens does not fit `MediaModelPrice`, so the image and speech models have an empty `prices` list.
- `align_words` returns `cost_usd` from the `duration` of the response and the catalog price, with `cost_is_estimate: true`.
- When a `YUMEKIT_OPENAI_*_MODEL` variable names a model, that model is the default of its capability. A model that is not in the catalog gets an entry with no settings and no prices.

## Keys

### The key file

- The file is `~/.config/yumekit/keys.json`. It holds one object from variable name to value: `{ "GEMINI_API_KEY": "..." }`.
- The environment variable `YUMEKIT_CONFIG_DIRECTORY` replaces the folder `~/.config/yumekit`, for the key file and for the user `media-tools.json`. Tests set it to a temporary folder, so no test reads or writes the real files.
- A key file that yumekit cannot read, or that is not one object from names to text values, gives the state `missing` for each of its keys. `saveKey` and `removeKey` then return `key-file-not-writable` with the path and do not replace the file.
- yumekit creates the file with mode `0600` and its folder with mode `0700`. If the file has a wider mode, yumekit corrects it and continues. When yumekit writes the file, it also sets an existing folder to mode `0700`.
- yumekit never writes a key to a project folder, a log, a tool result, a failure message, or an asset source record.

### Media gateways and secret stores

The creator or their team operates the gateway. In Settings, open Services and select Media gateway.
Enter the endpoint and its token. The token field also accepts a 1Password reference such as `op://Media/Gateway/token`.
The CLI equivalent is `yumekit keys gateway <URL>`. It reads the token from a hidden prompt or standard input.
Run `yumekit keys gateway` to show the saved endpoint. Run `yumekit keys gateway remove` to disconnect.

Cloudflare uses the gateway root `https://gateway.ai.cloudflare.com/v1/<account-id>/<gateway-id>`.
Configure the default provider key for each route in the authenticated gateway.
OpenAI uses `openai`, Gemini uses `google-ai-studio`, xAI uses `grok`, and fal uses `fal`.
The Gemini route covers model checks, interaction creation, polling, and Google-hosted file downloads.
The fal route sets `x-fal-target-url` for the queue, storage initiation, and the platform API. Signed storage transfers use their own URL.
Sand and Jev use the custom routes `custom-sand-api` and `custom-typesafe-api` with the respective upstream roots `https://api.sand.ai` and `https://api.typesafe.ai`.
Clef uses `custom-workers-ai` with upstream root `https://api.cloudflare.com` and the account ID from the gateway URL.
OpenAI Decisions shares the OpenAI connection. BeatAPI and Sarvam use these custom providers:

| Slug in gateway requests | Upstream base URL                             | Free key check             |
| ------------------------ | --------------------------------------------- | -------------------------- |
| `custom-beat-api`        | `https://api.beatapi.io`                      | `GET /v1/usage?period=24h` |
| `custom-sarvam-api`      | `https://api.sarvam.ai`                       | `GET /v2/models`           |
| `custom-epidemic-sound`  | `https://www.epidemicsound.com/a/mcp-service` | `POST /mcp` (`initialize`) |

ElevenLabs uses the native route `elevenlabs` of Cloudflare, with the free key check `GET /v1/models`.

For another native or custom provider, the lead calls `request_gateway` with its slug, relative API path, and optional key alias.
For example, Claude Messages uses provider `anthropic` and path `v1/messages`. The request body supplies the model, messages, and token limit.
The editor asks for one approval before sending an unpriced request. A standalone MCP client can collect this approval using form elicitation.
A denial, timeout, or missing approval prevents the call. Each new request needs a new approval.
The tool accepts JSON requests and returns text or base64 for binary responses, up to 2 MiB. Large media outputs use their media tools.
The gateway selects the stored key when the request runs. A configured route can still fail if the stored key or model access is missing.

The gateway receives prompts and uploaded media for these services. Downloads from BeatAPI storage use the returned URL without a gateway token.
For LiteLLM, enter the complete OpenAI passthrough base URL, including `/openai_passthrough/v1`.
The gateway must support the OpenAI media endpoints you use. HTTPS is required outside loopback.

The gateway setting pairs its destination and token in the user key file. It takes precedence over direct credentials for supported services.
A failed gateway call stays on that route. Disconnecting restores direct key selection.
To remove a saved provider key after switching, select **Test the key** for that service.
After a successful check, run `yumekit keys remove <VARIABLE>`.
The variable names are `OPENAI_API_KEY`, `BEATAPI_API_KEY`, `SARVAM_API_KEY`, `ELEVENLABS_API_KEY`, and `EPIDEMIC_SOUND_MCP_KEY`.
To use a vault for a direct key, paste an `op://vault/item/field` reference in the usual key field.
Install and sign in to the 1Password CLI. Yumekit resolves a saved reference for a key check or media call.
Key listings show the source. Resolution failures keep secret values and CLI output private.

Only a bundled command or a matching user-configured command receives external credentials.
A project may select one of those tools. It cannot authorize new commands, arguments, or additional environment variables to receive external credentials.
The user's Codex, Claude Code, and Cursor sign-in stays with each installed program.

### How a server gets a key

For direct credentials, yumekit gives each variable in `passEnvironment` of that server in this order:

1. The environment of the yumekit process.
2. The key file.

A variable that neither one has is not set. `passEnvironment` of a bundled server lists each `variable` of its `keys`, so a person never edits `media-tools.json` for a bundled server.

After a key changes, yumekit starts that server again. No other server stops. The client compares the values that a server got with the current values before each call to `run` and `checkKey`. A change starts that server again before the call, so a key that `yumekit keys set` saves reaches a running `yumekit mcp` at its next call.

### The key interface

`@yumekit/tools` owns the key file.

```ts
type KeyState = {
  variable: string;
  source: "environment" | "key-file" | "gateway" | "1password" | "missing";
};

function readKeyStates(options: { variables: string[] }): Promise<KeyState[]>;
function saveKey(options: {
  variable: string;
  value: string;
}): Promise<Outcome<{ saved: true }, KeyFailure>>;
function removeKey(options: {
  variable: string;
}): Promise<Outcome<{ removed: boolean }, KeyFailure>>;
```

- No function returns a value of a key.
- `saveKey` rejects an empty value, a value with a line break, and a variable name that does not match `^[A-Z][A-Z0-9_]{1,63}$`. The failure kind is `key-not-valid`. A file that yumekit cannot write is `key-file-not-writable`, with the path.
- `saveKey` writes a temporary file in the same folder and renames it, so a crash leaves the old file.

### The command

| Command                          | What it does                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `yumekit keys`                   | Lists each server, each key it needs, the state of the key, and `get_key_url`             |
| `yumekit keys set <VARIABLE>`    | Reads the value from a prompt that does not show it, or from standard input, and saves it |
| `yumekit keys remove <VARIABLE>` | Removes the key from the key file                                                         |

The value is never a command argument, because a shell keeps arguments in its history.

### Keys and the agent

- No MCP tool reads, sets, or removes a key.
- `list_media_tools` returns the description of each server and the state of each key (`environment`, `key-file`, `gateway`, `1password`, or `missing`), with `get_key_url` and `steps`, and `can_check_key` for each server (true when the server lists `check_key`). So an agent can tell the person what to do. It never returns a value.
- Before a call to a server with a missing key, the harness makes no tool call. It returns the failure `media-key-missing` with the server, the variable, `get_key_url`, `steps`, and the sentence "Add the key in the editor under Tools, or run `yumekit keys set <VARIABLE>`."

## What the editor shows

The engine gives the editor the same data as `list_media_tools`, and three operations: save a key, remove a key, and test a server.

1. **Tools page.** One row for each server: its label, where it runs, what it makes, and its state (ready, needs a key, or failed to start with the reason).
2. **Key guide.** A server that needs a key shows `steps`, a button that opens `get_key_url`, and one field for the value. The field hides the value. After the save, the editor shows only that the key is set, and where it comes from.
3. **Test.** A button calls `describe_media_server` and one free request of the provider that proves the key, when the server has one. The tool for it is `check_key`. It has no input and returns `{ valid: boolean, message: string }`. A server without `check_key` shows no test button. The client call is `MediaTools.checkKey(server)` of document 06. `tools/openai-media` sends `GET /v1/models` with the key: status 200 is valid, 401 or 403 is not valid, and each other answer is a failure.
4. **Model picker.** Where a person makes or remakes an asset, the editor shows each model of that capability from each ready server, grouped by server. A model of a server that needs a key is visible and opens the key guide.
5. **Settings form.** The form comes from `settings` of the selected model. Next to the button, the editor shows the price for the selected values, from `prices`.
6. **Try again with another model.** An asset record keeps its server, model, and input. A person can select another model or other settings and make the asset again. The clips that use the asset keep their place.
7. **Defaults.** A person sets the default server and model for each capability. The editor writes it to `defaults` of `media-tools.json`. `defaults` accepts `"video": { "server": "fal", "model": "..." }` in addition to a server name.

## Bundled video servers

The hosted video servers use a key from the media key store.

| Folder                | Runs   | Key               | Models at the start                                                                      |
| --------------------- | ------ | ----------------- | ---------------------------------------------------------------------------------------- |
| `tools/gemini-media`  | Hosted | `GEMINI_API_KEY`  | `gemini-omni-1.2-flash`                                                                  |
| `tools/fal-media`     | Hosted | `FAL_KEY`         | 21 video, 8 picture, 4 sound effect, 10 talking clip, and 9 sharper models (document 16) |
| `tools/sand-media`    | Hosted | `SAND_API_KEY`    | `magi-2` of Sand AI (document 16, "Details of the fal video update and MAGI-2")          |
| `tools/beatapi-media` | Hosted | `BEATAPI_API_KEY` | 21 models from the public BeatAPI Video API                                              |
| `tools/xai-media`     | Hosted | `XAI_API_KEY`     | `grok-imagine-video-1.5` and `grok-imagine-video-1.5-lite`                               |

### `tools/fal-media`

- fal hosts many video models behind one key. The server has one catalog entry for each fal endpoint that it supports. A catalog entry maps the convention inputs to the fields of that endpoint.
- The first entries are `bytedance/seedance-2.5/us/text-to-video` and `bytedance/seedance-2.5/us/image-to-video`. The server selects the image endpoint when the request has `first_frame_path`.
- From the fal model pages and their `llms.txt` pages: `duration` is a string from `"4"` to `"30"`, or `"auto"`. `resolution` is `480p`, `720p` (the default), `1080p`, or `4k`. `generate_audio` is true by default. `end_image_url` is the last frame, and only the image endpoint has it. The text endpoint takes `aspect_ratio` as `auto`, `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, or `9:16`. The image endpoint always uses `auto`, so the clip takes the shape of the first frame. Neither endpoint takes reference images.
- The price for one second is 0.2205 US dollars at 480p, 0.4730 at 720p, 1.164 at 1080p, and 1.840 at 4K. The price is the same with and without sound.
- The result has `video.url` and `seed`, and no size or length. The server reads the size and the length from the header of the MP4 file. If it cannot read them, it reports the requested length and no size.

How the server maps the convention inputs:

| Convention input                | fal field        | Rule                                                                                 |
| ------------------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `prompt`                        | `prompt`         | Unchanged                                                                            |
| `duration_seconds`              | `duration`       | A whole number from 4 to 30, sent as a string. Other values are rejected             |
| `resolution`                    | `resolution`     | One of the four values. `720p` by default                                            |
| `with_audio`                    | `generate_audio` | True by default                                                                      |
| `width_pixels`, `height_pixels` | `aspect_ratio`   | Text endpoint only. The nearest shape by the ratio of the sides. `16:9` with no size |
| `first_frame_path`              | `image_url`      | Uploaded first. Selects the image endpoint                                           |
| `last_frame_path`               | `end_image_url`  | Uploaded first. Needs `first_frame_path`                                             |
| `reference_image_paths`         | none             | Rejected                                                                             |

The server always sends `output_format: "mp4"`. It reads each image file before the first request, and rejects a file that is not PNG, JPEG, or WebP, or that is larger than 30 MB.

The endpoints that the server uses, from `fal.ai/docs/api-reference/inference-api` and its queue pages:

| Step           | Request                                                                                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication | Header `Authorization: Key <FAL_KEY>` on each request to `queue.fal.run`, `rest.fal.ai`, and `api.fal.ai`                                                            |
| Upload, step 1 | `POST https://rest.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3` with `{ "file_name", "content_type" }`. The answer has `upload_url` and `file_url`        |
| Upload, step 2 | `PUT <upload_url>` with the bytes and `Content-Type`, and with no key. `file_url` is the value for the model                                                         |
| Submit         | `POST https://queue.fal.run/<endpoint id>` with the fields as JSON. The answer has `request_id`, `status_url`, and `response_url`                                    |
| Status         | `GET <status_url>`. Status 202 with `IN_QUEUE` or `IN_PROGRESS`, then 200 with `COMPLETED`. A failed request is also `COMPLETED`                                     |
| Result         | `GET <response_url>`. It returns the output, or the error of the model (for example 422 with a `detail` list)                                                        |
| Download       | `GET <video.url>` with no key                                                                                                                                        |
| `check_key`    | `GET https://api.fal.ai/v1/models/pricing?endpoint_id=<text endpoint id>`. It needs a key with any permission, and it runs no model. 401 or 403 means a rejected key |

- The upload flow is on the page `fal.ai/docs/documentation/model-apis/file-access-controls`. The fal CDN page says that a model takes a file as a URL.
- The server uses `status_url` and `response_url` from the answer, as the fal documents tell. It sends the key only to `queue.fal.run` and `queue.falrun.com`, and rejects another host.
- The server polls every 5 seconds, for at most 550 seconds in total (110 polls), so it stops before the default `toolTimeoutSeconds` of 600. The failure then gives the fal request id and says that fal can still finish and bill the request. It sends an MCP progress notification after each poll that is not complete, when the client asks for progress. A failure message names the fal request id.
- A failure message never holds the key. The server replaces the key value with `[FAL_KEY]` in each failure text.
- Document 16 adds the other video models and the picture models. Each entry names its model pages as its sources, and a test checks each request body against the recorded schema of its page.

## Sarvam AI speech

- The server name is `sarvam`. It reads `SARVAM_API_KEY` from the same key store as the other media servers.
- Bulbul v4 Flash is the default model. Bulbul v3 is also available. The catalog lists selected v4 voices, and the tool accepts every speaker in the REST reference for its model.
- Set `language_code` to the language of the script, such as `hi-IN` for Hindi. The default is `en-IN`. When yumekit records the voice again, it keeps the language of the old voice.
- The server sends `voice` as `speaker` and `speed` as `pace`. Send a script section of 2,500 characters or fewer. The server decodes the WAV file and reads its length. It returns no word times.
- The key check lists models with `GET /v2/models` and uses no credits. The speech request consumes credits. When credits run out, the provider returns HTTP 402.
- The prices use the Sarvam AI pay-as-you-go rates of ₹1 and ₹3 for 1,000 characters The USD estimates use the FBIL rate of ₹93.9234 per USD.

Sources are the [REST reference](https://docs.sarvam.ai/api-reference/text-to-speech/convert), [model list reference](https://docs.sarvam.ai/api-reference/chat/models-v2), [pricing page](https://docs.sarvam.ai/api/getting-started/pricing), and [FBIL](https://www.fbil.org.in/).

## ElevenLabs speech

The lead can use the ElevenLabs connector of the person with no key (document 23, "Speech from a connector"). The server `elevenlabs` is the second path: it needs a key, and it gives exact word timings in one call.

- The server reads `ELEVENLABS_API_KEY`, or uses the media gateway. It sends the key in the header `xi-api-key`.
- `generate_speech` sends `POST /v1/text-to-speech/{voice_id}/with-timestamps?output_format=pcm_24000`. The answer has `audio_base64` and `alignment`: the characters of the text with the start and the end of each one, in seconds.
- The server writes the 16-bit mono PCM at 24 kHz as a WAV file, and reads its length from the number of bytes. A 44.1 kHz format needs the Pro plan, so the server asks for 24 kHz on every plan.
- It joins the characters between two spaces into one word. With `pronunciations`, it sends the spelling of each word and gives the time of the spelling to the word of the script. When the count of the words differs, or the answer has no `alignment`, the result has no `words`, and the harness spreads the words over the speech.
- `voice` is a voice id. `describe_media_server` lists the voices of the account with `GET /v2/voices?page_size=100`, cloned, professional, and designed voices first. The first one is the default. With no voice in the call, the server uses that default.
- `speed`, `stability`, `similarity_boost`, and `style` go into `voice_settings`. The server refuses `instructions`. Eleven v3 and v4 read audio tags such as `[whispers]` in the text.
- `language_code` is an ISO 639-1 code. Eleven Multilingual v2 takes none, so the server refuses it for that model.
- The key check is `GET /v1/models`. Used up credits are a usage limit (document 06, rule 2).

| Model                    | Default | Characters in one request | Price for 1,000 characters |
| ------------------------ | ------- | ------------------------- | -------------------------- |
| `eleven_multilingual_v2` | Yes     | 10,000                    | 0.08 US dollars            |
| `eleven_v4`              | No      | 100,000                   | 0.08 US dollars            |
| `eleven_v3`              | No      | 5,000                     | 0.08 US dollars            |
| `eleven_flash_v2_5`      | No      | 40,000                    | 0.04 US dollars            |

The server also has the capability `align` with the model `scribe_v2` (document 25). `align_words` sends the audio in a multipart form to `POST /v1/speech-to-text` with `timestamps_granularity` `word`, and keeps the items of the type `word` with their `start` and `end`. The price is 0.20 US dollars for one hour of audio, about 0.0033 for one minute. The cost is an estimate from the end of the last word.

Multilingual v2 is the default, because the reference of the timestamps endpoint names it as its default model. The cost is an estimate from the API prices, which are the same on every plan.

Sources are the [timestamps reference](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps), [voice list reference](https://elevenlabs.io/docs/api-reference/voices/search), [models page](https://elevenlabs.io/docs/overview/models), [speech to text reference](https://elevenlabs.io/docs/api-reference/speech-to-text/convert), [API prices](https://elevenlabs.io/pricing/api), [authentication](https://elevenlabs.io/docs/api-reference/authentication), and the [Cloudflare provider page](https://developers.cloudflare.com/ai-gateway/usage/providers/elevenlabs/).

## BeatAPI video

- The server name is `beatapi`. It checks the key with `GET /v1/usage?period=24h`. The check uses no credits.
- The bundled catalog lists the 21 available models returned by `GET /v1/media/models?media_type=video`.
- Each model lists its resolution, duration, and picture settings. Seedance 2.5 stays the default.
- The server uploads local PNG, JPEG, and WebP files with `POST /v1/files`. It sends each picture in a multipart `file` field to preserve its bytes through Cloudflare AI Gateway. The model receives frames as `images` and reference pictures as `reference_images`.
- Wan 3.0 and Wan 3.0 Prime take a first frame and an optional last frame. They use the selected shape and have no sound switch.
- Veo 3.1 outputs eight seconds with sound. The server defaults to Fast for all input modes. With reference pictures, choose Fast or Lite.
- The model catalog shows estimates from `GET /v1/pricing`. Veo bills by clip. MiniMax H3 and H3 Fast bill 16 to 30 seconds at twice the usual rate. Their 2K clips have a 15-second limit.
- The server sends `POST /v1/videos/tasks` once per clip and polls `GET /v1/tasks/{id}`. It downloads the MP4 and returns the settled US dollar amount when BeatAPI reports it.
- The bundled tool uses the video inputs of the [media tool convention](06-media-tools.md). BeatAPI's live streams and video workflows use other endpoints.

Sources are the [BeatAPI Video API](https://docs.beatapi.io/video-api), [public model list](https://api.beatapi.io/v1/media/models?media_type=video), and [price list](https://api.beatapi.io/v1/pricing).

## xAI video

- The server name is `xai`. The key check lists video models with `GET /v1/video-generation-models` and uses no credits.
- Both models make clips of 1 to 15 seconds from a prompt or a first frame. The default is 8 seconds at 480p.
- Video 1.5 also takes a last frame and up to 14 reference pictures at up to 720p. The server sends local PNG, JPEG, and WebP files as data URLs.
- The server sends `POST /v1/videos/generations` once per clip and polls `GET /v1/videos/{request_id}`. It downloads the MP4 from `vidgen.x.ai`.
- The catalog uses the xAI output rates. The provider also charges $0.01 per input picture. If the response has cost in ticks, the server converts it to US dollars.

Sources are the [video guide](https://docs.x.ai/developers/model-capabilities/video/generation), [REST reference](https://docs.x.ai/developers/rest-api-reference/inference/videos), [price list](https://docs.x.ai/developers/pricing), and [cost tracking reference](https://docs.x.ai/developers/cost-tracking).
