# 05 Harness MCP tools

The harness is one MCP server. Any MCP client can be the brain. Package: `@yumekit/harness-mcp`.

```ts
function createHarnessServer(options: {
  store: ProjectStore;
  mediaTools: MediaTools;
}): McpServer;
```

`yumekit mcp --project <folder>` opens the project, connects the media tools, and serves the harness over stdio.

## Rules for each tool

1. A tool states an intent. No tool reads or writes an arbitrary file.
2. A tool that changes the project builds edits and calls `applyEdits` one time. It has no other way to change files.
3. A result has `structuredContent` with the data and one short text line for a person.
4. A failure is a result with `isError: true` and `{ kind, message, hint }`. The hint tells the agent what to do next. One exception: when an input does not match the schema of a tool, the MCP SDK answers before the tool runs. That answer has a message that names the field, and no `kind`.
5. Each field name in a result uses `snake_case`, so an agent can send a result back as an input. Kit props keep the names of their schema.
6. A success result has the data as `structuredContent` and also as JSON text, because some clients show only text to the model.
7. Input names use `snake_case`. Time is in frames. A tool that takes seconds says so in the field name. With a tempo, each frame input of a timeline or clip tool also has a twin in beats (document 19).
8. Each input has a schema with a description. The agent learns the tool from the schema, so the description states units and limits.

## Tools

### Read

