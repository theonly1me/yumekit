# 25. A free lead, code scenes, and real material

yumekit is a video harness that can make any kind of video. The lead agent gets a goal, the tools, and a budget, and it chooses the approach. A story film with designed characters is one approach. A short explainer drawn by code from real screenshots, public domain pictures, and a recorded voice is another. This document defines the parts that make the second approach as fast as a plain web page, and that make each approach optional guidance for the lead.

## Decisions

| Id  | Decision                                                                                                                                                                                                                                      | Why                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | The lead skill states the goal, the tools, the budget, and the rules of safety. It prescribes no order of work                                                                                                                                | A fixed order of story, plan, pictures, clips, and cut cannot make a video of another kind. An agent can choose an approach                                            |
| F2  | Each approach is an optional guidance passage that the lead reads when it fits: story film, recurring characters, explainer short, audio mix, and review with the person                                                                      | Technique helps when it fits and hurts when it is forced. The lead may follow a passage, change it, or ignore it                                                       |
| F3  | The guidance is general technique. It names no channel, no format of a person, and no style of a known creator                                                                                                                                | Each person brings their own format. yumekit gives tools and craft, not a format to copy                                                                               |
| F4  | A code scene is one file with one function of time. Word cues turn the words of the narration into times                                                                                                                                      | A scene that follows the voice to the word is the main tool of an explainer. Times written by hand drift when the voice changes                                        |
| F5  | The scene kit has overlay parts: sticker, box that draws itself, pointer, highlighter, word captions, chat screen, page scroll, flash, shake, and slow zoom                                                                                   | The lead puts a video together from parts. It does not write the same sticker again for each video                                                                     |
| F6  | The harness has tools for real material: `capture_page`, `cut_out_subject`, `find_public_media`, and `import_public_media`. `align_words` takes the ElevenLabs transcription                                                                  | Real pages and real pictures cost nothing and read as true. A model picture costs money and can look generic                                                           |
| F7  | Each asset from outside keeps its source and license. The export writes `credits.md` next to the video                                                                                                                                        | The person must credit an author and answer a claim. The record exists from the moment of the download                                                                 |
| F8  | The mix can lower the music under the voice, by a depth, a threshold, an attack, and a release that the agent can set. The defaults make a light duck. The loudness of the whole mix stays at -14 LUFS                                        | A voice over music that does not move reads as amateur. A duck that is too deep leaves the music silent, and the agent cannot hear it                                  |
| F9  | `edit_scenes` changes part of the code or the props of scenes and shared modules, as text replacements, in one checked change                                                                                                                 | A one line fix that sends a whole scene again costs time and tokens, and a fix in nine scenes costs nine calls                                                         |
| F10 | `preview_scenes` and `preview_frames` take any time or range of a scene or of the video, up to 16 pictures in one call                                                                                                                        | A code scene can run for 60 seconds. A check of its last seconds must not need a timeline and three calls                                                              |
| F11 | `import_asset` and `align_words` take `words_file`: word timings that exist in a file, in the common formats of transcription services, at no cost                                                                                            | The timings often exist already. A paid alignment or 230 words pasted by hand wastes money or time                                                                     |
| F12 | An audio clip has `fadeInFrames` and `fadeOutFrames`. The render and the preview of the editor apply them                                                                                                                                     | A fade built from many short clips with stepped gains takes many calls and can click                                                                                   |
| F13 | `render_video` reports the measured integrated loudness and the true peak of the file, the loudness of each audio track alone at the level of the final mix, and how far each ducked track dips while its key speaks                          | The agent cannot hear. Numbers it can read replace a separate measure with FFmpeg, and they let it balance the music and the voice                                     |
| F14 | Any imported file can carry an origin. `set_asset_origin` adds it later, and `render_video` names each used imported file with no origin                                                                                                      | Music that the person gives is often the one item that needs a credit, and an agent forgets what nobody asks for                                                       |
| F15 | The npm package ships `skills/yumekit` with its guides, and `yumekit skill` prints its path (document 14)                                                                                                                                     | An agent that installs from npm had no guide, and the links of `SKILL.md` pointed to files that the package did not have                                               |
| F16 | `tighten_voice` cuts each pause of a voice that is longer than a limit to that limit, speeds the voice up a little, and sets its loudness, as a new asset. The word timings move with the cuts and the speed (document 26)                    | A voice that reads slowly makes a long, slow video. A fix outside yumekit loses the word timings of the captions and the cues                                          |
| F17 | `set_captions` shows the words of a placed voice as short captions with a style, a highlighted word, and a safe band. It needs no scene code                                                                                                  | A lead wrote word captions as scene code for each short. Captions are in almost every short, and a phone app covers the bottom                                         |
| F18 | `contact_sheet` warns about text that another part covers, a part that is mostly outside the picture, and a frame with nothing but a caption. `at_clip_edges` shows each clip after it settles and before it leaves. The warnings never block | A short shipped with an X that hid a card, stacked stickers, and empty frames. Stills at a fixed step missed them, and an agent misses what it is not told to look for |
| F19 | `Mark` draws a strike, an underline, an X, or a circle around its target. `contact_sheet` warns when a mark shows and its target does not                                                                                                     | A free line or X stayed on screen after the part that it marked had left. A mark inside its target cannot stay behind                                                  |
| F20 | `fit_clip_to_voice` changes the timing of a clip of a person who speaks so that the words land on another recording of the same words, from shared words or from anchors                                                                      | A person records the voice again for a cleaner sound. The old take on camera then moves its mouth out of time, and a fix by hand needs many cuts                       |

