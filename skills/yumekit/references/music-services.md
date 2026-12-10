## Music and sounds from a service of the person

The person can connect a music service either in their agent program or in yumekit Settings (using `EPIDEMIC_SOUND_MCP_KEY`, a 1Password reference, or a media gateway), for example Epidemic Sound with tools such as SearchRecordings and DownloadRecording. You call the service directly and import the chosen audio into the project.

1. Use the service when the person asks for its music, or asks for real music and has it connected. Before the first download of a project, ask once: a download uses the subscription of the person.
2. Search by the mood, the genre, the tempo, and the length that the film needs. Give the person two to four tracks to choose from, each with its title, artist, tempo, length, and the preview link of the service.
3. Download the chosen track with the tool of the service. Save the file outside the project, for example in the temporary folder of the system. If the service gives a link, download it with your own tools.
4. When the track does not fit the length of the film, ask the service for an edit of that length (EditRecording, up to 5 minutes). Wait for it with PollEditRecordingJob, then download it with DownloadRecordingEdit. If the edit tools are missing, use the whole track: replace_music cuts it to the film.
5. Call import_asset with kind "audio", the path, original_name "<title>, <artist>", and origin: the service, the id of the track, the title, the artists, the part ("full mix", "drums stem", or "60 second edit"), and the license words of the service. Import each stem as its own asset.
6. Call check_music with the asset, then replace_music with asset_id and the best start_seconds. With a story plan, check_music follows its music map. With no plan, it finds the start where the level stays most even under the voice. Call set_tempo with the tempo of the track.
7. For a sound effect, search with SearchSoundEffects, download with DownloadSoundEffect, import it with origin, and add it with place_sound.
8. If the plan of the person cannot download, say so in one sentence, and use the music of this computer.
9. Never put a key of the service in a tool input, a file, or the chat.