| Tool               | Input                                  | Result                                                                                                                                                                            |
| ------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_work`         | `part?`, `scene_ids?`, `shared_names?` | The whole video as one text: the story, the shared code, each scene with its props and code, each timeline in beats and frames, and the assets (document 19, K8)                  |
| `get_project`      | none                                   | Name, frame rate, `video_style`, look, calm, outputs with their `platforms`, script, bible, a list of scenes (id, title, kind), the length of each timeline, and the revision     |
| `get_scene`        | `scene_id`                             | The scene record, and the code of a module scene                                                                                                                                  |
| `get_timeline`     | `output_id`                            | All tracks and clips of the output, with `off` for each track                                                                                                                     |
| `list_assets`      | `kind?`                                | Each asset record. Word timings are not included                                                                                                                                  |
| `get_asset_words`  | `asset_id`                             | The word timings of a speech asset, from `readAssetWords`                                                                                                                         |
| `list_kit_scenes`  | none                                   | Each kit scene: name, purpose, and the schema of its props, and each look with one line                                                                                           |
| `get_scene_guide`  | none                                   | The reference for custom scene code: the contract, the hooks, the animation functions, the rules, Motion design (document 17), the camera moves (document 16), and three examples |
| `get_story_guide`  | none                                   | The director's guide for a film with AI video: the plan, the sheets, picture and video prompts, natural motion, and the review (document 20)                                      |
| `list_media_tools` | none                                   | Each connected media server, its capabilities, its description, and the state of each key, and `generated_video` of document 09                                                   |

### Write the story

| Tool                 | Input                                                                                                                      | Edit                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `set_script`         | `script`                                                                                                                   | `setScript`                                                                          |
| `set_project_name`   | `name` (1 to 40 characters, document 18)                                                                                   | `setProjectName`                                                                     |
| `set_bible`          | `style`, `palette`, `cast`, `voice`                                                                                        | `setBible`                                                                           |
| `set_look`           | `look?`, `calm?`, `colors?`, `font?` (one or more, document 19)                                                            | `setLook`                                                                            |
| `put_cast_member`    | `cast_id`, `kind`, `name`, `description`, `facts?`, `reference_asset_ids?`, `looks?` (doc. 16 and 20)                      | `setBible`                                                                           |
| `remove_cast_member` | `cast_id`                                                                                                                  | `setBible`                                                                           |
| `set_story`          | `premise`, `world`, `world_rule`, `characters`, `opposing_force`, `arc`, `unknown_at_end`, `form?`, `approval?` (C44, C59) | `setBible`                                                                           |
| `set_story_plan`     | `form?`, `logline`, `want`, `obstacle`, `change`, `shots` with `story_fact?` and `cast_looks?` (document 20)               | `setBible`                                                                           |
| `add_output`         | `output_id`, `label`, `width_pixels`, `height_pixels`                                                                      | `addOutput`                                                                          |
| `remove_output`      | `output_id`                                                                                                                | `removeOutput`                                                                       |
| `add_platform`       | `platform_id`                                                                                                              | `setOutputPlatforms`, or `addOutput` and `copyTimeline`                              |
| `remove_platform`    | `platform_id`                                                                                                              | `setOutputPlatforms`, or `removeOutput`                                              |
| `put_scene`          | `scene_id`, `title`, `notes?`, then either `kit_component` and `props`, or `code` and `props`                              | `putScene`                                                                           |
| `remove_scene`       | `scene_id` or `scene_ids` (document 19)                                                                                    | `removeScene` for each scene, in one change                                          |
| `set_video_style`    | `video_style` (`graphics`, `ai-video`, `mix`)                                                                              | `setVideoStyle`                                                                      |
| `set_checks`         | `checks` (`draft`, `critic`, document 20, C60)                                                                             | `setChecks`                                                                          |
| `set_tempo`          | `tempo` (60 to 200, document 19)                                                                                           | `setTempo`                                                                           |
| `put_shared_code`    | `name`, `code` (document 19)                                                                                               | `putSharedCode`                                                                      |
| `set_fonts`          | `fonts` with `asset_id`, `family`, `weight?`, `style?`, and `look_font?` (document 19)                                     | `setFonts`, and `setLook` for `look_font`                                            |
| `put_work`           | `shared_code?`, `scenes?`, `timelines?`, `frame?`, `remove?`, `remove_person_work?` (doc. 19)                              | `putSharedCode`, `putScene`, `setFrame`, `setTimeline`, `removeScene`, `removeAsset` |
| `edit_scenes`        | `code_edits?` (`scene_id` or `shared_name`, `old_text`, `new_text`, `replace_all?`), `prop_changes?` (document 25)         | `putSharedCode`, `putScene`, in one change                                           |

`set_video_style` follows the section "The video style" of document 15. `get_project` gives `graphics` for a project with no value. The descriptions of both tools say what each style means, and tell the agent to change the style only when the person asks.

`set_story_plan` also takes `chapters` (document 21, T6). `set_chapters` takes every chapter in film order (`chapter_id`, `title`, `shot_ids`) and makes the edit `setChapters`. When a chapter or a shot moves to another place, the same call also puts the shots of the plan in the new order with `setBible` and the scenes row of each output with `setTimeline` (document 21, "Details of changes by hand"). `set_approve_pictures_first` takes `approve_pictures_first` and makes the edit `setApprovePicturesFirst` (document 21, T10). Its description tells the agent to change it only when the person asks.

The Board adds these tools ([document 22](22-board-and-cut.md#format-changes)). `set_chapter_text` takes `chapter_id` and `paragraphs` and makes `setChapterText`. `set_shot_name` takes `shot_id` and `name` and makes `renameShot`. `set_asset_label` takes `asset_id` and `label` and makes `setAssetLabel`. `set_shot_lock` takes `shot_id` and `locked` and makes `setShotLock`; `set_shot_look` takes `shot_id`, `light`, and `color` (each may be `null`) and makes `setShotLook`; only the person locks or unlocks a shot, so a call by the AI fails with `shot-is-locked`. `set_story_plan` takes `name` on each shot and `paragraphs` on each chapter, and keeps the earlier name, lock, and paragraphs when they are left out. `generate_assets` refuses a request whose `shot_id` names a locked shot. `discard_asset` takes `asset_id` and `discarded` and makes `setAssetDiscarded`. `generate_assets` takes `draft` for a video, and the asset gets `draft: true` ([document 22](22-board-and-cut.md#draft-clips-b10)).

The Cut adds `split_clip` (`output_id`, `clip_id`, `at_frame`, `new_clip_id`), which makes `splitClip`, and `crop` on `update_clip` (`center_x`, `center_y`, `zoom`, or `null` to remove it), which sets `crop` on a scene clip of one output ([document 22](22-board-and-cut.md#the-cut-b8)).

`set_checks` follows document 20, C60. `get_project` and `get_work` give `draft` for a project with no value. The person picks it in Settings, and the description tells the agent to change it only when the person asks.

`add_platform` and `remove_platform` follow the section "Platforms" of document 13. Each call is one `applyEdits` call, so it is one undo step. `add_output` is for a custom size. The descriptions of `add_output` and `add_platform` tell an agent this.

- `add_platform` puts the platform on the output that has its size. With no such output, it adds the output of the catalog, with the id and the size of the platform, and copies the timeline of the output with the nearest ratio of width to height. The distance is the difference of the two ratios. On a tie, the first output in project order wins.
- `add_platform` changes nothing for a platform that an output has. It returns that `output_id` and the current revision.
- `remove_platform` returns `not-found` when no output has the platform.

Before `put_scene` sends its edit, the harness checks the scene. For a kit scene, it validates the props against the schema from `@yumekit/scene-kit/schemas`. For a module scene, it calls `checkSceneCode` from `@yumekit/render`. If the check fails, the tool returns the compiler message and changes nothing.

### Timeline

| Tool                 | Input                                                                                                                                                                               | Edit                                                                                                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `set_timeline`       | `output_id`, `tracks`, `remove_person_work?`                                                                                                                                        | `setTimeline`                                                                                                                                                                  |
| `add_clip`           | `output_id`, `track_id`, the clip fields                                                                                                                                            | `addClip`                                                                                                                                                                      |
| `update_clip`        | `output_id`, `clip_id`, the fields to change                                                                                                                                        | `updateClip`                                                                                                                                                                   |
| `remove_clip`        | `output_id`, `clip_id`, `remove_person_work?`                                                                                                                                       | `removeClip`                                                                                                                                                                   |
| `copy_timeline`      | `from_output_id`, `to_output_id`, `remove_person_work?`                                                                                                                             | `copyTimeline`                                                                                                                                                                 |
| `place_narration`    | `output_id`, `asset_id`, `start_frame`, `with_captions?`, `partial?`                                                                                                                | `addClip` for the audio, and `addClip` for a `caption-words` scene on the top scene track                                                                                      |
| `place_video`        | `output_id`, `asset_id`, `start_frame?`, `duration_frames?`, `replace_clip_id?`, `focus?`, `sound_gain_decibels?`, `quiet_voice?`, `remove_person_work?`, `person_chose_this_clip?` | `removeClip` for a replaced clip, `putScene` for a `video-clip` scene, `addClip` for the scene, `addClip` for the sound, and `updateClip` and `addClip` for the voice under it |
| `place_picture`      | `output_id`, `asset_id`, `replace_clip_id`, `remove_person_work?`                                                                                                                   | `removeClip` for the replaced clip and the sound of its video, `putScene` for an `image-pan` scene, and `addClip` for the scene                                                |
| `place_sound`        | `output_id`, `asset_id`, `start_frame`, `gain_decibels?`                                                                                                                            | `setTimeline` for a new `sounds` track, and `addClip` for the sound                                                                                                            |
| `replace_narration`  | `text?`, `voice?`, `server?`, `model?`, `pronunciations?`, `asset_id?`, `output_ids?`, `with_captions?`                                                                             | `addAsset` from `generate_asset`, `putScene` for the captions, and `setTimeline` for each output                                                                               |
| `replace_music`      | `prompt?` or `asset_id?`, `server?`, `model?`, `gain_decibels?`, `start_seconds?`, `output_ids?`                                                                                    | `addAsset` from `generate_asset`, and `setTimeline` for each output                                                                                                            |
| `set_ducking`        | `track_id`, `under_track_id?`, `depth_db?`, `threshold_db?`, `attack_ms?`, `release_ms?`, `output_ids?`                                                                             | `setTimeline` for each output that has both tracks, with `duckUnder` and `ducking` on the track (document 25)                                                                  |
| `tighten_voice`      | `asset_id`, `new_asset_id?`, `longest_pause_seconds?`, `silence_db?`, `speed?`, `normalize_loudness?`, `loudness_lufs?`, `true_peak_db?`, `loudness_range?`, `words_file?`          | `addAsset` for the tighter voice, with its moved word timings (documents 25 and 26)                                                                                            |
| `replace_voice_span` | `asset_id`, `start_seconds`, `end_seconds`, `new_audio_path?` or `new_audio_asset_id?`, `new_text?`, `new_words_file?`, `new_asset_id?`, `fade_ms?`                                 | `addAsset` for the fixed voice, with its spliced word timings (document 26)                                                                                                    |
| `cut_clip`           | `asset_id`, `new_asset_id?`, `start_seconds?`, `end_seconds?`, `keep_sound?`, `hide_regions?`                                                                                       | `addAsset` for the clip or the safe picture (document 26)                                                                                                                      |
| `fit_clip_to_voice`  | `clip_asset_id`, `voice_asset_id`, `new_asset_id?`, `clip_words_file?`, `anchors?`                                                                                                  | `addAsset` for a silent clip whose timing follows the voice, with where to start it (document 25)                                                                              |
| `set_captions`       | `output_id`, `asset_id?`, `style?`                                                                                                                                                  | `putScene` for one `caption-words` scene with `style` for each voice, and `setTimeline` with one caption clip on each voice clip, on the caption track (document 25, F17)      |
| `undo`, `redo`       | none                                                                                                                                                                                | The store operation                                                                                                                                                            |

`set_timeline` is the tool for a first build, because an agent can state the whole timeline in one call. For a later change, the agent uses the smallest tool: `replace_narration`, `replace_music`, or a clip tool (document 18, F12). `set_timeline`, `put_work`, `copy_timeline`, `remove_clip`, and `place_video` refuse a call of an agent that would remove what the person made, with `would-remove-the-work-of-the-person` (document 18, F11). The clip tools serve small changes. `update_clip` can also change the scene of a scene clip or the asset of an audio clip. So one output can show a different scene in the same place.

What the first agent run could not learn from the descriptions, and each description must now say:

- `list_media_tools` marks the sample server as a test server that draws the prompt as text and makes a tone for speech.
- `image-pan` cuts the image to the shape of the output, so a wide image loses its sides in a tall output.
- `image-pan` has its own caption at the top. It is not the narration caption.
- `place_narration` and `copy_timeline` name the tracks and the clip ids that they make.

`place_narration` puts a speech asset on the first audio track other than `video-sound`, for its full length. A voice shorter than two thirds of the video fails with `narration-too-short`, unless the call gives `partial: true`. A voice of the server `sample` gets no captions. `set_timeline` and `copy_timeline` keep the transition of a clip with the same id when the call gives none, and give `kept_transitions`. `get_project` gives `voice_matches_script`. Document 18 has the rules of these four points. With `with_captions`, it also adds a `caption-words` scene and a clip that matches the audio clip, as document 08 requires. It creates the audio track and the caption track when the output has none. All of it is one edit batch, so one undo removes it.

`quiet_voice` follows "Details of the talking clips" of document 16.

If the person chooses a clip, `person_chose_this_clip` accepts their words. When needed, `place_video` stores the choice on the design check in the same edit batch. A later change or drop verdict in a take takes precedence. The story plan retains the critic's findings.

A clip of a shot whose people have a look needs a design check (document 20, C54 and C61): by the lead with `check_design`, by the critic in `review_clip`, or the words of the person. With none, `place_video`, `set_timeline`, and `put_work` refuse it with `design-not-checked`. A clip whose design check found a break shows only its clean part: the three tools refuse a placement that shows the clip past `clean_until_seconds` with `design-break-in-range`, and a clean part under 1.2 seconds in any placement. `person_chose_this_clip` of `place_video` opens both, and the design check stores the words as `personKept`. `set_timeline` and `put_work` honor a stored choice.

`place_sound` puts an audio asset, usually a sound effect, on the track `sounds` of an output, as document 16 says in "Details of the new kinds of media". `place_narration` never uses a `sounds` track.

`place_video` shows a video asset in an output, as document 09 says. The scene id is `video-` followed by the asset id. The scene clip goes on the first scene track that is not a caption track, or on a new scene track `scenes` below the others. The sound clip goes on the audio track `video-sound`, at -12 decibels by default, and is never longer than the video. `sound_gain_decibels` set to `off`, or an asset without `hasAudio`, adds no sound clip. With `replace_clip_id`, the tool removes that scene clip, and the sound clip of its video when the clip shows a `video-clip` scene. The video then starts at the start frame of that clip with its length, unless `start_frame` or `duration_frames` are given. A call needs `start_frame` or `replace_clip_id`. All of it is one edit batch, so one undo brings back the replaced clip.

`place_picture` shows an image asset in the place of one scene clip (document 21, "Details of changes by hand"). The scene id is `picture-` followed by the asset id, with the kit scene `image-pan`. The new clip keeps the start, the length, and the transition of the replaced clip, and the tool removes the sound clip of a replaced video. A picture that the person dropped or asked to change in a take fails with `picture-not-approved`. A picture of a shot whose people have a look needs a design check (`design-not-checked`), and a broken design fails with `design-break-in-range`.

### Direct changes to scenes

| Tool                   | Input                                                  | Edit                                                                |
| ---------------------- | ------------------------------------------------------ | ------------------------------------------------------------------- |
| `resize_scene_clip`    | `output_ids?`, `clip_id`, `duration_frames`            | `setTimeline` for each changed output                               |
| `move_scene_clip`      | `output_ids?`, `clip_id`, `to_index`                   | `setTimeline` for each changed output                               |
| `remove_scene_clip`    | `output_ids?`, `clip_id`                               | `setTimeline` for each changed output                               |
| `duplicate_scene_clip` | `output_ids?`, `clip_id`                               | `putScene` for each copy, and `setTimeline` for each changed output |
| `set_track_off`        | `output_ids?`, `track_id`, `off`                       | `setTimeline` for each changed output                               |
| `set_transitions`      | `output_ids?`, `clip_ids?`, `kind`, `duration_frames?` | `setTimeline` for each changed output                               |

The four scene clip tools change the scenes row of document 03, as document 13 says in "Direct changes to scenes". With no `output_ids`, a tool changes each output that has a clip with `clip_id` on its scenes row. Only the clips of the row move. Each tool is one edit batch, so one undo reverts the change in each output. The result has `output_ids`, `scenes_rows`, and `voice_may_not_match`. It is `true` when a changed output has an audio clip of an asset with word timings. The descriptions tell the agent to use these tools in place of `update_clip` and `remove_clip` to change the length, the order, or the set of scenes.

`set_track_off` switches a track off or on in each output that has it. `get_timeline` shows `off` for each track, and `set_timeline` accepts it.

`set_transitions` sets the transition of document 17 on the clips of the scenes row. The section "Details of transitions" of document 17 gives its rules.

### Media

| Tool                  | Input                                                                                                                                                                                                                                                                                                          | What it does                                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `generate_asset`      | `asset_id`, `capability` (`image`, `speech`, `music`, `video`, `sound-effect`, `talking-clip`, `sharper`), `server?`, `model?`, `input`, `reference_asset_ids?`, `cast_ids?`, `first_frame_asset_id?`, `last_frame_asset_id?`, `camera_move?`, `media_asset_id?`, `voice_asset_id?`, `voice_part?`, `shot_id?` | Calls the media tool, then adds the asset with its source record                                                                                                                   |
| `generate_assets`     | `calls`: 1 to 8 inputs of `generate_asset`                                                                                                                                                                                                                                                                     | Runs the calls at the same time and waits for all of them. Each call keeps every rule of `generate_asset` and answers on its own (document 20, "Details of work at the same time") |
| `import_asset`        | `asset_id`, `kind`, `source_path`, `original_name?`, `marks?`, `origin?`, `speech?`                                                                                                                                                                                                                            | Copies a file of the user into the project and adds the asset                                                                                                                      |
| `remove_asset`        | `asset_id`                                                                                                                                                                                                                                                                                                     | Removes the record of an asset that nothing uses, with the edit `removeAsset`. The file stays                                                                                      |
| `mark_asset`          | `asset_id`, `name`, `region?`, `seconds?`, `remove?`                                                                                                                                                                                                                                                           | Adds, replaces, or removes one named region and time of a video or image asset (document 19)                                                                                       |
| `align_words`         | `asset_id`, `text?`, `words_file?`, `replace_estimate?`                                                                                                                                                                                                                                                        | Stores word timings for a speech asset, from a file at no cost or from a server with `align`, with the edit `setAssetWords`                                                        |
| `set_asset_origin`    | `asset_id`, `origin`                                                                                                                                                                                                                                                                                           | Records where an imported file came from, with the edit `setAssetOrigin` (document 25)                                                                                             |
| `capture_page`        | `url`, `asset_id`, `width_css_pixels?`, `width_pixels?`, `find_texts?`, `wait_seconds?`, `max_height_pixels?`                                                                                                                                                                                                  | One image asset of the whole page, the box of each text, and `sticky_top_pixels` (document 25)                                                                                     |
| `render_html_still`   | `html_path`, `asset_id`, `width_pixels?`, `height_pixels?`, `wait_seconds?`                                                                                                                                                                                                                                    | One PNG image asset of an HTML file of the project (document 26)                                                                                                                   |
| `cut_out_subject`     | `asset_id`, `new_asset_id`                                                                                                                                                                                                                                                                                     | One PNG asset of the subject with a clear background, on macOS (document 25)                                                                                                       |
| `find_public_media`   | `query`, `limit?`                                                                                                                                                                                                                                                                                              | Public domain and CC0 pictures of Wikimedia Commons, each with its author, license, and page (document 25)                                                                         |
| `import_public_media` | `file_title`, `asset_id`, `width_pixels?`                                                                                                                                                                                                                                                                      | One image asset with its origin and `source_url` (document 25)                                                                                                                     |

`generate_asset` saves the tool name, the server and the model that `run` reports, the input, `costUsd`, and `costIsEstimate` in the asset record. With no `server`, the defaults of the media tools configuration apply. A repeated call reuses a file only when the model also matches, if the call names one.

For each server with a description, `list_media_tools` gives `label`, `runs`, `models`, and `keys`. Each key has `variable`, `label`, `get_key_url`, `steps`, and `source` (`environment`, `key-file`, or `missing`). It never gives a value. A server with a description that does not match the schema has `description_failure`. Before a call to a server with a missing key, `generate_asset` and `align_words` return `media-key-missing` with `server`, `variable`, `get_key_url`, and `steps`, and call no tool.

A media tool needs absolute file paths, and an agent knows only asset ids. So `reference_asset_ids` becomes `reference_image_paths` in the tool input, `first_frame_asset_id` becomes `first_frame_path`, and `last_frame_asset_id` becomes `last_frame_path`. An id that is not an image asset is the failure `asset-not-found`, the same kind as each other asset lookup.

For a video, `generate_asset` reads `hasAudio` with `probeMedia`. It uses the size and the length of the probe only when the server reports none. Before a video call, it checks the limit `limits.generatedVideoSeconds` of document 09, with the seconds of the clips that are being made now. A call past the limit is the failure `generated-video-limit-reached` with `used_seconds`, `requested_seconds`, and `limit_seconds`, and the harness calls no tool. `list_assets` shows `has_audio` for a video asset.

`remove_asset` checks the uses of the asset with `assetUsesOf` from `@yumekit/project`: each scene whose props name the asset, each audio clip, and each cast member. If one exists, the failure is `asset-in-use`, and its message names each use. The tool changes nothing then. Otherwise it is one edit, so one undo brings the asset back. The file stays in `assets/files/`, because undo never restores a media file (document 03).

`camera_move` and `last_frame_asset_id` follow "Details of camera moves" of document 16. `key_picture`, `person_chose_this_picture`, `look_id`, `sheet_kind`, and `poses` follow document 20 (C50 to C55). `shot_id`, `sheet_of`, the lessons, the sheets, the design check of the pictures of a clip (`design-not-checked`), the strongest model for sheets and start pictures, and continuity follow document 20. A video call with `first_frame_asset_id` takes no `reference_asset_ids` (`first-frame-only`). The harness sends (document 20, C40) `input.prompt` byte for byte: it adds no art direction, no fact, no lesson, and no sentence of a camera move, and the answer gives `prompt_from_you` and `prompt_characters`. `get_shot_brief` and `list_media_requests` are read tools of document 20 (C39 to C41). `media_asset_id` and the capabilities `sound-effect` and `sharper` follow "Details of the new kinds of media" of document 16. The capability `talking-clip`, `voice_asset_id`, and `voice_part` follow "Details of the talking clips" of document 16.

`speech` of `import_asset` holds `text` and optional `words` in seconds, or `words_file` (document 25, "Word timings from a file"), for audio only. With `words` or `words_file` and no `text`, the harness joins the words as the text. The harness stores `text` as `spokenText` and the word timings in the same edit. With no `words`, it spreads the words over the speech in the file, as for a speech server with no `align`. A word that ends past the audio is the failure `words-not-valid`, and speech with another kind is `speech-not-audio`. In each failure the tool keeps no asset and no file (document 23, "Speech from a connector").

`import_asset` keeps `original_name` as `originalName` of the record. With no value, it keeps the last part of `source_path`. `origin` records the service, the item, and its license for a file from a connector of the person (document 23), or for any file that the person did not make. `item_id` is optional, and the default is the original name. `set_asset_origin` adds or replaces it later.

`import_asset` reads the kind, the size, and the length of the file with `probeMedia` from `@yumekit/render`. So it accepts image, audio, video, and font files. If a speech tool returns word timings, the harness stores them in the same edit. If two calls have the same capability, server, and input, the second call reuses the file of the first and does not call the tool.

### Takes

| Tool         | Input                                                                                                   | Edit        |
| ------------ | ------------------------------------------------------------------------------------------------------- | ----------- |
| `open_take`  | `step`, `chapter_id?`                                                                                   | `openTake`  |
| `ready_take` | `items` (`id`, `note`, `what_to_check?`, `replaces_asset_id?`), `leave_out?`, `next_step_estimate_usd?` | `readyTake` |

A take is one round of the lead's work for one chapter and one step (document 21, T7). While a take is open, `generate_asset` and `generate_assets` add each asset that they make to it with a `fillTake` edit in the same change, except a voice. The person sends a take through the engine (`POST /api/takes/<take id>/send`), not through a tool, so the lead cannot approve its own work.

### Helpers

| Tool          | Input                               | Result                                                                                                                                                                                                             |
| ------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ask_helper`  | `brief`, `scene_ids?`, `asset_ids?` | The text of a helper agent and the list of the scenes and assets that it changed (document 19, K10)                                                                                                                |
| `ask_person`  | `questions` (1 to 20)               | Questions with written answers or optional choices on a card in the chat. The lead ends its turn (document 21, T4)                                                                                                 |
| `tell_person` | `text` (1 to 600 characters)        | What an agent outside the editor does now and why. The chat of the editor shows it between the tool calls of that agent, in order. Returns `shown` and `next` (document 12, "Work of an agent outside the editor") |