## The lead (F1, F2, F3)

The lead skill `skills/yumekit/SKILL.md` has these parts only:

1. What yumekit is, and the rules of safety: keys, exports, paid models, the limits of the agent, and the right to use material.
2. Set up, the easy way through the screen, and the agent way through the tools.
3. "Choose the approach", with a table of the guidance passages and when each one helps.
4. "Make a code-drawn short with yumekit": the seven steps from the script to the export.
5. Keys, and what to do when something fails.

The guidance passages are in `skills/yumekit/references/`:

| Passage                   | When it helps                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `story-film.md`           | A trailer, a short film, an anime, or a music video with a story. It keeps the takes, the story first, and the craft of the trailer runs |
| `recurring-characters.md` | A person asks for a named character in several shots or several videos. Sheets, looks, and the design check                              |
| `explainer-short.md`      | An explainer or a short for a phone: code scenes, real material, overlays, and cuts on the words                                         |
| `audio-mix.md`            | Any video with a voice and music: the pace of the voice, levels, ducking, sound effects, and loudness                                    |
| `review-with-person.md`   | Every video. The agent cannot watch motion or hear sound, so the person must                                                             |

Each passage starts with "This is guidance, not a rule." The delivery of `skills/AGENTS.md` sends `explainer-short.md` and `audio-mix.md` to the lead and to the MCP reader. The other passages hold what the rules of the lead, the server instructions, and the story guide of document 20 already give, so an agent that reads the skill files gets them, and the prompts do not grow.

The rules of the AI in the chat get rule 51, and the server instructions get one paragraph: start from the goal, and choose the approach. The rules of a story film apply to a story film and to a film with AI video. A short that explains an idea can be one code scene with real material.

## Code scenes (F4)

A code scene is a custom scene (document 02) in one file. It is a function of the time of the scene. The React adapter stays the only adapter, because the contract, the checks, and the preview already work for it.

```ts
function useSeconds(): number;

type WordCue = { text: string; startSeconds: number; endSeconds: number };

function wordCues(options: {
  words: SceneWord[];
  framesPerSecond: number;
  offsetSeconds?: number;
}): {
  words: WordCue[];
  at: (
    request:
      | string
      | {
          phrase: string;
          after?: number;
          occurrence?: number;
          edge?: "start" | "end";
        },
  ) => number;
};

function useWordCues(options: {
  assetId: string;
  offsetSeconds?: number;
}): ReturnType<typeof wordCues>;
```

