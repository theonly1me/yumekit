# A short drawn by code, with real material

This is guidance, not a rule. It fits a video that explains one idea in 15 to 90 seconds: a fact, a tool, a page, or a piece of history. Code draws every frame, so the video costs nothing but the voice and the music, and each change lands on the word that the voice says.

## The steps

1. Find the one idea, and the one thing that the viewer must remember. Write it in one sentence before the script.
2. Write the words of the voice with `set_script`. Write for the ear: short sentences, common words, one idea in each sentence. The first sentence makes the viewer want the next one.
3. Make the voice with `generate_asset` (capability `speech`). The natural voice of this computer is free and gives word timings. For a voice that you import, give its word timings: `words_file` with a file of timings that exists (free), or `align_words` with `replace_estimate: true` on a server with the capability `align`, so that each word has its real time. When the voice waits long between sentences, call `tighten_voice`, then `replace_narration` with the new `asset_id`.
4. Collect the material, and look at each file before you use it:
   - `capture_page` captures a whole page as one tall picture, at the width of a phone by default. Give `find_texts` to get the box of each text. It hides a cookie or consent banner first. When `banner_may_show` is true, look at the picture before you use it. A page can change between two captures (a banner, a new ad), so take each box from the capture that you use.
   - `find_public_media` searches public domain and CC0 pictures. Look at each `preview_url`, then call `import_public_media` for the one that you choose.
   - `cut_out_subject` frees a person or a thing from its background, on macOS. Look at the edge of the hair and the hands in a still.
   - `cut_clip` cuts the moment you need from a long recording, with no sound by default. Give `hide_regions` with `blur` for a face of a person who did not agree to be shown, and `black` for a private text such as a name, an address, or a number. Give a picture asset to make a safe still. Look at the result with `preview_assets`.
   - `render_html_still` draws a page that you write in the project folder as a picture, for a cover or a title card.
   - Each of these keeps the source of the file, and the export lists it in `credits.md`.
5. Write the scene with `put_scene` and `code`. One scene can carry the whole short. Read `get_scene_guide`, part Code scenes:
   - `useWordCues` gives the time of each phrase of the voice: `at("twenty miles")`. Time each change to a word, never to a guessed second.
   - A word that the voice says twice matches its first place, which can be in another scene. Pick the place with `at({ phrase: "card", after: 0 })` (the first place in this scene), `occurrence`, or a longer phrase.
   - The overlay parts of `@yumekit/scene-kit` give the usual moves: `Sticker`, `DrawnBox`, `Pointer`, `Highlight`, `Mark`, `Flash`, `Shake`, `SlowZoom`, `Picture`, `PageScroll`, `WordCaptions`, and `ChatScreen`.
6. Make or import the music, with its `origin` when the person did not make it. Place the scene, the voice, and the music with `set_timeline`, with `fade_out_frames` on the last music clip. Call `set_ducking` so the music gets quieter while the voice speaks. Call `set_captions` for captions on the words of the voice: a few words at a time, one highlighted word (the spoken word, or your `key_words`), and a style of your own. It keeps the bottom 15% of a tall video clear for the buttons of a phone app. Do not write captions as scene code.
7. Call `contact_sheet` with `at_seconds` at the words that matter, and read every still. Before each full render, also call it with `at_clip_edges`: it shows each clip after it settles and before it leaves, where leftover marks, stacked stickers, and empty frames show. For a close look at any part of a scene, call `preview_scenes` with `at_seconds` or `range`. Read the code of the scenes that you change with `get_work`, part `"code"`, and `scene_ids`. Correct each fault with `edit_scenes`, which changes only the lines that you name, also in many scenes at once. Then look again.
8. When the person asks, call `render_video`. It writes the video at the exact size of the output, at -14 LUFS, and `credits.md` next to it. Check the sound in its `tracks`: the music alone about -29 LUFS, and a dip of 6 to 10 dB under the voice (audio-mix.md).

## What to look for in the stills

- Text on text. A caption on a page or a busy picture needs `backing` in the style of `set_captions`, or on `WordCaptions`.
- A part of a page that you did not mean to show: a banner, a menu, an ad, or a cookie notice that the capture did not remove. Move the scroll stop past it, or capture another page.
- A mark that does not show on its background. A drawn arrow has a dark edge. Give it a `color` that stands out.
- A sticker or a caption that covers what the voice talks about.
- A picture that does not match the words: the wrong person, the wrong place, or the wrong time.
- A frame with nothing new for a long time in a fast short, or a frame with too many new things at once.

## Craft

- When the person records the voice again over a take on camera, call `fit_clip_to_voice` so the mouth moves on the new words. Check the moments that it names with `preview_frames`.
- Show the source. When the voice states a fact, show the page that states it, and mark the words with `DrawnBox`, `Highlight`, or `Mark`. Draw each strike, X, circle, or underline with `Mark` around its target, so it leaves with the target.
- Let the words on screen carry the key word of the sentence, not the whole sentence. The captions carry the rest.
- Change the picture when the idea changes. A cut on a new idea reads as a new step. A cut inside one idea reads as noise.
- Give the end a beat of its own: a short pause, one word on screen, and a sound or a flash on the last word.
- Make the video yours. Choose the colors, the type, and the pace from the subject and the audience, not from another channel.