`ask_helper` works only through the engine, inside a chat request of the person. In each other session it fails with `no-helper`. `ask_person` works the same way, and fails with `no-chat-request` (document 21, "Details of questions, files, and the chat"). `tell_person` never fails: with no editor, or inside a chat request of the person, it returns `shown: false`, and `next` tells the agent to write in its answer text.

### Reviews by the critic

| Tool             | Input                                                                                   | Result                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `review_clip`    | `asset_id`, `shot_id`                                                                   | The verdict of an independent critic (keep, cut, or redo), its faults, and what did not happen; stored in the shot (document 20, C9)                                                                            |
| `review_sheet`   | `cast_id`, `look_id?`                                                                   | The verdict of the critic on the sheet pictures of a cast entry or one of its looks, stored on the entry with its tries, and the design check of each kit sheet (document 20, C12, C24, C25, C52)               |
| `review_plan`    | none                                                                                    | Advice of the critic on the whole plan, with a difficulty for each shot. Unresolved facts from the person's brief block affected shots. Other faults become notes (document 20, C61)                            |
| `review_start`   | `asset_id`, `shot_id`, `end_picture_asset_id?`                                          | The verdict of the critic on a start picture, and on an end picture with it, before their clip, with the design check; stored in the shot (document 20, C31, C53, C54)                                          |
| `review_several` | `reviews`: 1 to 8 of `review_start`, `review_clip`, or `review_sheet` with their fields | Runs the reviews at the same time and waits for all of them. Each answers on its own (document 20, "Details of work at the same time")                                                                          |
| `check_music`    | `asset_id`                                                                              | The fit of a music track to the music map of the plan, its best start, and warnings, stored in the plan (document 20, C19). With no plan, the start where the level stays most even under the video, not stored |
| `check_design`   | `asset_id` and `shot_id`, or `assets`; `cast_id?`, `region?`, `seconds?`, `design?`     | The design check run by the lead: the list, the crops next to the turnaround, and one stored check for each picture or clip of a batch (document 20, C54 and C62)                                               |

