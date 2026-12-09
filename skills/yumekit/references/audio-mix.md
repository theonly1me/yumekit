# The voice, the music, and the sounds

This is guidance, not a rule. You cannot hear sound, so measure what you can, and tell the person what to listen for.

## The voice

- Make one voice for the whole video, in one call, from the words of the script. A voice made line by line changes its tone between lines.
- When the voice does not know a name, give how it sounds in common English words in `pronunciations`. Keep the name in the text.
- A voice that waits long between sentences makes a slow video. Call `tighten_voice`: by default it cuts each pause longer than 0.35 seconds to 0.35 seconds, plays the voice 1.06x faster with the same pitch, and sets it to -14 LUFS. It adds a new voice with moved word timings, and reports the old and the new length and loudness. Put it in place with `replace_narration` and `asset_id`. For a calm film, use `longest_pause_seconds` 0.6 to 0.8 and `speed` 1.
- When one word or one line of the voice is wrong, record only that line and call `replace_voice_span` with the start and the end of the wrong part (`get_asset_words` gives the times) and `new_text`. It matches the level of the new line to the old part and moves the later words. Put the new voice in place with `replace_narration` and `asset_id`.
- Word timings place each change on its word. A voice from `generate_asset` has them. When the timings exist in a file (a transcription from ElevenLabs Scribe, Whisper, Deepgram, or AssemblyAI), give it as `words_file` to `import_asset` or `align_words`: it is free. Otherwise call `align_words` with `replace_estimate: true` on a server with the capability `align`.

## The music

- Choose music that fits the pace of the words. A calm bed under a fast voice reads as two videos at once.
- Place the music on its own audio track, then call `set_ducking` for that track under the voice track. The render then lowers the music while the voice speaks, and raises it again in the pauses.
- The level of the music alone matters more than the duck. In a mix at -14 LUFS, aim for music at about -29 LUFS alone, about 15 LU under the voice. Music at about -22 LUFS alone covers the voice, even with a duck. Start with a clip gain of about -14 dB, render, and read `alone_lufs` of the music in the result of `render_video`. Change the gain of each music clip by the difference with `update_clip`, and render again.
- The default duck is light: up to 10 dB down (`depth_db`), down in 15 ms (`attack_ms`), and back in 300 ms (`release_ms`), while the voice is above -40 dBFS (`threshold_db`). Each call of `set_ducking` sets every value, and a value that you leave out goes back to its default.
- Change the duck only for a reason you can name:
  - The music must stay present, for example a song that the person chose: `depth_db` 6.
  - A busy track with vocals or drums fights the words: `depth_db` 14 to 18.
  - The music pumps up and down in each short pause: `release_ms` 600 to 1000.
  - Breaths or room noise of the voice duck the music: `threshold_db` -30.
- Read `duck.dip_db` of the music in the result of `render_video`: how far the music goes down while the voice speaks. A light duck dips about 6 to 10 dB. A dip of 0 means the voice never passes `threshold_db`.
- With music that has a clear beat, `check_music` gives the beats and the hits. Put the cuts and the big moments on them.
- To end the music softly, give its clip `fade_out_frames`, for example 45 for 1.5 seconds at 30 frames a second. `fade_in_frames` starts a clip softly.
- Music, sounds, and pictures that the person did not make need a credit. Give `origin` to `import_asset`, or call `set_asset_origin` later. When the person gives you a file, ask where it came from.

## Sounds

- A sound on a moment (a click, a whoosh, a hit) makes a cut or a sticker feel solid. Make it with `generate_asset` (capability `sound-effect`) and place it with `place_sound`.
- Use few. A sound on every change soon becomes noise.

## The export

- `render_video` sets the whole mix to -14 LUFS with one gain and a limiter. That is the level of most video sites. You do not have to set it. Its result gives the measured `loudness` and names each used file with no origin.
- The result also gives `tracks`: each audio track alone at the level of the finished file (`alone_lufs`), and the dip of each ducked track (`duck.dip_db`). Check the mix with these numbers before you give the video to the person:
  1. The whole mix is about -14 LUFS.
  2. The voice alone is about -15 to -14 LUFS.
  3. The music alone is about -29 LUFS. If it is more than 2 LU away, change its clip gain by the difference and render again.
  4. The music dips about 6 to 10 dB under the voice.
- Give the person `what_to_check` for the sound: the words to listen to, the moments of the sounds, and whether the music is too loud under the voice.
