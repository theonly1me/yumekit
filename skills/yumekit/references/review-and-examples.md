## The review

- review_clip, review_start, and review_sheet start an independent critic: a fresh agent that sees only the frames, the measures, the plan, the sheets, and a fixed list. In critic mode it checks each batch. In draft mode it gives a second look when the person asks.
- The critic answers each measured warning, counts what the facts count, and says if the action and each end entry happened. A keep is refused while a warning, a count, or a planned end is not right.
- Read its faults, its notes, and its missed ends. Only a break of the design blocks; every other fault is a note, and you decide what serves the film. Say to the person in one sentence what you made again and why.

## Writing a music prompt

- Give each shot a music_intensity (1 quiet to 5 the peak) and its hits (the second of each strike and each cut). set_story_plan returns the cue sheet in film seconds.
- Write the prompt from the cue sheet: the genre and the mood, the instruments by name, the key and the mode (a minor key for menace), the tempo in beats each minute, then the structure by seconds: [0:00 - 0:06] how it starts, where it rises, the hits with their times, silence just before the biggest hit, where it peaks, and how it ends under the end card. End with "Instrumental only, no vocals."
- Start sparse and low, and add one layer in each section. The music starts normal and grows with the fight. Its loudest part is the peak of the fight, never the end card.
- Taste cannot be measured: when a song is cheap, make two or three candidates, check_music each, and put them in the take of the clips with a note on how each differs. The person picks by ear and drops the others.
- The music comes before the cut, because the cut follows the music: set_tempo with the tempo of the chosen music, cut the shots on its beats, place it with replace_music and its start_seconds, and land the cards on its hits. A cut off the beat feels wrong even when the viewer cannot say why.

## The end card

- Use the colors of the art direction with set_look colors, and a font that fits the film. Show only the words that the person asked for: no prompt sign, no extra line.
- For a trailer, the end card is a trailer-card with variant title: the name of the film on the biggest hit.

## A worked example: a trailer built from its story

The story, with set_story:
- premise: In a village where a bell under the frozen lake rings once before each death, a girl who hears it ring for her grandfather goes under the ice to silence it.
- world: a fishing village on a lake that is frozen for half of the year. The rule: the bell rings once before a death, and nobody has seen who rings it.
- oda: Oda, 12, the apprentice of her grandfather, a net maker. Her parents drowned when she was 4. Wants: to keep her grandfather. Fears: a winter alone. Does not know: her grandfather heard the bell once as a boy, and went under the ice himself.
- ivo: Ivo, 70, the net maker who raised her. Wants: to teach her every net before the spring. Fears: that she follows him under the ice. Does not know: that she heard the bell too.
- keeper (the opposing force): the Keeper of the Bell, a miller who drowned a hundred years ago with no one to say goodbye to. Why it acts: he rings the bell so that nobody dies without a goodbye, as he did. He believes that he is kind.
- arc: the-nets (Oda and Ivo mend nets on the ice), the-ring (the bell rings under her feet, and Ivo hears nothing), the-hole (she cuts through the ice at night), the-keeper (under the ice she finds the keeper and the bell), the-goodbye (she learns why it rings, and must choose between silence and a goodbye).
- unknown: whether she silences the bell, and whether Ivo lives.

The trailer plan: form trailer, 20 seconds, tempo 96, the cards on the measured hits.
1. The world as it was (the-nets): wide, Oda and Ivo pull a net out of a hole in the ice, and a fish flips onto the snow. 3 seconds.
2. Card (world): "Every winter, the lake keeps one sound". 2 seconds, on the first hit.
3. The break (the-ring): close, Oda's boot on the ice; a ring of frost spreads out from under it. 2.5 seconds.
4. Card (the-ring): "Tonight it rang for him". 2 seconds, on a hit.
5. The stakes (oda): medium, Oda looks at Ivo asleep by the stove and takes the ice saw from the wall. 2.5 seconds.
6. The rise (the-hole, the-keeper): the saw breaks through; her lantern sinks into black water; a pale hand under the ice touches the glass. 1.5 seconds each.
7. Title (variant title, flash on the biggest hit): "The Bell Under the Ice". 3 seconds.
8. One bell note over black.

What it leaves out: the face of the keeper and his reason, the goodbye, and whether Ivo lives. No shot shows how anything ends. Each card states a fact that only this story has, and the cards read in order as a small paragraph.

## The faults of the first film, corrected

### 1. The door knob is on the left, the door opens from the right, and a new knob appears. A lit bedroom is behind the door.

The prompt: "In a quiet dark bedroom at night, the girl in the yellow raincoat holds up her glowing round paper lantern, then reaches for the half-open door and pulls it open; warm light spills in."

Why it failed: No hinge side, no knob side, no space behind the door, and the start picture showed the door half open already. Two actions in 4 seconds, and no hand for the lantern.

Corrected: A single continuous shot, no scene cuts. The bedroom of the place sheet: the wooden door on the right wall is closed, hinges on its left edge, a brass knob on its right edge; behind it is the dark hallway. [0-1s] she moves the lantern stick to her left hand and reaches for the knob with her right hand. [1-3s] her fingers close around the knob, she turns it and pulls; the door swings toward her on its left hinges and cold blue hallway light falls across the floor. [3-4s] she steps into the gap, the lantern swinging gently in her left hand. The knob stays on the right edge of the door. Rain runs down the window behind her, the curtain moves in a draft.

### 2. The fireflies and the fog do not move. Only the girl moves.

The prompt: "Hundreds of tiny golden lights drift around her like fireflies, mist moves between the trunks, light shafts shimmer."

Why it failed: A list of things, not motion in time with a cause. A walk, a look up, an orbit, and the lights in 5 seconds.

Corrected: A single continuous shot, no scene cuts. A slow breeze moves from left to right through the clearing: the ferns bend and spring back, the mist drifts right between the trunks, and the fireflies rise and fall in loose spirals, lit and dark in turn. [0-2s] she kneels and sets the lantern on the moss with her right hand. [2-4s] the fireflies drift toward the warm light and circle it; she opens her hand under them.

### 3. A kids story turned into a neon city with fake letters on each sign.

The prompt: "A rain-soaked cyberpunk city at night. The girl walks slowly away down the middle of the wet neon-lit street."

Why it failed: The place came from the request, not from the story, and the action only walks. Signs with no exact text become fake letters.

Corrected: Ask what the girl wants. If she looks for her lost cat, the street is her own street at night, and the shot is an action: "[0-2s] she crouches by the gutter and lifts the lantern with her right hand. [2-4s] in its light, two small eyes shine under a parked car; she reaches out her left hand, palm up." Shop signs are blank painted boards, or carry exact text in quotes.

## Known limits of the picture and video models

Plan around each one with the form that works. review_plan reads the plan against this list when you ask it.

{{knownLimits}}