The critic is a turn of the agent program of the person, started by the engine with a critic token. It has six tools that no other session sees: `classify_review_image` (a decision model finding for a start, end or sheet picture), `view_for_review` (the frames and pictures of the open review, and closer looks), `give_clip_review`, `give_sheet_review`, `give_plan_review`, and `give_start_review`. The engine lists them only to the critic and refuses them to each other caller with `critic-only`. The critic may call nothing else (`critic-not-permitted`). A standalone `yumekit mcp` with no engine has no critic: the reviews fail with `no-critic`, and the five critic tools are not listed. The critic tools find their review by the review job of the call: the engine passes the job of the critic token, and a direct MCP client sends it as `_meta["yumekit/review-job"]`. `record_lesson` (document 20, C28) is with `set_story_plan`.

### See the result

| Tool             | Input                                                                                                     | Result                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `preview_frame`  | `output_id`, `frame`, `scale?`                                                                            | One PNG image as image content                                                                                                          |
| `preview_frames` | `output_id`, one of `frames`, `at_seconds`, and `range` (up to 16 pictures), `scale?`                     | One image for each frame                                                                                                                |
| `preview_scenes` | `output_id`, `scene_ids` (1 to 8), `scale?`, one of `frame`, `at_seconds`, and `range`                    | One image for each scene and time, up to 16                                                                                             |
| `contact_sheet`  | `output_id`, `every_seconds?`, `columns?`, `beat_cuts?`, `at_seconds?`, `at_clip_edges?`, `from_seconds?` | One image of the whole video, and a list of warnings (document 19)                                                                      |
| `preview_assets` | `assets` (1 to 16), each with `asset_id`, `region?`, `mark?`, `from_seconds?`, `to_seconds?`, `count?`    | One image for each video or picture asset: its frames at even steps with their times, its size, its length, and its marks (document 19) |

