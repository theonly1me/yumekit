# 26. Repair of a voice, safe clips, and page stills

A creator who makes shorts repeats a few steps on each video: tighten the voice, fix one line of it, cut a clip from a long recording, hide a face or a private text, and draw a cover. Each step ran outside yumekit with FFmpeg or a browser, and lost the word timings or the record of the source. These tools give the lead agent each step as a tool call. Each tool reads files of the project, writes a new asset, and keeps the first asset. No tool calls a paid model.

## Decisions

| Id  | Decision                                                                                                                                                                | Why                                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| R1  | `tighten_voice` also speeds the voice up and sets its loudness. Its defaults are pauses of 0.35 seconds, 1.06x, and -14 LUFS (document 25, F16)                         | A creator applies the same three steps to each voice. Three tools for one habit cost three calls and three assets |
| R2  | `replace_voice_span` replaces one span of a voice with new audio, at the level of the span, with short fades, and moves the later words                                 | A wrong word in a long take needs one new line, not a new take that changes the tone of every line                |
| R3  | `cut_clip` cuts a part of a video asset into a muted H.264 clip at the frame rate of the project. It can keep the sound, and hide rectangles with a blur or a black box | A long recording has the moments a short needs. A face of a stranger or a private text must not reach the export  |
| R4  | `cut_clip` takes a picture asset with the same rectangles, and writes a safe PNG                                                                                        | A still from the same recording has the same face and text                                                        |
| R5  | `render_html_still` draws an HTML file of the project folder in the Chromium of Playwright, and writes a PNG asset at a size, default 1080 by 1920                      | A cover or a title card is easiest to write as a page. The same browser already draws scenes and captures pages   |
| R6  | `replace_narration` gives the captions of the new voice the caption style of each output                                                                                | `set_captions` writes a style for each output. A new voice that loses it makes the lead set every style again     |

## A tighter voice (R1)

The section "A tighter voice (F16)" of document 25 has the inputs, the order of the filters, and how the word timings move. The speed applies after the cuts, so each word time is its time after the cuts, divided by the speed.

`loudnorm` runs last, in two passes. The first pass measures the cut and faster voice. The second pass gets the measured values and `linear=true`, so the whole voice gets one gain when the true peak limit allows it. When it does not, `loudnorm` falls back to its dynamic mode. A short voice with high peaks can then stay up to about 1 LU under the target, so the result reports the integrated loudness and the true peak before and after, measured with the same `loudnorm` analysis that `render_video` uses.

## One line of a voice (R2)

`replace_voice_span` takes `asset_id`, `start_seconds`, `end_seconds`, `new_audio_path` or `new_audio_asset_id` (one of the two), `new_text?`, `new_words_file?`, `new_asset_id?` (default the asset id followed by `-fixed`), and `fade_ms?` (0 to 200, default 15).

1. `spliceAudio` of `@yumekit/render` measures the mean level of the span and of the new audio with `volumedetect`. The new audio gets the difference as a gain, up to 24 dB either way.
2. FFmpeg joins three parts with `concat`: the voice before the span with a fade out, the new audio with a fade in and a fade out, and the voice after the span with a fade in. A part with no length is left out, so a span at the start or at the end works. Each part is mono at 48 kHz, so the level of a mono voice does not change. The result is a 16 bit WAV file.
3. A word that ends at or before the start of the span stays. A word that starts at or after the end moves by the new length minus the old length. A word that overlaps the span goes. The new words come from `new_words_file` (read as `align_words` reads a words file), or from `new_text` spread over the new audio as an estimate. They start at the start of the span.
4. With new words, the spoken text of the new asset is the joined words, so the script check of `replace_narration` reads the fixed line. A voice from `generate_speech` keeps its tool source with the new text. An imported voice keeps its origin. With no new words, the source is the source of the first asset, with no cost.
5. The result gives the old and the new length, the level of each part, the gain, and how many words went and came. `replace_narration` with `asset_id` puts the new voice in place.

The level match uses the mean level, not the integrated loudness, because a span of one word is often shorter than the 400 ms block that integrated loudness needs.

## A clip and a safe still (R3, R4)

`cut_clip` takes `asset_id`, `new_asset_id?` (default the asset id followed by `-cut` for a video, or `-safe` for a picture), `start_seconds?`, `end_seconds?`, `keep_sound?`, and `hide_regions?`. A region is `x`, `y`, `width`, `height` in pixels of the source, `mode` (`blur` or `black`), and for a video `start_seconds?` and `end_seconds?` in seconds of the source.

- A video needs `start_seconds` and `end_seconds`. An end after the end of the source becomes the end of the source. The clip has exactly the frames of its length at the frame rate of the project, through the `fps` filter and `-frames:v`.
- The sound goes unless `keep_sound` is true. Then the first audio track is AAC at 48 kHz.
- A region outside the picture is cut to the picture. A region with nothing left fails with `invalid-value`, and nothing changes.
- `black` is a `drawbox` with a solid fill. `blur` crops the region, scales it down to blocks of one quarter of its shorter side, scales it back up with no smoothing, and blurs it with `gblur` at a sigma of one block. At that strength the eyes and the mouth of a face merge into soft shapes. A region with times gets `enable`, with the times moved to the time of the clip.
- The frames go through YUV 4:4:4, so a region edge on an odd pixel stays exact. The clip is H.264, YUV 4:2:0, CRF 18, cut to an even width and height.
- A picture takes the same regions with no times, and needs at least one. It goes through RGBA, so a transparent picture keeps its transparency.
- The new asset keeps the source of the first asset, with no cost, so `credits.md` still names the origin of the recording.

## A page as a still (R5)

`render_html_still` takes `html_path` (relative to the project folder, or absolute inside it), `asset_id`, `width_pixels?` (240 to 3840, default 1080), `height_pixels?` (240 to 3840, default 1920), and `wait_seconds?` (0 to 10, default 0.5).

- A path outside the project folder, or a file that is not `.html` or `.htm`, fails with `invalid-value`. The tool reads only files of the project.
- `renderPageFile` of `@yumekit/render` opens the file in headless Chromium at the size, with a device scale of 1. It waits for the load, for the network to go quiet, for `document.fonts.ready`, and then for `wait_seconds`. Then it takes a screenshot of the viewport.
- The asset is an image with the title of the page in its label. It has no origin, because the lead wrote the page.

## Captions after a new voice (R6)

For each output, `replace_narration` reads the style of the first caption scene on the caption track of that output. The new voice gets a caption scene with the same style: an existing scene of that voice with an equal style, or a new one. So two outputs with two styles keep two styles. An output with no style keeps a caption scene with no style.
