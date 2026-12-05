# A story film

This is guidance, not a rule. It comes from the trailer runs of yumekit. Use what serves the film, and know why when you break a line.

The story guide (`get_story_guide`) gives each step in detail, with its craft. It includes the [shot and picture guidance](pictures-and-video.md). For a person, also follow the bodies-and-contacts skill: take the count, the hands, and the contact from the shot.

The person reviews each step as a take: see [review-with-person.md](review-with-person.md). To keep the same people in each shot, see [recurring-characters.md](recurring-characters.md).

## Story first

For a story film (a trailer, a short, an anime), write the story before any shot. A run once made a trailer from a list of 14 shots with no story behind them. The words on screen were generic ("the night is not empty"), the hero won each fight on screen, and two fights and the final encounter came one right after the other. The person rejected it: a trailer shows moments of a longer story, and it was the whole film pressed into 34 seconds.

1. Write the whole story with `set_story`: the premise in one sentence, the world and its rule, each main character (background, want, fear, and what they do not know), the opposing force and why it acts, the arc in 3 to 6 steps, what stays unknown, and the `form` of the film.
2. A request to make a film is not a yes to its story. Skip the take of the story only when the person said in words to go ahead without asking.
3. Write the plan with `set_story_plan`, with the `story_fact` of each shot. A trailer raises a question and never shows how a conflict ends.
4. Put a `trailer-card` between the moments of a trailer, with its `storyFact`, on a hit that `check_music` measured, and end on a `trailer-card` with `variant: "title"`.
5. Test each line on screen: it is good when it could belong to this story only.

An example. The story: in a village where a bell under the frozen lake rings once before each death, a girl who hears it ring for her grandfather goes under the ice to silence it; the keeper of the bell rings it so that nobody dies without a goodbye. The trailer: the girl and her grandfather pull a net from the ice (the world as it was); the card "Every winter, the lake keeps one sound"; frost spreads from under her boot (the break); the card "Tonight it rang for him"; she takes the ice saw from the wall (the stakes); three short moments under the ice (the rise); the title on the biggest hit. It never shows the face of the keeper or how the story ends.

## Craft from the trailer runs

Each line is a principle with its reason. Break one when the film needs it, and know why.

- Show the stakes. Show what the hero loves before the loss, because a viewer feels a loss only after seeing what was lost. In a fight, the enemies fight back and the hero is in danger, or nothing is at stake.
- Put a wide shot before the close ones. A close shot means something only when the viewer knows the place and who is near.
- A trailer is moments from different times and places of a longer story. It never shows how a fight ends, because the viewer must want to see the film.
- Every place makes sense as a place that people built and use. A pond in the middle of a road reads as fake, and the viewer stops trusting the film.
- A character keeps one voice. A video model gives each clip a new voice unless each prompt names the same voice.
- No character jumps place between two shots of one moment. Show the move, or the viewer reads it as a mistake.
- Every word on screen comes from the story. A line is good when it could belong to this story only.
- The music comes before the cut. Cut the shots and land the cards on the beats and the hits of the music that the person chose.

## A film in batches

A 30 second film should take about 10 minutes of work, not hours. Make the work of each take in batches, each in one `generate_assets` call: all sheets, all start (and end) pictures, all clips, then the music. `get_work` names the next batch, what is ready for it, and the time of each stage against the target.

1. The checks of the project decide who checks a batch. In `draft` (the default), check the design of all pictures, then of all clips, with one `check_design` call each. In `critic`, the critic checks each batch with `review_several`.
2. Only a break of the design blocks: a picture with a break cannot start a clip, and a clip shows only its clean part. Every other fault is a note, and you decide.
3. In `draft`, call the critic (`review_plan`, `review_start`, `review_clip`) only when the person asks for a second look.
4. While "Approve pictures before clips" is on, a clip starts only from a picture that the person approved in a take.

## Prompts for a picture, video, or music model

yumekit sends each prompt exactly as you write it, and adds nothing. The model knows nothing but your prompt and the pictures it gets.

- Write each prompt complete and self-contained.
- State the look of every character and of the place in your own words when the picture does not already carry it.
- Keep a video prompt short (under 900 characters) and about this shot only.
- For a shot of a story plan, read `get_shot_brief` first. It gives the art direction, the facts of the cast and the place, the sheets to pass as references, the plan notes, the lessons, the known limits, and the limits of the model.
- Each answer of `generate_asset` gives the prompt as sent. `list_media_requests` lists every request, also the failed ones.