- `useSeconds` is `useFrame() / framesPerSecond`.
- `at("recipe box")` gives the start of the first place where the narration says these words, in seconds of the scene. A phrase can have several words. The match ignores case, the marks around a word, and the apostrophes in a word, so "youre" matches "you're".
- A narration says common words more than once, and the first place is often in another scene. Three picks choose a place. `after` takes the first place that starts at or after a time of the scene, so `at({ phrase, after: 0 })` stays inside the scene. `occurrence: 2` takes the second place (after `after`, when both are given). A longer phrase is unique sooner. `edge: "end"` gives the end of the last word.
- `offsetSeconds` is the time of the scene when the narration starts. With the narration and the scene clip both at frame 0, it is 0. With the narration at frame 0 of the video and a scene clip that starts at 12.4 seconds, it is -12.4.
- A phrase that the narration does not say throws an `Error` with the phrase and the first words of the narration. It is a defect of the code, and `preview_scenes` shows it as `scene-error`.
- A scene can cover the whole video. A scene of 60 seconds with one function of time is permitted. The kit rule of one idea in each scene applies to kit scenes, not to code scenes.

### Stills at chosen times

`contact_sheet` takes `at_seconds`: a list of 1 to 60 times of the output in seconds. The sheet then shows those frames, in the given order, in place of an even step. The agent checks a cue, a flash, or the end of a scroll without a render of the video.

### Small changes (F9)

`edit_scenes` takes `code_edits` and `prop_changes`, and makes one change of the store.

- A code edit names one custom scene (`scene_id`) or one shared module (`shared_name`), an `old_text`, and a `new_text`. The edits apply in order, so a second edit sees the first one.
- `old_text` must occur once in the code, or the edit gives `replace_all: true`. A text that does not occur is `edit-text-not-found`, and a text that occurs more than once is `edit-text-not-unique`. Either failure changes nothing of the call.
- A prop change names one scene, kit or custom, with `set` (props to add or replace) and `remove` (prop names).
- The harness then checks the changed scenes and shared modules as `put_work` does: each changed scene, each changed module, and each scene that imports a changed module. A failure is `work-not-valid` with each part that failed, and nothing changes. One undo removes the whole call.
- One call can make the same fix in many scenes. The agent reads the code first with `get_scene` or `get_work`.

Shared code is the other way to keep a fix small: code that two scenes need goes in `put_shared_code` once, and each scene imports it.

### Any time of a scene (F10)

- `preview_scenes` takes `at_seconds` (times of each scene) or `range` (`from_seconds`, `to_seconds`, `count`, default 8 evenly spaced times). The scene is then drawn alone as a clip as long as its longest clip on the output, at least 3 seconds, and at least long enough for the latest time. With no time, the scene is a clip of 3 seconds at the frame 75% into it, as before, so a kit scene shows its settled picture.
- `preview_frames` takes `frames`, `at_seconds`, or `range` of the output.
- One call returns up to 16 pictures: scenes times times for `preview_scenes`. At the default scale of 0.25, one picture of a tall output is 270 by 480 pixels, so 16 pictures stay small enough for one answer of a tool. `preview_assets` has the same limit. For more times, `contact_sheet` puts up to 60 on one picture.

### Size and speed

- The tall outputs are 1080 by 1920 (document 03). The stage sets the viewport to the output size and the device scale to the render scale, so a full render has the exact size. No scene code sets a device scale.
- A video render already draws on up to 4 pages at once (document 04, R6).

## The overlay kit (F5)

The overlay parts are React components and functions in `@yumekit/scene-kit`. A code scene imports them. Each part follows the scene contract: it reads the frame, never a clock.

- A position is a share of the parent box from 0 to 1: `x`, `y`, `width`, `height`. A size of text or a line is in `unit` (document 02). So a part reads the same in each output.
- A time is in seconds of the scene: `at` is the start, and `until` is the optional end.
- A part that shows an asset draws nothing when `findAsset` returns nothing. A missing asset is visible in a still.

