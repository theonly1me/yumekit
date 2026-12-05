## Voices from a service of the person

The person can connect a voice service to you, for example ElevenLabs with tools that start with `creative_`. yumekit holds no key for it. You call the service with the connection of the person. Use it when the person asks for a voice of that service, such as their own cloned voice.

1. Find the voice with `creative_list_voices`. Use the voice that the person names.
2. Make one take with `creative_generate_speech`: the lines of the script word for word, the voice, and `generations_count: 1`. Each call costs credits, so never call it again to retry.
3. Wait with `creative_get_flow_run_status` until the run is complete.
4. Get the audio URL with `creative_get_generations`. Download it with your own tools, outside the project, for example in the temporary folder of the system.
5. Call import_asset with kind "audio", the path, speech with the text, and origin: the service, the id of the generation, the model, the voice, and the credits. yumekit stores word timings for the captions. It estimates them from the sound when you give no words.
6. Put the voice in the video with place_narration.

When list_media_tools has a ready `elevenlabs` server, generate_asset gives exact word timings in one call.