`preview_scenes` draws each scene alone, at the size of the output. A scene needs no clip for it. The harness draws the scene as a clip of 3 seconds and takes the frame that is 75% into it, where kit motion has settled. `frame` takes another frame of that clip instead, for example 10 for the entry, and a frame past the end gives the last frame. An unknown scene id is the failure `scene-not-found`. `at_seconds` and `range` take any time of the scene (document 25, "Any time of a scene").

The default scale is 0.25. An agent uses these tools after each scene and before each render. It checks layout, text that does not fit, and missing images.

### Finish

| Tool                | Input                                                       | Result                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render_video`      | `output_id`, `first_frame?`, `frame_count?`, `scale?`       | The path of the MP4 in `renders/` as `file`, `files` with one entry for each file, the frame count, the length in seconds, and `credits_file` when the export has credits (document 25) |
| `render_still`      | `output_id`, `frame`                                        | The path of the PNG in `renders/`                                                                                                                                                       |
| `make_sharper_copy` | `output_id`, `platform_ids?`, `scale?`, `server?`, `model?` | `files` with the path of each `renders/<name>-sharper.mp4`, the server, the model, the size, and `cost_usd` when the server gives one                                                   |

An output with platforms renders once to `renders/<project name>-<platform id>.mp4` for its first platform in catalog order. Each other platform gets a hard link to that file, or a copy when the link fails. Each entry of `files` has `file` and `platform_id`. `file` is the first file. An output with no platform writes `renders/<output id>.mp4`, and its one entry has no `platform_id`.

The project name in a file name is in lower case. Each run of characters that are not a letter or a digit becomes one hyphen. The name has at most 64 characters, with no hyphen at the start or the end. An empty result becomes `video`.

`render_video` with `chapter_id` renders only the time of that chapter to `renders/chapters/<chapter id>-<output id>.mp4`, the cut of the chapter, and adds it to an open take of the cut of that chapter (document 21).

`render_video` sends MCP progress notifications while it works. It returns when the file is complete.

## Server instructions

The MCP client receives `serverInstructions` when it initializes the server.
Edit the [MCP passage](../../skills/yumekit/references/mcp.md) to change that guidance.
The build compiles passages for the `mcp` and `guide` readers into the harness. [Skill delivery](../../skills/AGENTS.md) defines both readers.
At runtime, `get_story_guide` includes the project's lessons and current limits.
The harness sends the supplied media prompt unchanged. The lead writes the art direction and camera movement into the prompt when needed.

The [story review decisions](20-story-craft.md#current-review-decisions) describe which findings affect generation or placement.

## What the harness does not do

- It does not run shell commands for the agent.
- It does not hold API keys. A media server reads its own key from its environment, which `@yumekit/tools` fills from the key file of document 10. No harness tool reads, sets, or removes a key.
- It does not choose a model. The MCP client is the brain.

## Tests

1. Each tool has a test through a real MCP client connected to the server in the same process.
2. The tests use the sample media server from document 06. No test calls a paid service.
3. One test builds a complete small project with tool calls only: script, two scenes, speech, timeline, preview, and a 30 frame render at scale 0.25. It then checks the video with `ffprobe`.
4. Each failure path that has a hint has a test that reads the hint.

### Requests to other gateway providers

The lead can call `request_gateway` for a provider without a bundled tool. See [Media gateways and secret stores](10-providers-models-and-keys.md#media-gateways-and-secret-stores) for the request format and the approval for each unpriced call.