| Part           | What it draws                                                                                                            | Main props                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `Sticker`      | Block letters on a color plate with a border and a hard shadow, tilted, that pops in                                     | `text`, `x`, `y`, `at`, `until`, `tilt`, `tone`, `size`                |
| `DrawnBox`     | A rectangle with round corners that draws itself, as with a pen                                                          | `x`, `y`, `width`, `height`, `at`, `drawSeconds`, `color`              |
| `Pointer`      | A pointing hand or an arrow that slides in and taps a point                                                              | `x`, `y`, `at`, `until`, `from`, `symbol`, `color`                     |
| `Highlight`    | A marker stroke that sweeps behind a run of text                                                                         | `at`, `sweepSeconds`, `color`, `children`                              |
| `Mark`         | A strike, an underline, an X, or a circle that wraps its target and leaves with it                                       | `kind`, `at`, `until`, `drawSeconds`, `color`, `thickness`, `children` |
| `WordCaptions` | Large captions from the word timings, a few words at a time, with the spoken word in the accent color                    | `assetId`, `offsetSeconds`, `wordsPerPage`, `y`, `accent`, `backing`   |
| `ChatScreen`   | A generic chat app: a title bar, bubbles that appear at their times, and a reply that types itself. No logo and no brand | `title`, `messages`, `theme`, `size`                                   |
| `PageScroll`   | A tall screenshot that fills the width and scrolls between stops with a natural ease. It moves and never zooms           | `assetId`, `stops`, `stickyTopPixels`, `children`                      |
| `Picture`      | One image asset at a place and a width, with an optional pop in and tilt. It suits a cutout                              | `assetId`, `x`, `y`, `width`, `at`, `tilt`                             |
| `Flash`        | A white frame that fades in a short time, for a hard cut. It counts in frames, see below                                 | `at`, `seconds`, `color`                                               |
| `Shake`        | A short shake of its children                                                                                            | `at`, `seconds`, `strength`, `children`                                |
| `SlowZoom`     | A slow push in or out of its children                                                                                    | `from`, `to`, `startSeconds`, `endSeconds`, `originX`, `originY`       |

- `PageScroll` scales the screenshot to the width of its box, and only translates it. A stop is `{ at, top }`, where `top` is the pixel of the screenshot at the top of the box. The scroll eases between two stops in 0.6 seconds by default. With `stickyTopPixels`, the top band of the screenshot stays fixed, as the header of a phone page does. Its children sit in the coordinates of the whole screenshot, so a `DrawnBox` from a box of `capture_page` moves with the page.
- `Flash` starts on full white at the first frame at or after `at`, and fades over `seconds` (default 0.15), never fewer than 3 frames. A cue time falls between two frames, and a flash shorter than two frames would show one gray frame and no white one.
- `boxShareOf({ box, widthPixels, heightPixels })` turns a box in pixels of an image into shares, for a `DrawnBox` on a screenshot.
- `ChatScreen` draws names and avatars from its props. The kit has no logo, no app name, and no brand color of a real product.
- `Pointer` uses the emoji of the system for `symbol` "hand". The emoji font differs between systems, so `symbol` "arrow" draws an arrow in SVG with no font. The arrow has a dark edge, so it shows on a light page and on a dark picture.
- `WordCaptions` with `backing` draws a band of that color behind the words, for captions on a page or a busy picture.

The scene guide (document 17) gets a part "Code scenes and overlays" with the signatures, one example scene that uses cues and four parts, and the rule to check each cue with `contact_sheet` and `at_seconds`.

## Real material (F6)

Each tool writes a file into the project and adds one asset, through the store, as `import_asset` does. Each asset gets an `origin` (document 23) with a `source_url`.

### `capture_page`

Input: `url`, `asset_id`, `width_css_pixels` (default 393, a phone), `width_pixels` (default 1080), `find_texts` (up to 20), `wait_seconds` (default 1.5), and `max_height_pixels` (default 12000).

1. Chromium of the renderer opens the page with a viewport of `width_css_pixels` and a device scale of `width_pixels / width_css_pixels`. At 600 CSS pixels or less, it opens the page as a phone: with touch and a phone user agent, so the site sends its phone layout. Only this page may use the network. The stage of a render stays without network.
2. It waits for the network to be quiet, closes a consent banner (see below), loads each part of the page, waits `wait_seconds`, closes a late banner, then takes a full page screenshot, cut at `max_height_pixels`.
3. For each text of `find_texts`, it gives the box of the first visible place of the words themselves, in pixels of the screenshot. When the words cross two elements, it gives the box of the smallest visible element that contains them. A text that the page does not show has no box.
4. A page can change between two captures, for example with a banner. The boxes are true for the capture that gave them.
5. It measures the height of a fixed or sticky element at the top of the page, as `sticky_top_pixels`.

