# 23. Media from the connectors of the person

A person can connect a media service to their own agent program, for example the Epidemic Sound MCP server for licensed music and sound effects. The lead uses that connection directly. yumekit takes the file into the project and keeps a record of where it came from. yumekit holds no key for the service and never calls it.

## Decisions

| Id  | Decision                                                                                                                                                      | Why                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| N1  | The lead calls a connected service with the connection of the person: OAuth in Claude, or a key that the person gave to their agent program                   | The lead is the creator (document 19). The person signs in once, in the program that they already use                     |
| N2  | yumekit stores no key, token, or sign-in of a connected service, and its MCP tools never take one                                                             | P5 of document 10 holds. A connector keeps its own sign-in                                                                |
| N3  | The lead downloads the file with its own tools, then calls `import_asset` with the local path                                                                 | The harness makes no network call for a creative step. The output of a download tool differs from one service to the next |
| N4  | `import_asset` takes an optional `origin`: the service, the id of the item, its title, its creators, the part, and the license words of the service           | The person can find the track and its license again, for example to answer a copyright claim on a video site              |
| N5  | Music from a service goes into the film with the same tools as other music: `check_music`, `replace_music`, `set_tempo`, and `place_sound` for a sound effect | One way to place music. The checks of document 20 apply to it                                                             |
| N6  | For Epidemic Sound, yumekit uses the MCP server of the person, and not the Epidemic Sound API                                                                 | The MCP server is for agents on the machine of a subscriber. The API is a separate product with its own license and plans |

## Which runs see a connector

- The lead in the editor with Claude Code and "Ask me when it needs to" (L2 of document 12) loads the setup of the person. A connector of the person is there, also a connector that the person added in claude.ai. A call of a connector tool goes through the permission check of that run.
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
};
```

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
