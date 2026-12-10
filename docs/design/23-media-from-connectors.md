# 23. Media from the connectors of the person

A person can connect a media service to their own agent program, for example the Epidemic Sound MCP server for licensed music and sound effects. The lead uses that connection directly. yumekit takes the file into the project and keeps a record of where it came from. yumekit holds no key for the service and never calls it.

## Decisions

| Id  | Decision                                                                                                                                                                                          | Why                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | The lead calls a connected service with either the person's own agent OAuth connection or an Epidemic Sound MCP key or media gateway configured in yumekit Settings                               | The lead is the creator (document 19). Epidemic Sound limits OAuth 2.1 to a fixed allowlist of clients, so yumekit connects with the person's MCP key, 1Password reference, or Cloudflare AI Gateway route |
| N2  | yumekit never passes a connector key through a harness MCP tool or chat record. When configured in Settings, the engine passes the remote MCP config to the lead in a private mode 0600 temp file | P5 of document 10 holds. Secrets never appear in chat logs, project files, or process arguments                                                                                                            |
| N3  | The lead downloads the file with its own tools, then calls `import_asset` with the local path                                                                                                     | The harness makes no network call for a creative step. The output of a download tool differs from one service to the next                                                                                  |
| N4  | `import_asset` takes an optional `origin`: the service, the id of the item, its title, its creators, the part, and the license words of the service                                               | The person can find the track and its license again, for example to answer a copyright claim on a video site                                                                                               |
| N5  | Music from a service goes into the film with the same tools as other music: `check_music`, `replace_music`, `set_tempo`, and `place_sound` for a sound effect                                     | One way to place music. The checks of document 20 apply to it                                                                                                                                              |
| N6  | For Epidemic Sound, yumekit uses the MCP server of the person, and not the Epidemic Sound API                                                                                                     | The MCP server is for agents on the machine of a subscriber. The API is a separate product with its own license and plans                                                                                  |
| N7  | A voice from a service enters with `import_asset`, `speech` (its words), and `origin` (the service, the generation, the model, the voice, and the credits)                                        | Captions, the script check, and `replace_narration` need the words. The person can find the take again                                                                                                     |
| N8  | The bundled server `elevenlabs` stays as a second path with a key                                                                                                                                 | It gives exact word timings in one call, and a Codex or Cursor lead, which loads no connector, can use it                                                                                                  |

## Which runs see a connector

- The lead in the editor with Claude Code and "Ask me when it needs to" (L2 of document 12) loads both the person's own Claude connectors and Epidemic Sound when `EPIDEMIC_SOUND_MCP_KEY` or the Cloudflare AI Gateway route `custom-epidemic-sound` is configured in Settings. The engine writes the remote MCP server definition to a mode `0600` temp file for that turn and deletes it when the turn ends.
- A run with "Only yumekit's tools", a Codex lead, a Cursor lead, the critic, and the helpers load only the server `yumekit`. They see no connector.
- An agent program that the person connects with `yumekit agent connect` (document 11) has the yumekit tools and each connector of the person.

## The lead passage

The lead and the MCP reader get [music-services.md](../../skills/yumekit/references/music-services.md). It says when to use a connected service, to ask once before the first download of a project, how to fit the length with an edit of the service, and how to import and place the file. It names the Epidemic Sound tools as an example.

## The record of the origin

```ts
type ImportOrigin = {
  service: string;
  itemId: string;
  title?: string;
  creators?: string[];
  part?: string;
  license?: string;
  model?: string;
  voice?: string;
  credits?: number;
};
```

- `model`, `voice`, and `credits` record a voice that a service made. `credits` is the number that the service reported.
- `origin` is an optional field of the source `import` of an asset (document 03). A project with no origin loads as before.
- Each text is 1 to 200 characters after a trim, and `license` is up to 500. `creators` has 1 to 20 names. The store refuses another value, and `import_asset` then adds no asset.
- `part` says which part of the item the file is, for example "full mix", "drums stem", or "60 second edit". Each stem is its own asset.
- `list_assets` gives the origin with wire names (`item_id`). `get_work` gives one line: `from Epidemic Sound item <id>, "<title>", by <creators>, <part>, license: <words>`.

## Facts of the Epidemic Sound MCP server

From the [MCP server documents](https://developers.epidemicsound.com/docs/mcp/) and the [product page](https://www.epidemicsound.com/tools/mcp/):

- The address is `https://www.epidemicsound.com/a/mcp-service/mcp`, over Streamable HTTP. A request with no sign-in gets 401 with the header `WWW-Authenticate` that names its OAuth resource metadata.
- Sign-in is OAuth for an allowlist of known clients (Claude, ChatGPT, Cursor, and others), or the header `Authorization: Bearer <key>` with an MCP server API key. The person makes the key in Account, API keys of the Epidemic Sound site. A key of the Developer Portal does not work there. A key is for one account, and the person must not share it.
- The server is for "AI clients and agents on your own machine, using your own Epidemic Sound account and subscription". The product page says that it is "a new way to reach your Epidemic Sound account, not a new license".
- A free account can search and preview. A download needs an active paid subscription.
- Music: `SearchRecordings` (filters include genre, mood, BPM, and key), `SearchSimilarToRecording`, and `DownloadRecording`, which also gives the stems of a track. Sound effects: `SearchSoundEffects`, `SearchSimilarToSoundEffect`, and `DownloadSoundEffect`.
- `EditRecording` makes an edit of a track to a length of up to 5 minutes. `PollEditRecordingJob` gives `COMPLETED` or `FAILED` and the edit id, and `DownloadRecordingEdit` takes the job id and the edit id. An edit is one full mix. The documents say that `PollEditRecordingJob` can be missing on some connections, OAuth included.
- The server is in beta. The documents give no rate limits and no schema of the download result.

## Speech from a connector

The lead and the MCP reader get [voice-services.md](../../skills/yumekit/references/voice-services.md). A person adds the hosted ElevenLabs server to Claude Code with `claude mcp add --transport http elevenlabs https://api.elevenlabs.io/v1/mcp`, and signs in with OAuth in `/mcp`. The steps of the lead:

1. `creative_list_voices` finds the voice, also a cloned voice of the person.
2. `creative_generate_speech` takes the text, `voice_id`, `model_id`, and `generations_count: 1`. It returns `flow_id` and `session_ids` at once. It spends credits, and a second call starts a second charge.
3. `creative_get_flow_run_status` waits until `all_completed` or `has_failures`.
4. `creative_get_generations` gives a signed `full_res_url` for each generation, and spends no credits.
5. The lead downloads the file with its own tools, and calls `import_asset` with `speech` and `origin` (document 05).

Rules:

1. The descriptions of the connector tools give no word timings for speech. `import_asset` then spreads the words over the speech in the file. For exact timings, the lead can give `words` from a transcription of the connector, which costs credits, or use the server `elevenlabs` (document 10, "ElevenLabs speech").
2. The spending limit of document 15 counts only calls of media servers. The service bills a connector call to the plan of the person, and the asset keeps `credits`.

Sources are the [hosted MCP server page](https://elevenlabs.io/docs/eleven-agents/operate/hosted-mcp) and the tool descriptions of the server.