A cookie or consent banner covers the text of many news pages, and a picture of a banner is of no use in a video. So the capture removes it:

1. It hides each banner layer: an element that is fixed, sticky, a dialog, or a frame, with a mark of a consent tool in its id, class, label, name, or address (such as `onetrust`, `didomi`, `sp_message`, `cookie-banner`, or `consent`), or with consent words in its text ("we use cookies", "your privacy", "manage preferences"). An element in the normal layout of the page is hidden only when it has such a mark. When it hid a banner, it also hides an empty layer that covers the whole window, and removes the scroll lock of the page.
2. Only when a banner still shows, it clicks a button of the banner: a reject button first ("Reject all", "Only necessary", "Decline"), and an accept button when there is no reject button. It looks in the page and in each frame with a consent mark. It then waits for the page to settle and hides again.
3. It hides before it clicks, because a click can change the page: on some news pages a reject opens a wall that asks for a subscription. A hide changes only the picture. The browser has no saved state, so a click consents to nothing after the capture.
4. The result gives `consent_banner`: `hidden`, `rejected`, `accepted`, or `none`, and `banner_may_show`: true when a layer with consent words still shows. The line then tells the agent to look at the picture. A banner inside a closed frame or a shadow root can escape the check, so the agent still looks at the still.

The asset origin is `{ service: "a web page", item_id: <url>, title: <page title>, source_url: <url> }`. A page that does not load is `page-not-loaded`, with the status or the error.

### `cut_out_subject`

Input: `asset_id` (an image), `new_asset_id`. It cuts the main subject out of the picture and writes a PNG with a transparent background, cropped to the subject. The new asset keeps the origin of the first one.

- It uses the foreground mask of Apple Vision through the `swift` command of the system. It runs only on macOS 14 or later.
- On another system the failure is `cutout-needs-macos`. With no `swift` command the failure is `cutout-tool-missing`, and the hint is `xcode-select --install`. A picture with no clear subject is `no-subject-found`.
- A cut out of a person keeps the hair edge that Vision gives. The agent checks it in a still.

### `find_public_media` and `import_public_media`

`find_public_media` searches the files of Wikimedia Commons. Input: `query`, `limit` (1 to 20, default 8). It keeps only files whose license is public domain or CC0, and gives for each one the file title, the size, a preview URL, the license, the author, and the page of the file.

`import_public_media` takes a file title from that list, `asset_id`, and `width_pixels` (default 1600). It reads the license of the file again, and refuses a file that is not public domain or CC0 with `license-not-free`. It downloads a copy at that width and imports it. The origin is `{ service: "Wikimedia Commons", item_id: <file title>, title, creators: [author], license, source_url: <page of the file> }`.

- Each request sends the user agent `yumekit (https://github.com/theonly1me/yumekit)`, as the policy of Wikimedia asks.
- The search is free and needs no key.
- Public domain in the United States can differ from other countries. The license words of the file page stay with the asset, so the person can check.

### Word timings

The bundled server `elevenlabs` gets the capability `align` with the model `scribe_v2` of the speech to text API. It sends the audio, takes the words with their start and end, and drops the spacing items. `align_words` then stores exact timings for a voice from any source, also a voice from a connector of the person.

- `align_words` takes `replace_estimate: true` to replace word timings that `import_asset` estimated. Timings from a server are never replaced.
- The price is an estimate from the length of the audio, and the result says so.
- A lead with the ElevenLabs connector can also transcribe with the connector and give `words` to `import_asset` (document 23).

### Word timings from a file (F11)

`words_file` is the absolute path of a JSON file. `import_asset` takes it in `speech`, and `align_words` takes it in place of `text`. Neither calls a server, so it costs nothing.

- The reader finds the list of words in one of these shapes: a list at the top; `words` (ElevenLabs Scribe, AssemblyAI, a plain object); `segments[].words` (OpenAI Whisper `verbose_json`); `transcripts[].words` (Scribe with several channels); or `results.channels[0].alternatives[0].words` (Deepgram).
- Each entry gives its text in `punctuated_word`, `text`, or `word`, and its times in `start` and `end`, or `start_seconds` and `end_seconds`. An entry of `type` `spacing` or `audio_event` is not a word. An entry with no text or no time is left out.
- Times are in seconds. When the last end does not fit in the audio in seconds but fits in milliseconds, the reader divides each time by 1000 (AssemblyAI gives milliseconds).
- The words then get the same check as `words`: each end at or after its start, and no end past the audio. A file that is not JSON, or that has no list of words, is a failure, and nothing changes.
- With no `text`, `import_asset` joins the words as the text of the voice.

