import { describe, expect, it } from "vitest";
import { wordListOf } from "./wordListOf.js";

const kitebird = [
  { text: "Kitebird", start_seconds: 0.1, end_seconds: 0.6 },
  { text: "flies", start_seconds: 0.7, end_seconds: 1 },
];

describe("wordListOf", () => {
  it("reads the words of ElevenLabs Scribe and drops spacing and sound events", () => {
    expect(
      wordListOf({
        language_code: "en",
        words: [
          { text: "Kitebird", type: "word", start: 0.1, end: 0.6 },
          { text: " ", type: "spacing", start: 0.6, end: 0.7 },
          { text: "(wind)", type: "audio_event", start: 0.6, end: 0.7 },
          { text: "flies", type: "word", start: 0.7, end: 1 },
        ],
      }),
    ).toEqual(kitebird);
  });

  it("reads the segments of OpenAI Whisper and the channels of Deepgram", () => {
    expect(
      wordListOf({
        segments: [
          { words: [{ word: " Kitebird", start: 0.1, end: 0.6 }] },
          { words: [{ word: "flies", start: 0.7, end: 1 }] },
        ],
      }),
    ).toEqual(kitebird);
    expect(
      wordListOf({
        results: {
          channels: [
            {
              alternatives: [
                {
                  words: [
                    {
                      word: "kitebird",
                      punctuated_word: "Kitebird",
                      start: 0.1,
                      end: 0.6,
                    },
                    {
                      word: "flies",
                      punctuated_word: "flies",
                      start: 0.7,
                      end: 1,
                    },
                  ],
                },
              ],
            },
          ],
        },
      }),
    ).toEqual(kitebird);
  });

  it("reads a plain list in seconds and skips an entry with no time", () => {
    expect(wordListOf([...kitebird, { text: "home" }])).toEqual(kitebird);
  });
});
