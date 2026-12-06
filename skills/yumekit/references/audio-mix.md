# The voice, the music, and the sounds

This is guidance, not a rule. You cannot hear sound, so measure what you can, and tell the person what to listen for.

## The voice

- Make one voice for the whole video, in one call, from the words of the script. A voice made line by line changes its tone between lines.
- When the voice does not know a name, give how it sounds in common English words in `pronunciations`. Keep the name in the text.
- Word timings place each change on its word. A voice from `generate_asset` has them. When the timings exist in a file (a transcription from ElevenLabs Scribe, Whisper, Deepgram, or AssemblyAI), give it as `words_file` to `import_asset` or `align_words`: it is free. Otherwise call `align_words` with `replace_estimate: true` on a server with the capability `align`.

## The music

- Choose music that fits the pace of the words. A calm bed under a fast voice reads as two videos at once.
- Place the music on its own audio track with a gain of about -8 to -14 dB, then call `set_ducking` for that track under the voice track. The render then lowers the music while the voice speaks, and raises it again in the pauses.
- With music that has a clear beat, `check_music` gives the beats and the hits. Put the cuts and the big moments on them.
- To end the music softly, give its clip `fade_out_frames`, for example 45 for 1.5 seconds at 30 frames a second. `fade_in_frames` starts a clip softly.
- Music, sounds, and pictures that the person did not make need a credit. Give `origin` to `import_asset`, or call `set_asset_origin` later. When the person gives you a file, ask where it came from.

## Sounds

- A sound on a moment (a click, a whoosh, a hit) makes a cut or a sticker feel solid. Make it with `generate_asset` (capability `sound-effect`) and place it with `place_sound`.
- Use few. A sound on every change soon becomes noise.

## The export

- `render_video` sets the whole mix to -14 LUFS with one gain and a limiter. That is the level of most video sites. You do not have to set it. Its result gives the measured `loudness` and names each used file with no origin.
- Give the person `what_to_check` for the sound: the words to listen to, the moments of the sounds, and whether the music is too loud under the voice.