## The sound of a clip (F12, F13)

- An audio clip has optional `fadeInFrames` and `fadeOutFrames` (`fade_in_frames` and `fade_out_frames` on the wire, in `set_timeline`, `put_work`, `update_clip`, and `get_timeline`). A fade in rises from silence over the first frames of the clip, and a fade out falls to silence over its last frames. 0 or no value is no fade. A fade longer than the clip is cut to the clip.
- The renderer adds `afade` to the filter of the clip after the trim and before the delay, in samples, with a linear curve. A render of a part (a chapter) that starts inside a fade starts that fade at the first frame of the part.
- `split_clip` keeps the fade in on the first part and the fade out on the second part.
- The preview of the editor applies the same fades with ramps of the gain of the clip.
- After the render, `render_video` measures the file with the `loudnorm` filter of FFmpeg and gives `loudness`: `integrated_lufs` and `true_peak_dbtp`. A video with no sound has no `loudness`.
- `render_video` also gives `tracks`, one entry for each audio track of the output with clips. `alone_lufs` is the integrated loudness of the track alone, with its clip gains and fades and with no ducking, plus the one gain of the loudness step of document 04. It is the loudness that the track has in the finished file. A ducked track also has `duck`: `under_track_id`, `dip_db`, and `speech_seconds`.
- `dip_db` compares the ducked track with the same track with no ducking, both alone, in windows of 0.1 seconds where the key track is above the threshold of the ducking. It is the ratio of the energy of the two over those windows, in decibels. `speech_seconds` is the length of those windows. With no such window, `dip_db` is 0 and the line says that the key stays under the threshold. The measure decodes each track to 8 kHz mono, because the gain of the compressor is the same at each frequency.
- The measure runs FFmpeg once for each track and three times for each ducked track, on the whole output. A failed measure leaves the track out.

## Credits (F7)

- The origin record of document 23 gets `sourceUrl` (on the wire `source_url`): the page where a person finds the item and its license.
- `render_video` writes `credits.md` next to the first video file of the export. It lists each asset with an origin that a timeline of the project uses, or that a scene names, once, with its title, its creators, its service, its license, and its page. An export with no such asset writes no file.
- An asset with no license, such as a captured page, gets the line "License: not known. Check the terms of the source before you publish."
- The result of `render_video` gives the path of `credits.md` as `credits_file`.
- A video from a model or a voice from a model is not in the credits, because no person made it.
- Any imported file can carry an origin (F14): the service, the site, or the author, with an optional title, creators, license, and page. `item_id` is optional, and the default is the name of the file. `set_asset_origin` adds or replaces the origin of an imported asset with the edit `setAssetOrigin`. Its clips and the file stay as they are.
- The result of `render_video` gives `assets_without_origin`: each imported file that the export uses, apart from a font, with no origin. The line asks the agent to ask the person and to call `set_asset_origin`. A recording that the person made needs no origin, so the list is a question, not a failure.

## Ducking (F8)

- An audio track can have `duckUnder`: the id of another audio track, the key. It can also have `ducking`, with the optional `depthDecibels` (1 to 30), `thresholdDecibels` (-60 to -10 dBFS), `attackMilliseconds` (1 to 1000), and `releaseMilliseconds` (20 to 5000). `@yumekit/project` owns the limits and the defaults: depth 10 dB, threshold -40 dBFS, attack 15 ms, and release 300 ms. A value that the track does not store takes its default at the render, so a better default reaches old projects.
- The tool `set_ducking` sets `duckUnder` and `ducking`, or removes both with no `under_track_id`, in each output that has both tracks, or in the outputs of `output_ids`. It takes `depth_db`, `threshold_db`, `attack_ms`, and `release_ms`. Each call sets the whole ducking: a value that the call leaves out goes back to its default. `get_timeline` shows `duck_under` and the stored values as `ducking`, and `set_timeline` accepts both.
- The renderer mixes the clips of the ducked track into one bus and the clips of the key track into another. It then applies `sidechaincompress` to the ducked bus, with the key bus as the side chain: the threshold as an amplitude, ratio 20, the attack, the release, and `mix` set to 1 minus the amplitude of minus the depth. The side chain gets `apad`, because the compressor stops when its side chain ends, and the voice often ends before the music. The key bus also goes into the mix.
- Ratio 20 makes the compressor close to a switch: while the voice is above the threshold, the wet part of the music is almost silent. `mix` then keeps the dry part, so the music goes down by close to the depth and never further. A plain compressor at ratio 4 cuts the music by a part of how far the voice is over its threshold, so the same settings cut 5 dB under a quiet voice and 13 dB under a loud one. A depth keeps the duck the same for each voice.
- The defaults are light. Under a voice at -17 LUFS, they dip the music by about 8 to 9 dB. Music about 15 LU under the voice, about -29 LUFS alone in a mix at -14 LUFS, sits under the voice. Music about 8 LU under the voice, about -22 LUFS alone, covers the voice even with a duck. The level of the music alone matters more than the duck, so the guide asks the agent to set the gain of the music from `alone_lufs`.
- Each clip is first set to 48 kHz stereo float (`aformat=sample_rates=48000:channel_layouts=stereo:sample_fmts=fltp`), as before, then gets its gain.
- The mix then gets the one gain of the loudness step of document 04 to -14 LUFS, and the limiter when it needs one. The ducking happens before the measure, so the measure hears the final balance.
- A key track with no clip in the range leaves the music as it is.

## A tighter voice (F16)

- `tighten_voice` takes `asset_id`, `new_asset_id?` (default the asset id followed by `-tight`), `longest_pause_seconds?` (0.1 to 3, default 0.35), `silence_db?` (-70 to -20, default -40), `speed?` (0.8 to 1.5, default 1.06), `normalize_loudness?` (default true), `loudness_lufs?` (default -14), `true_peak_db?` (default -1.5), `loudness_range?` (default 11), and `words_file?`.
- `tightenSpeech` of `@yumekit/render` finds each pause with `silencedetect` at `silence_db`, for at least `longest_pause_seconds`. A pause with no end ends at the end of the file. A pause longer than the limit keeps half of the limit after the word before it and half before the word after it, and loses the middle. FFmpeg joins the kept parts with `atrim` and `concat`. Then `atempo` changes the speed with the same pitch, and `loudnorm` sets the loudness in two passes (document 26). The result is a 16 bit WAV file at 48 kHz.
- Each word time moves back by the length of the cuts before it, then divides by the speed. A time inside a cut moves to the start of the cut. The new asset gets the moved word timings in one `addAsset` edit, so captions and word cues stay on their words. The moved timings are as exact as the first timings. An estimate of `import_asset` spreads the words over the whole voice, so a moved estimate can put a word in a cut. For that case, `words_file` gives the timings of the new audio, read as `align_words` reads them, or the agent calls `align_words` with `replace_estimate` on the new asset.
- The new asset keeps the source of the first asset, with no cost, so the script check reads the same words, a credit stays, and the spending counts the voice once. The first asset stays, and the timeline does not change. `replace_narration` with `asset_id` puts the new voice in place, with its captions.
- The result gives the old and the new length, and the integrated loudness and the true peak of the first and the new voice. The agent cannot hear, so it reads these numbers.
- With no pause longer than the limit, a speed of 1, and `normalize_loudness` false, the tool adds no asset and says so.
- The defaults are the settings that a short with a fast pace uses on each voice: short pauses, a voice 6% faster, and a level of -14 LUFS. A voice at a known level makes the music gain of "The music" in the audio guide predictable. The render still sets the loudness of the whole mix (document 04).

## Short captions (F17)

`set_captions` takes `output_id`, `asset_id` (default: each speech asset with word timings that the output plays), and `style` (document 08, "Short captions with a style", with snake case names on the wire: `words_per_caption`, `font`, `weight`, `size_units`, `text_color`, `highlight_color`, `backing`, `uppercase`, `y`, `safe_top`, `safe_bottom`, `highlight`, `key_words`).

1. It finds each audio clip of the output whose asset has word timings, on any audio track.
2. For each voice, it writes one `caption-words` scene with `assetId` and `style`. It keeps the id of a caption scene of that voice that no other output shows, such as one from `place_narration`. Otherwise it writes a new scene `captions-<asset id>-<output id>`. So each output has its own style: a tall video can have larger captions than the wide video of the same voice.
3. It removes the clips of those caption scenes from the output, and puts one caption clip on each voice clip, with the same `startFrame` and `durationFrames`, and `sceneStartFrame` equal to the `assetStartFrame` of the voice clip. So the captions follow a voice that the lead cut into parts. The clips go on the caption track of the output, or on a new top scene track `captions` with `role: "captions"`.
4. A `font` that is not "display", "body", or a family of `set_fonts` fails with `font-not-found`. An output with no voice with word timings fails with `no-voice-with-words`. Nothing changes.
5. It is one change and one undo. The editor shows the track as the captions row.

`set_captions` works with the voice of the free test service too, because the lead asks for it by name. `place_narration` still gives that voice no captions by default (document 18, F4).

## Layout warnings (F18)

The contact sheet reads the page of each frame that it draws. Besides text that leaves the picture, it now finds three faults:

- **Text covered.** The check samples points on each line of text and finds the part that paints above the text at each point: a picture, a drawn shape, an element with a background, or other text. A drawn shape counts when it crosses the middle of the text, so an X or a strike line counts, and a circle around a word does not. A plate or a picture counts when it covers a quarter of the points. Other text counts when it covers a tenth of them. Plates, pictures, and text count only on text that is large enough to read, at least 3% of the picture's height, so a sticker on a small screenshot of an app gives no warning.
- **A part cut off.** A picture, a drawing, or an element with a background that shows less than half of itself inside the picture. The size is the part after the boxes that clip it, so a tall page that scrolls inside a frame is not cut off.
- **Caption only.** A frame where a caption shows, and nothing else that paints covers 2% of the picture or more. A full-frame background of one color does not count as content. A full-frame picture or video does.

Parts that cover the whole picture, such as a vignette or a film grain, never count as covering text. An element with `data-overlap="intended"`, or inside one, is left out, so a designer can keep an overlap. Captions are the word-captions overlay, the short captions of `set_captions`, and any element with `data-caption`.

`at_clip_edges` picks two frames for each clip of a scene track that is not a caption track: a quarter second after its entrance and transition, and two frames before its exit. Leftover marks and stacked parts collect at the end of a clip, where a sheet at a fixed step rarely looks. A long video shows the first 60 edges, and the result names the `from_seconds` of the next call.

A mark of the kit (F19) wraps its target, so it moves, scales, and leaves with it. A strike or an underline is a text decoration of the target, so it goes through or under each line of the text. An X or a circle is a drawing that fits the box of the target, with `data-overlap="intended"`. The warning `mark-off-target` names a mark that shows while nothing of its target shows. Scene code that draws its own mark can take part with `data-mark` on the mark and `data-mark-target` on its target.

The warnings never stop a render. A travel film with a title on a photo, or a deliberate collage, stays possible. The lead reads each warning and decides.

## A clip on a new voice (F20)

`fit_clip_to_voice` pairs the words that a clip and a voice share, in order, from a words file of the clip and the word timings of the voice. The lead can give the pairs instead. Anchors closer than 0.6 seconds, or out of order, are left out. Before the first anchor and after the last, the clip plays at its own speed. Between two anchors, it plays at the speed that brings the next anchor word to its time in the voice. The result is a new silent video asset and the time after the start of the voice where its clip starts. A pause of the clip that would play faster than 1.4x gets a jump cut at its start, as an editor cuts a pause of a person on camera. A part that plays slower than 0.6x gives a warning with its time in the voice, because slow motion of a face looks wrong.

## The benchmark

The parts of this document are good enough when an agent with yumekit rebuilds a 62 second tall explainer that an agent once made by hand with plain pages, screenshots, and FFmpeg:

1. 30 minutes of agent work or less, from the script and the voice to the video file.
2. Less than $1 of new spending.
3. The person who owns the first version judges the motion and the sound as good as the first version.

The agent cannot watch the video or hear the sound. The person gives the verdict.
