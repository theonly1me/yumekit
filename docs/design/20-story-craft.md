# 20. Story craft

A film is a story told in shots, not a row of pretty pictures. This document defines the story, the plan of shots, the sheets of the cast, one style for the film, continuity between shots, the critic, the checks before money is spent, and the rules that keep each shot natural.

## Current review decisions

The lead requests a review. The critic reports findings and clean ranges. The harness stores the structured result with the story plan.
The engine controls which tools each role can call. The [architecture](01-architecture.md#skills-and-review-decisions) names the owners.

| Operation                         | What the harness checks                                                                                                                                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Generate a sheet or shot          | Plan review is optional. An unresolved fact from the person's brief blocks only affected shots. A shot needs cast facts and reference pictures, including any required hands picture or turnaround.                                                                                              |
| Continue a shot                   | An explicit `continues_shot` uses the previous shot's saved end picture. If the previous shot has no saved end picture and has a refused try, the continuation can start from the plan. Draft mode also allows this when the previous shot needs no design check. A cut can start independently. |
| Generate a clip from key pictures | The person's [picture approval setting](21-simple-studio-and-takes.md#pictures-before-clips-t10) applies first. A shot with a person whose look has facts also needs a standing design check for each supplied key picture. Saved clip ends are exempt.                                          |
| Place a clip                      | For a shot that needs a design check, `place_video`, `set_timeline`, and `put_work` check the frames shown. A design break limits the range. A supported choice from the person can open the design check.                                                                                       |
| Report another critic finding     | Keep the verdict, fault, time, and suggested cut with the review. An anatomy or contact finding alone is advice. The lead can trim, retry, or ask the person.                                                                                                                                    |

The default mode is `draft`. The lead can run `check_design`. In `critic` mode the workflow asks the critic to check batches.
Both modes use the stored design check. Edit the [role and guide passages](../../skills/yumekit/delivery.json) to change the advice a role receives.
The dated runs below explain how the decisions developed.

## Decisions

| Id  | Decision                                                                                                                         | Why                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| C1  | A project can hold a story plan: a logline, what the main character wants, what stands against it, what changes, and a shot list | A paid clip of a shot with no purpose is lost money and slop                                          |
| C2  | A video clip of an `ai-video` or `mix` project, or of a project with a plan, names its shot, or the harness makes no call        | A rule in a text is not a guard. One free call to write the plan is cheap next to one paid clip       |
| C3  | A cast entry has fixed facts in words, and a kind `prop`. Each shot names its cast, and a call for a shot needs their sheets     | The model reads words and pictures. "Knob on the right, hinges on the left" must be in both           |
| C4  | The lead writes the art direction into each picture and video prompt.                                                            | Two shots cannot drift when the same words go into each prompt                                        |
| C5  | A shot with an explicit continuation starts from its predecessor. Cuts can start independently.                                  | The world stays the same across a cut                                                                 |
| C6  | A clip review records what the critic saw. Placement uses the design check of the shown range.                                   | An agent sees a pretty picture and says "looks right". Numbers and a list make it look for the faults |
| C7  | The lead reads a story guide with one tool call: the plan, the sheets, how to write a video prompt, and the review list          | The scene guide teaches code. A film needs a director's guide                                         |
| C8  | The person sees the plan: the logline and each shot with its start picture, its clip, and its review                             | The person judges the story before the money, and sees why a clip was made again                      |

The brief of this work package names these parts S1 to S8. C1 and C2 are S1, C3 is S2, C4 is S3, C5 is S4, C6 is S5, C7 is S6 and S7, and C8 is S8.

## The story plan (C1, C2)

- `bible.json` gets the optional `storyPlan`: `logline`, `want`, `obstacle`, `change`, and `shots`. The plan is part of the story, as the cast is, so it uses the edit `setBible` and is one undo step. A project with no plan does not change.
- A shot has:

| Field        | Meaning                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`         | The id of the shot, for example `strike`                                                                                                                     |
| `purpose`    | Why the film needs this shot                                                                                                                                 |
| `action`     | One action: a verb with its object, and what is different after it. "She strikes the red steel and the blade bends"                                          |
| `placeId`    | The cast entry of kind `place` where the shot happens                                                                                                        |
| `castIds`    | The persons and props in the shot                                                                                                                            |
| `camera`     | `size` (`wide`, `full`, `medium`, `close-up`, `extreme-close-up`), `angle` (`eye-level`, `low`, `high`, `overhead`), and `move` (a camera move id, optional) |
| `seconds`    | The length, 2 to 10                                                                                                                                          |
| `startState` | Where each person and each object is at the start: which hand holds what, which doors are open                                                               |
| `endState`   | The same facts at the end                                                                                                                                    |
| `inherits`   | What the next shot takes from this one                                                                                                                       |
| `reviews`    | The reviews of its clips (C6). The harness writes them                                                                                                       |

- The tool `set_story_plan` writes the whole plan. It keeps the reviews of each shot whose id stays. It refuses a shot id twice and a camera move that is not in the catalog. It gives warnings, and it never refuses a plan for a warning:
  1. A shot in the same place as the shot before has a start state that differs from the end state before it (C5).
  2. A shot has the same start state and end state: nothing changes.
  3. An action uses a verb of passage or of looking (walks, wanders, strolls, stands, looks around, gazes, explores, arrives) and no second verb joined by "and", "then", or "until".
  4. A shot before the last has an empty `inherits`.
  5. The plan has more than two places. One place and one unbroken idea read better than many worlds.
  6. A cast id or a place id of a shot that the cast does not have yet. The sheets come after the plan, so this is a warning.
- `get_work` gives the plan in the story part, and `put_work` does not change it.
- C2: `generate_asset` takes `shot_id`. A call with the capability `video` needs it when the video style is `ai-video` or `mix`, or when the project has a plan. Without a plan the failure is `story-plan-missing`; without `shot_id` it is `shot-not-named`; an unknown id is `shot-not-found`. Each hint names `set_story_plan` or the shot ids. A picture call can give `shot_id` too, for the start picture of a shot.
- Why this strict: a refused call costs one free tool call, and the hint says what to write. A clip with no shot costs money and gives the default of the model, which looks like slop. In a `graphics` project with no plan, a clip that the person asks for still works with no plan, because the person decided it.
- With `shot_id`, the harness adds the place and the cast of the shot to `cast_ids`, so their sheets go with a picture as reference pictures. It no longer adds the camera move of the shot: the lead writes the camera in the prompt. The source record of the asset keeps `shot_id`, so the editor finds the start picture and the clip of each shot.

## Sheets for characters, places, and props (C3)

- `castKinds` gets `prop`: `person`, `place`, `product`, and `prop`. A product sells; a prop is an object of a story, such as a lantern or a sword.
- A cast entry gets the optional `facts`: a list of fixed facts in words, at most 24, each at most 200 characters. `put_cast_member` takes `facts`, and an entry that exists keeps its facts when the call gives none.
- Yumekit adds no sentence of an entry to a prompt. The lead writes the facts that a picture needs in its own words, and `get_shot_brief` gives them.
- A person: age, build, hair, each garment and its colors, marks and their side, five fingers on each hand, which hand holds which prop and how. Its first reference picture is a sheet: front, side, back, and a close up of the face, in the style of the film. Its second picture shows the hands with the prop.
- A place: a wide establishing picture, and a floor plan in words: where the door is, which side its hinges and its knob are on, which way it opens, where the window and the light are, and what is on each wall.
- A prop: a picture from two sides, and its facts: size, material, colors, and how a hand holds it.
- A call with `shot_id` needs a sheet for the place and for each entry of the shot: at least one reference picture and at least one fact. Otherwise it fails with `cast-sheet-missing`, which names each entry and what it lacks. A call that makes a sheet names no shot, so it passes.

## One style for the film (C4)

- The style of the bible (`set_bible` `style`) is the art direction: the medium, the line, the color, the light, the lens, and what never appears. The description of `set_bible` says so.
- The harness adds no art direction to a prompt. The lead writes it into each prompt, and `get_shot_brief` gives it.
- The project look applies to scenes drawn by code. The lead uses the art direction for media prompts.

## Continuity between shots (C5)

- `set_story_plan` warns when a shot in the same place as the shot before starts in another state (warning 1).
- The design check can save the end of the clean part as an image asset. A critic review can save an end picture for any verdict. The plan records its asset id.
- A continuation uses the saved picture directly or through a first picture made with it as a reference. A missing reference returns `continuity-picture-missing`.
- The [current review decisions](#current-review-decisions) describe when a shot can start from the plan.

## The review of a clip (C6)

- `review_clip` takes `asset_id` and `shot_id`. It asks the critic to inspect frames, motion, warnings, and the action of the shot.
- The story plan stores the verdict, faults, and review details. The lead can use the suggested clean range when it edits the clip.
- The measures come from FFmpeg: the clip at 8 frames a second, at 160 by 90 pixels in gray. For each step from one frame to the next, the measure finds the camera shift and zoom that fit best, and what still differs after it is the motion in the world. It gives:
  - `motion`: the mean change of the whole frame in percent, with the camera.
  - `world_motion`: the mean change after the camera move, in percent.
  - `camera_motion`: the mean shift of the camera in percent of the width each second.
  - `regions`: the world motion of each part of a 3 by 3 grid.
  - `start_difference`: the mean difference of the first frame and the start picture of the call, and the largest difference of a part.
- The warnings: `almost-still` (the world hardly moves), `only-camera-moves` (the frame moves, the world does not), `still-background` (5 or more of the 9 parts hardly move), `hard-jump` (one step changes far more than the rest of the clip), `sudden-change` (one part changes far more in one step than in the rest of the clip: a limb or an object that morphs, a door, or a light), and `does-not-start-on-the-start-picture`. "Details of the story plan" gives the limits and the values on the first film.
- The fixed list:
  1. Story: the planned action happened and completed. The end state equals the plan.
  2. Objects: each object keeps its place, its side, and its count: doors, knobs, hinges, windows, props. Nothing appears from nothing or leaves for no reason.
  3. Body and motion, on the frames and on a closer look at each hand and each face at three or more times (`preview_assets` with a region): five fingers on each hand with a natural shape, no merged or extra limbs, the grip on the prop stays in the same hand and does not pass through it, joints bend as a body bends, feet touch the ground and do not slide, weight and balance are believable, cloth and hair follow the move, the face keeps its features, and an action has a start, a contact, and a follow-through.
  4. The character matches the sheet: face, hair, each garment, the side of each mark.
  5. The world is alive: something moves in the background (wind, rain, sparks, cloth, hair, dust), unless the plan asks for stillness.
  6. No writing that a person cannot read, unless the plan gives exact text.
- The lead can trim a clip to its good part or try another prompt within the project limits. Placement follows the [current review decisions](#current-review-decisions).

## How to write a video prompt (C7)

- The tool `get_story_guide` gives the guide as text, as `get_scene_guide` does for code. Its parts: the plan, the sheets, the order of work, how to write a picture prompt and a video prompt, natural motion, the review, and the faults of the first film as worked examples with the corrected prompt.
- A video prompt has: the action in time order with its beats in seconds; the body mechanics of the action in order, with the hand and the grip; the physics that must hold (weight, contact, follow-through); the things that must not change, by name and side; the camera of the shot; what moves in the background, with its cause; and no writing, unless the plan gives exact text. One action in one clip. A medium shot with one clear action beats a busy wide shot with many small hands. Keep hands large in the frame or out of it.
- A fast fight is the hardest case: plan it as short shots, each with one strike and one result, and let the cut carry the speed.
- "Details of the story plan" lists the official guides, with their links, and what each model takes: a first picture, a last picture, reference pictures, and a negative prompt.

## The instructions (C7)

- The [lead passage](../../skills/yumekit/references/lead.md) describes the sequence from story and sheets to clips and placement.
- The server instructions get the same order in step 6, and name `set_story_plan`, `get_story_guide`, and `review_clip`.

## The person sees the plan (C8)

- The editor has the view "The story", from the top bar ("Story").
- The view shows the logline, the three lines (what the character wants, what stands against it, what changes), and one row for each shot: its number, its purpose, its action, its place, the camera in words, its length, the start state and the end state, the start picture, "Play" for the clip, and the review in plain words ("Kept", "Kept from 0.5 to 3.0 seconds", "Made again: the door changes sides"), with the warnings of the measures.
- With no plan, the view says what a plan is and that the AI writes one before a video clip.
- The view uses the patterns of the Files view and the Cast view. It has no new visual design.

## Details of the story plan

### The parts

1. The harness has 61 tools: `get_story_guide`, `set_story_plan`, and `review_clip` are new. The project has no new edit kind: the plan, the reviews, and the facts go through `setBible`, and the end picture through `addAsset`.
2. `set_story_plan` takes the shots in snake case (`shot_id`, `place_id`, `cast_ids`, `camera_size`, `camera_angle`, `camera_move?`, `seconds`, `start_state`, `end_state`, `inherits`). `camera_move` is an id of the catalog of document 16. A shot is 2 to 10 seconds. A plan has 1 to 40 shots.
3. Two states are equal when they are equal in lower case with no punctuation and single spaces. The warning of a walk needs no second verb, so "she walks to the anvil and strikes the steel" passes and "she walks through the neon city" warns. This is a word test, not a reading of the sentence, so it is a warning and not a failure.
4. `set_bible` keeps the plan. It now also keeps the cast when the call gives no `cast`, and an entry with the same id keeps its facts. Before, a `set_bible` with no cast removed the whole cast, so a change of the art direction after the sheets lost them.
5. The lead writes art direction and cast details into its own media prompt.
6. A call with `shot_id` puts the place first in `cast_ids`, then the cast of the shot, then the ids of the call, with no repeats. So the place sheet is the first reference picture.
7. The end picture is a PNG at the end of the kept part, or the last picture of the clip for `keep`, with the id `<clip id>-end` (then `-end-2` and so on). Its source is the tool record `{ server: "yumekit", tool: "save_end_picture", input: { video_asset_id, seconds? } }`, so the Files view says "Made with yumekit". Its label is "End of <label of the clip>".
8. A review is stored for each clip of a shot. A new review of the same clip replaces the old one. The measures stored with it are the mean motion, the world motion, the camera motion, the start difference, and the kinds of the warnings, so the editor shows plain words and never the text for the AI.
9. The story plan checks the range of a shot clip when `place_video`, `set_timeline`, or `put_work` writes it to a timeline.
10. A cast id of the plan that a removed cast entry leaves behind, and a review of a removed clip, stay in the plan. The rules of the store do not check them, so the removal of an asset or an entry never fails because of the plan. The view shows the place as "A place that is not in the cast yet", and a missing clip as "No clip yet".
11. `get_work` gives the facts of each cast entry, and the plan in the story part: each shot with its place, cast, camera, states, what it gives the next shot, and its reviews.
12. The helpers of K10 do not get the three new tools. A helper makes one picture or one scene from the brief of the lead, and the lead keeps the plan and the review.
13. The [lead passage](../../skills/yumekit/references/lead.md) supplies film and spending guidance.
14. The editor loads the Story view as its own file, as the Script view, so the main file of the build stays under 500 kB (498 kB with this change).
15. The start picture of a shot is the first picture of its clip, or else the last picture made with its `shot_id`. With neither, the view shows the end picture of the kept part. "Play" loads the clip only on a click, as in the Files view.

### The measure

17. The measure reads the clip with FFmpeg at 8 frames each second, scaled to 160 by 90 pixels in gray, and softens each picture with a 3 by 3 box. For each step, it tries each shift of up to 4 pixels with no zoom, then the zooms 0.97 to 1.03 around the best shift. Motion is the mean absolute change in percent of full scale. The world motion is the change after the best shift and zoom. A zoom that is not in the list and a rotation stay in the world motion.
18. The limits, in percent of full scale in a step of 1/8 second: `almost-still` when the motion is under 0.3 and no part moves 0.6 or more; `only-camera-moves` when the camera moves 0.5 percent of the width each second or more and the world motion is under 0.3 or under a quarter of the motion; `still-background` when 5 or more of the 9 parts move under 0.6; `hard-jump` when a step changes more than 6 and more than 4 times the median step; `sudden-change` when a part changes more than 4 and more than 3 times its own median in one step, and more than twice the step before, outside a hard jump; `does-not-start-on-the-start-picture` when the first frame differs from the start picture by more than 3 on the whole, or by more than 6 in one part.
19. The tests make each case with FFmpeg from a detailed picture: a still gives `almost-still`, a pan of a still gives `only-camera-moves` with a camera motion of 6.3 (the pan moves 20 pixels a second in a 320 pixel picture, 6.25 percent), a moving square gives motion only in the top left part and `still-background`, a cut gives `hard-jump` between 1.5 and 1.75 seconds, and a clip that starts on its picture differs by less than 1.
20. What the measure cannot catch: the side of a knob, a count of fingers, a hand that changes the prop, a face that changes, fake writing, and a story that does not happen. These need eyes. The check list, the facts of the sheets, and a closer look with `preview_assets` and a region are for them.
21. A sudden change of shape is reported as a change of a part, not as a shape. A real shape measure needs the outline of each object, which a picture of 160 by 90 pixels does not give.

## Decisions for the critic

| Id  | Decision                                                                                                                                                                                                  | Why                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| C9  | The verdict of a clip comes from an independent critic: one fresh turn of the agent program that sees only the frames, the measures, the shot, the sheets, and the fixed list. The lead stores no verdict | A maker who reads its own prompt sees the prompt in the frames                     |
| C10 | Each measured warning gets an answer from the critic: a fault, or a named harmless cause, with its time. A keep with an unanswered warning is refused                                                     | `hard-jump` x8 stood next to a keep with no faults                                 |
| C11 | The start difference is a number. It warns only for another picture. The critic compares the first frame with the start picture side by side                                                              | On these clips the pixel measure cannot tell a redrawn line from a changed scene   |
| C12 | The lead can request an independent review of a sheet with `review_sheet`.                                                                                                                                | The sword sheet drew two swords, and the film had two swords                       |
| C13 | The states of a shot are a list with one entry for each person and prop: where, the side of the screen, which way it faces, who holds it in which hand, its state, and where it enters from               | One text for two characters dodged the checks, and space broke across the cuts     |
| C14 | An explicit continuation uses its predecessor’s end picture when available. See C5.                                                                                                                       | Every start picture was made before any clip, so the guard checked nothing         |
| C15 | Each shot has a size, an angle, a lens, and a move. The plan warns about repeated framing, a first shot that does not start inside an action, and a fight with no close strike                            | Most shots were centered wide shots of a man who faces the camera                  |
| C16 | A strike names its target, the point of contact, the reaction, and the source and path of its effect. The plan warns about a fight shot with more than two opponents                                      | "he's just waving sword n the air and they're dying"                               |
| C17 | Each opponent is a designed cast member. Height against the hero and feet are facts, checked on each clip                                                                                                 | "why do all demons look the same?", "bad guy has no feet"                          |
| C18 | One clip has one camera: a new viewpoint or background with no planned cut is a fault                                                                                                                     | "scene and background changed which make no sense"                                 |
| C19 | The plan has a music map, the music prompt follows it, and `check_music` measures each candidate against it and picks the part of the track that fits                                                     | "The musiic needs to start normal and needs to scale as the fhights are happening" |
| C20 | The final answer about a story video counts the clips kept, cut, and made again, and names each fault that the critic left in the film and each planned thing that did not happen                         | "every shot passes" was false                                                      |
| C21 | The end card of a story film uses the colors and the font of the film, and the `command` scene draws no prompt sign unless the person asks                                                                | The card added "$ " and the default look                                           |

## Decision models for picture review

In Settings, under Services, a person can select a provider for Critic picture review. Classification starts off.
The critic can send the target picture, one cast reference and relevant facts from its active picture review.
The selected provider returns a fault probability, the likely category and confidence in that category.
The [critic instructions](../../skills/yumekit/references/critic.md) explain how to inspect the finding and complete the review.
A missing provider, a spending limit or an unavailable decision leaves visual inspection available.

## The critic (C9, C10, C11)

- `review_clip` takes `asset_id` and `shot_id`, and no verdict. It measures the clip, opens a job, and asks the critic. The critic is one turn of the agent program of the person, the mechanism of `ask_helper`: its own short session, no memory of the making, and the server command of the lead with `--helper <token>`. The engine knows the token as a critic token.
- The critic gets only: the shot (its action, the start and end entries, the strikes, the camera), the facts of each cast entry of the shot, the measured warnings with their times, and the fixed list. It never sees the prompt of the clip or an opinion of the lead.
- The engine exposes the tools for the critic session. See [reviews by the critic](05-harness-mcp.md#reviews-by-the-critic) for their names.
- The answer has: an entry for each item of the list with what the critic saw and when; a count for each object that the facts count (swords, hands, fingers, masks, eyes, bodies), with the expected and the seen number; for the action and for each end entry, happened or not, with the time; the match of the first frame with the start picture, and with the end picture of the shot before; an answer for each measured warning (a fault, or a named harmless cause such as a drawn flash or a planned cut); the verdict `keep`, `cut` with the clean range, or `redo`; and the faults.
- `give_clip_review` refuses an answer that is not whole: an item of the list with no answer, a warning with no answer, a keep with a fault, a warning answered as a fault, a count that differs, an action or an end entry that did not happen, or a first frame that does not match. A cut must hold the action and the end, and each warning inside the cut must be harmless. The critic then corrects its answer in the same turn.
- `review_clip` stores the critic review with `by: "critic"`. The lead can use its verdict and suggested clean range. Placement follows the current review decisions.
- The engine starts a critic for an active agent turn or a request from the person. Without a critic, the review returns `no-critic`. A failed or unanswered turn returns `critic-failed`. Up to three critic turns can run at once.
- The critic instructions make it a strict viewer who hates AI slop, and say that its job is to find faults.
- C11: the start difference stays a measured number. `does-not-start-on-the-start-picture` fires only when the first frame is another picture (a whole difference over 10). The critic answers the match on the side by side picture.

## The fixed list of the critic

1. Story: the planned action happens and completes, with its time. Each end entry holds: happened, or not, with the time.
2. Objects: each object keeps its place, its side, and its count. Count what the facts count. Nothing appears from nothing or leaves for no reason.
3. Bodies: count the bodies, the heads, the arms, the hands, the fingers. No two bodies fuse. Each figure keeps its height against the hero and its feet for the whole clip.
4. Hands and grip: five fingers with a natural shape. The grip stays in the planned hand and does not pass through the prop.
5. Motion: joints bend as a body bends, feet touch the ground, weight and balance hold, cloth and hair follow, and a motion that the plan asks for happens (a group that "rushes" moves).
6. Contact and cause: each strike reaches its target at the planned point, and that target reacts. An effect starts at its source (the blade, the hand) and travels on its path to the target. An effect that appears on the ground or at a random place is a fault. Nothing falls that nothing touched.
7. One camera: the viewpoint, the place, and the background stay one shot. An overhead view that turns into an eye level view with no cut is a fault, not a camera swoop.
8. The cut: the first frame matches the start picture, and the screen side and facing of each character match the end of the shot before.
9. The sheets: face, hair, each garment, the side of each mark, as the facts say.
10. A living world and no unreadable writing.

## Sheets reviewed (C12, C17)

- `review_sheet` takes `cast_id`. The critic sees each reference picture of the entry and its facts, and answers with `give_sheet_review`: `pass` or `fail`, the counts, and the faults. The review is stored on the cast entry with the ids of the pictures it saw.
- The sheet list: a prop shows ONE object (two states of a prop are two entries, or one picture that the facts name as two views of one object, with a rule for where the scabbard is when the blade is out); a person agrees with each fact (the side of a scar, the hand, the fingers); the full body shows the feet and the height against the hero that the facts give; an opponent has its own design and personality (build, face, clothes, weapon, the way it moves and fights), not a copy of another entry; a villain shows the threat that its facts name (scale, stillness, what he does to the space around him), and a design that reads as weak or silly is a fault.
- A shot requires sheet pictures and facts for its place and cast. A person holding a prop needs a second picture of the hands with the prop.

## States you can check (C13, C14)

- `start_state` and `end_state` of `set_story_plan` are lists. Each entry: `cast_id`, `count` (1 by default; more is a uniform group), `where` (the place in the world, in words), `screen` (`left`, `center`, `right`, or `off`), `facing` (`camera`, `away`, `left`, `right`), `held_by` (a person and a hand: `left`, `right`, or `both`), `state` (in words), and `enters_from` (where it waited, or how it enters).
- The plan refuses a shot whose states do not have one entry for each person and prop of the shot, and an entry for an id that the shot does not name.
- Warnings: an entry that changes its `where`, `screen`, `facing`, holder, or hand between the end of a shot and the start of the next shot in the same place; a character that first shows after the first shot with no `enters_from`; a group whose count rises with no `enters_from`.
- C14 uses the explicit continuation in the plan. See [current review decisions](#current-review-decisions).
- A plan with its states as text still loads. It loads, shows, and works as before, and the next `set_story_plan` writes lists.

## Direction (C15, C16, C18)

- The camera of a shot: `camera_size` (`extreme-close-up` to `wide`), `camera_angle` (`eye-level`, `low`, `high`, `overhead`, `over-the-shoulder`), `camera_lens` (`wide`, `normal`, `long`), and `camera_move`.
- A shot can have `strikes`: each with `by`, `target`, `contact` (where the blow lands), `reaction` (what that target does), and an optional `effect` with `kind`, `source`, and `path`.
- Warnings: more than two shots in a row with the same size and angle; a first shot whose action walks, stands, or looks; an action with a verb of a strike and no `strikes`; a fight with no close up or extreme close up of a strike; a fight shot with more than two opponents (the count of the entries of the targets); a strike whose effect has no source.
- The story guide gets "Staging a fight for a trailer": start late in the action, cut on the strike, close on the eyes and the blade, a low angle for power, let the cut carry the speed, one or two opponents, each with its own design, place, attack, and reaction, and the rule of S6 that each clip holds one action.

## Music that follows the film (C19)

- Each shot of the plan has `music_intensity` (1 quiet to 5 the peak) and `music_hits`, the seconds inside the shot that the music marks (a strike, a cut). The plan can have `music_end_intensity` for the end card.
- `set_story_plan` returns the music map as a cue sheet in film seconds. The story guide has "Writing a music prompt": the instruments, the key and the mode, the tempo in beats each minute, the structure by seconds, how it starts, where it rises and peaks, the hits with their times, silence before a hit, how it ends, and "Instrumental only". It cites the official guides (see "Details of the critic").
- `check_music` takes `asset_id`. It measures the loudness and the energy over 2 kHz of the track each half second, finds the start in the track whose curve fits the map best, and gives the fit, the best start, and warnings: the start is at full level, the curve does not rise where the map rises, the peak is not near the planned peak, or the loudest part falls under the end card. It stores the check in the plan.
- With no plan, as for an explainer under a voice, `check_music` has no map to follow. It measures the same loudness, finds the start in the track where the level swings least over the length of the video (or of the whole track when no timeline has clips), and gives that start, the swing in dB, an evenness of `1 - swing / 12 dB` (at least 0), the quietest and the loudest time, and the hits in video seconds. It warns when the swing is over 6 dB and when the track is shorter than the video. It stores nothing, because the Music view lists the checks of a plan. Music under a voice must stay steady so the voice stays clear, and an explainer needs no plan to get that check.
- `replace_music` takes `start_seconds`, the part of the track to start from.
- Taste is not a measure. When a candidate is cheap, the lead makes two or three, checks each, and places the best fit. The Music view lists the checked candidates with their fit, and the person picks by ear with "Use this".
- What the check can judge: where the music is loud and bright against where the plan wants intensity. What it cannot judge: if the music is good, if a hit lands on the frame, the instruments, and the mood. The agent cannot hear. The owner judges by ear.

## Honest final answers (C20) and the end card (C21)

- Rule 36 of the instructions of the AI: a final answer about a story video gives the count of clips kept, cut, and made again, each fault that the critic recorded and that stays in the film, and each planned thing that did not happen. It never says that every shot passes when a fault stays.
- Rule 37: the end card of a story film uses the colors of the art direction (`set_look` with `colors`) and a fitting font, and shows only the words that the person asked for.
- The kit scene `command` takes `prompt`, the sign before the command. With no `prompt`, it draws none.

## The person sees the critic

- The Story view shows, for each shot, the review of the critic in plain words with each fault and its time, the counts that differ, and what did not happen. A review by the maker shows as "Not checked by the critic".
- Each cast entry shows its sheet review: "Checked" or the faults.
- The Music view shows the checked candidates with their fit, best first.

## Details of the critic

### The parts

1. The harness of the engine has 66 tools: `review_sheet` and `check_music` are new for the lead, and `view_for_review`, `give_clip_review`, and `give_sheet_review` are for the critic only. The lead and a standalone `yumekit mcp` see 63. The project has no new edit kind: the reviews, the sheet reviews, and the music checks go through `setBible`.
2. The engine starts the critic with its own token, instructions from `criticInstructionsOf`, and a working folder. The token restricts its tools to the critic interface in document 05.
3. A critic runs inside the chat request of the lead with the program of the lead. Outside a chat request, only a call of the person starts one, with the agent program of the settings. A call of an agent with no chat request (a terminal agent, the bridge) gets `no-critic`, so a tool call never starts an agent program that the person did not start.
4. On the nine clips in this run, a critic turn took 31 to 47 seconds.
5. The frames of a review: `view_for_review` with no input shows the clip at 8 frames each second, as sheets of 12 frames (1.5 seconds each) in 4 columns of 400 pixels, so a 4 second clip is 3 sheets and 32 frames. Then the start picture and the first frame as two pictures, the end picture of the kept shot before in the same place, and each sheet picture of the cast of the shot. A closer look takes a region and a time range and shows up to 24 frames.
6. `give_clip_review` refuses an answer that is not whole, with `review-not-valid` and each issue: an item of the list or a warning with no answer, an end entry with no judgment, no `cut_match` when there is an end picture before, and a differing count with no time. A keep is refused with a fault, a warning answered as a fault, a differing count, an action or an end entry that did not happen, or a first frame that does not match. A cut needs its range inside the clip, at least one fault, the action and each end entry inside the range, and no fault warning or differing count inside the range. A redo needs a fault. A sheet pass is refused with a fault or a differing count.
7. The stored review records the critic, its observations, differing counts, and missed actions.
8. The timeline writers apply the design check to the frames they show.
9. A shot needs sheet facts and pictures. The lead may request a critic review of those pictures.
10. States: each entry of `start_state` and `end_state` is compared across a cut by its `where` and `state` in words (lower case, no punctuation), its screen side, its facing, and its holder. The words are a word test: "on the path" and "in the middle of the path" differ. The warning names each part that changed, so the lead can copy the end entry into the next start.
11. A fight shot has `strikes`, or an action with a verb of a strike (strikes, slashes, cuts through, hits, punches, kicks, stabs, swings the, parries, blocks, clashes, smashes, splits). The count of opponents adds the `count` of each target of `strikes`. A fight shot with no `strikes` gets the warning to name them, and gets no count of opponents. "He spins ... and throws them back" is not a strike verb, so that shot of the trailer is not a fight for the plan tool. These are word tests, so they are warnings.
12. The music map: each shot has `music_intensity` and `music_hits`. When the clips of the shots are placed, the map uses their times on the first timeline; else the plan seconds in order. The part after the last shot is the end card, with `music_end_intensity` (1 by default).
13. The music measure: FFmpeg decodes the file to mono at 16 kHz, once as it is and once through a 2 kHz high pass. Each half second gives the RMS level in dB of both. The level of the music is the mean of the two curves after each is scaled to mean 0 and spread 1. The fit is the Pearson correlation of that level with the intensity of the map, at each start in the file in steps of half a second, and the best start wins. The peak is the loudest 2 seconds of the loudness alone.
14. The warnings of `check_music`: the first 2 seconds are within 3 dB of the loudest while the first shot has intensity 2 or less; the fit is under 0.3; the peak is more than 2 seconds away from the first shot with the highest intensity; the mean level under the end card is within 3 dB of the loudest while the end card has a lower intensity; the music is shorter than the film. The checks are stored in the plan, best fit first, and the Music view lists them as "Music made for the story", each with Play from its best start, "Follows the story N of 100", the warnings, and "Use this" (`replace_music` with `asset_id` and `start_seconds`).
15. What the music check can judge: where the music is loud and bright against where the story wants intensity, and the part of a longer file that fits. What it cannot judge: if the music is good, the instruments, the mood, and if a hit lands on its frame. The agent cannot hear. The owner judges by ear.
16. The Lyria guides: `aistudio.google.com/docs/music-generation` and `aistudio.google.com/docs/lyria-prompt-guide`. Facts used in the guide: name the genre, the mood, and the instruments; give the tempo in BPM and the key ("in D minor"); give the structure by timestamps ("[0:00 - 0:10] Intro: ..."); describe the start, the build, and the climax; place a hit at a second ("a beat drop at 12 seconds"), with silence before a big entrance; say "Instrumental only". Neither page names a negative prompt.
17. C21: the kit scene `command` takes `prompt` (1 to 3 characters) and draws no sign without it. Rule 37 and the guide tell the lead to use the colors of the art direction. The harness does not check the colors of an end card.
18. Engine: the `Chat` interface moved to `chatInterface.ts`, so `chat.ts` stays under 200 lines.

### The start difference (C11)

21. The first frame of a different shot of the same forest against a start picture measures the same: the clip of `leap` against the start picture of `wake` 4.71, `first-wave` against `leap` 5.00, `guard` against `lord-answers` 7.52, `lord-rises` against `guard` 7.42. Another place measures 11.96 (`split` against `whirlpool`) and 13.80 (`whirlpool` against `split`).
22. A best camera shift and zoom, a match of brightness and contrast, and blocks of 5, 10, and 15 pixels do not separate the pairs: a redrawn ink line and fog in a hand-drawn film change as many pixels as a changed figure. A look at the pairs showed real changes in wake (the camera pulls back to the full body), first-wave (two demons missing), split (the giant is the size of the hero), guard (the sword is missing), and leap (other demon poses), and near matches in whirlpool and lord-answers.
23. So the measure stays a number, and the warning fires only above 10, for another picture. No clip of the trailer warns now. The critic answers the match on the start picture and the first frame side by side. It reported a mismatch for 7 clips and none for whirlpool and leap-2.

## Decisions for checks and tries

| Id  | Decision                                                                                                                                                                                                                              | Why                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| C22 | The critic can assess a complete plan and report issues before the lead spends money.                                                                                                                                                 | A refusal of the plan costs no media money. The faults of this run were visible in its text                                    |
| C23 | The story guide has a list of known limits of the picture and video models, with the form that works and its evidence. It is data in one place, and a run can add a limit                                                             | The lead and the plan check use the same list, and a limit is learned once                                                     |
| C24 | The critic distinguishes faults from notes when it gives a verdict. The story plan applies the current review decisions above.                                                                                                        | The critic refused what a viewer would not see                                                                                 |
| C25 | The story plan records tries. The lead can reuse a version or restage a difficult shot.                                                                                                                                               | A loop of remakes from nothing cost most of the money and changed the parts that were right                                    |
| C26 | A failed sheet or shot does not block the film: a sheet can be used with a recorded restriction, and a refused shot does not block the next shot in the same place                                                                    | Three sheets blocked the street, and one shot blocked eleven                                                                   |
| C27 | Sheets and start pictures use the strongest picture model of the service unless the person picked a model. Facts are visual statements. A person's description covers each garment, the hair, the face, and what it must not resemble | Every later picture copies the sheet. A thin description borrowed a known design                                               |
| C28 | The critic can suggest calibration shots. The lead records useful lessons for later calls.                                                                                                                                            | The first two shots teach the rest, before the money of ten more                                                               |
| C29 | The sheet review asks if the design looks like a known character or uniform of an existing work. That is a blocking fault with the parts named                                                                                        | The first hero looked like the characters of an existing series                                                                |
| C31 | A clip with an explicit first frame uses it as its only image reference. The shot design check also applies to supplied key pictures.                                                                                                 | The sheets did their work in the start picture. More pictures and 5,000 characters of facts let the model compose another shot |
| C32 | A fact from the person's brief is protected: the lead cannot remove or change it to pass a review, and the critic judges each fact against it                                                                                         | The lead turned a tall lord into one of the hero's height to pass a review                                                     |
| C30 | The final answer and the Story view give the shots accepted on the first try, the tries of each sheet and shot, and the money spent on refused pictures and clips. The target is at least 10 of 12 on the first try                   | What is measured improves, and the person sees the cost of each redo                                                           |

## The plan check (C22)

- `set_story_plan` accepts `start_picture_prompt` and `video_prompt`. `put_cast_member` accepts `sheet_prompts`. The harness sends the chosen prompt unchanged.
- The new tool `review_plan` starts the critic on the whole plan: the story, each shot with its states, strikes, camera, and prompts, each cast entry with its description, facts, sheet prompts, and restrictions, the art direction, and the known limits (C23). It runs only when the plan and the cast are complete: each shot has its prompts, and each entry of the plan exists with its facts and its sheet prompts.
- Before the critic looks, the harness finds what a word test can find, and the critic answers each finding as a fault or a harmless case: a fact with a bare number or a ratio ("twice the hero's width", "1.5 times", "a little taller"), and a person whose description and facts name fewer than four parts (garments, hair, face, and what it must not resemble).
- The critic answers with `give_plan_review`: each item of the plan list, each finding, and for each shot its difficulty from 1 (easy for the models) to 5 (likely to fail), the known limits it touches, and its blocking faults and notes; for each cast entry its blocking faults and notes; the verdict `pass` or `fail`; and the easiest and the hardest shot (C28).
- The plan list: a fact that no picture can show, or that is a bare number; a pose or a shot on the list of known limits; a shot with more than one action or too much in the frame; a prompt that leaves a visible part undescribed (a garment, a hand, the ground, the background motion); a prompt that contradicts its plan, its start state, or a fact; a person whose description is thin enough that the model will borrow a known design; a place fact that a later shot contradicts; a shot that breaks a restriction of a sheet (C26).
- The review is stored in the plan with a fingerprint of what the critic saw. A change of the plan, the art direction, a fact, a description, a sheet prompt, or a restriction makes it stale. Lessons and reviews of clips do not.
- The lead can request a plan review before a paid call. A recorded unresolved brief fact blocks affected shots with `plan-breaks-brief`.
- The call can supply its own prompt. If the call omits it, the harness can use a prompt from the plan.
- The cost: one critic turn and no media money. "Details of checks and tries" has the time and the tokens on the plan of this run.

## Known limits (C23)

- The list is the constant `knownLimits` of the harness: an id, what the models do badly, the form that works, and the evidence from the three films. `get_story_guide` prints it, and the plan check gets it.
- The first entries: two hands on a prop close up (show one hand from one clear angle); a crowd or more than two opponents; a spin or any move where the view of the camera would change; an effect with no named source; exact scale between two characters (a visual comparison, not a number); a contact on a small target (frame it so the target is large and the contact is the only motion); long thin fingers and claws; legible writing; a character that enters in the middle of a clip; a simile that the model draws literally ("like an old stone lantern"); a part of a body at the edge of the frame that no prompt describes.
- A run adds a limit with `record_lesson` and `is_limit` true, when a sheet or a clip is refused twice for the same cause. The limit is stored in the plan, the story guide of the project prints it after the built-in list, and the next plan check uses it. A builder moves a limit that repeats across films into `knownLimits`.

## Severity (C24)

- Faults affect the critic verdict. The plan records the review so the lead can act on it.
- The critic looks for visible problems with bodies, held objects, contact, first frames, and legibility.
- A note: a viewer would not see it, or the next step can absorb it. A height that differs a little from the facts, a shade of a color, a detail of a hem, a small artifact on a plain surface, a part of the place that the facts do not name, a mark that is too small to see at the size of the shot.
- Report the time and visible consequence so the lead can choose a cut or another attempt.
- The critic counts only what is in the frame. A hand that the camera does not show is not a missing hand.
- The sheet list and the clip list get an item for plain anatomy: each arm joins its own shoulder, the hand at its end is the hand of that side, the elbows and the wrists bend the way a body bends, and arms do not cross through each other. This is the fault of `hero-hands-3` that the critic missed.

## Tries (C25)

- The story plan records failed tries and their causes. The lead can use a previous version as a reference, simplify the shot, or ask the person.

## Nothing blocks the film (C26)

- The lead can use a sheet with recorded review notes.
- A cast entry can record a restriction such as an angle that hides a flaw. The critic can refer to it in the next review.
- The [continuation rule](#current-review-decisions) lets the next shot use the plan when its predecessor has a refused try.
- Why by consequence: a block stops all work for one fault, and the person then pays for a loop or gets no film. A start from the planned state can give a small jump at one cut. The critic sees the cut when the missing shot is made, and the person sees the missing shot in the view. A small jump at one cut is the smaller harm.

## Strong defaults (C27)

- A sheet picture (`sheet_of`), a start picture (`shot_id`), and the second try of a clip use the strongest suitable model of the service, unless the call names a model or the person picked a model in Settings. The strongest is the model with the highest price for one picture (or one second) that accepts the inputs of the call. The result states the model and the price difference to the default.
- Facts are visual statements: "the top of the hero's head reaches the lord's shoulder in a side by side picture", not "a head and a half taller".
- A person's description and facts cover each garment with its color and cut, the hair, the face, and what the design must NOT resemble: "no buttons, no standing collar, no uniform".
- The story guide gets the weak and the strong hero of this run as a worked example.

## Calibrate (C28)

- The plan review can identify the easiest and hardest shots. The lead chooses when to make them.
- The lead can use `record_lesson` for a failed try and apply the lesson when it writes another prompt.
- A lesson whose cause repeats becomes a known limit (`is_limit`).

## Likeness (C29)

- The sheet list gets an item: does the design look like a known character, uniform, or costume of an existing work? A likeness is blocking, with the parts named (the buttoned black jacket, the badge, the cloud pattern).

## The measure (C30)

- `get_work` and the Story view give: the shots accepted on the first try out of all shots, the tries of each sheet and shot, and the money spent on refused pictures and clips (each picture of a refused sheet try that the entry does not use now, each refused clip, and each start picture that only refused clips used).
- Rule 36 of the instructions of the AI: the final answer gives the same three numbers.
- The target is at least 10 of 12 shots on the first try.

## The start picture decides the clip (C31)

- A video call with a first frame sends that picture as its only picture. The harness adds no sheet pictures to it, and refuses a call that gives `reference_asset_ids` with `first_frame_asset_id` (`first-frame-only`). The Gemini server refuses the same pair, and sends the first frame (and a last frame when given) with `task: image_to_video`. The fal server already sends a first frame to the image to video endpoint of each model and refuses references with it. "Details of checks and tries" records each model.
- The prompt of such a call is short and about motion: what moves in time order, the camera, and what stays still. The picture carries the look. The harness adds nothing to it: no lesson and no sentence about the first frame. A video prompt over 900 characters gets a note in the result and a warning in `set_story_plan`.
- `review_start` examines the first picture and an optional end picture. A shot with a person whose look has facts must satisfy the design check of its key pictures.
- The measured `does-not-start-on-the-start-picture` (a whole difference over 10) refuses a keep and a cut of a clip with a first frame: a correct call starts on it.
- A model that accepts a last frame can use an end picture made for the shot. See C53.

## Protected facts from the brief (C32)

- `put_cast_member` takes `brief_facts`: the person's own words about the entry ("a head and a half taller than the hero"). They are stored on the entry. A later call cannot remove or change one (`brief-fact-protected`) unless `person_asked_to_change_brief` is true, only when the person asked in this request.
- The lead's `facts` are the visual statements that the models get. The plan check and the sheet review see the brief facts, and a fact or a picture that contradicts one is blocking.

## Details of checks and tries

### The parts

1. The harness of the engine has 71 tools, and the lead sees 66. New for the lead: `review_plan`, `review_start`, and `record_lesson`. New for the critic only: `give_plan_review` and `give_start_review`. The project has no new edit kind: the plan check, the lessons, the start reviews, and the tries go through `setBible`.
2. `set_story_plan` needs `start_picture_prompt` and `video_prompt` for each shot. An older plan with no prompts still loads and shows, and `review_plan` answers `plan-incomplete` until the plan is written again with its prompts.
3. The plan check is stored with a key: the first 16 hex characters of a SHA-256 of the art direction, the story, each shot without its reviews, and each cast entry of the plan (its kind, name, description, facts, brief facts, sheet prompts, and restrictions). The pictures, the reviews, the lessons, and the music checks are not in the key, so a sheet picture or a lesson does not ask for a new plan check.
4. A failed plan review records notes. Only unresolved protected brief facts can block affected shots through the plan review.
5. The plan stores review findings, attempts, and lessons. Generation uses the inputs and decisions listed under [current review decisions](#current-review-decisions).
6. The strongest model: among the models of the service in use for the capability that accept the inputs of the call (reference pictures, a first frame), the one with the highest lowest price for one picture or one second. Price stands for strength; this is an inference, and it holds for the Gemini, fal, and OpenAI catalogs of today. A person who picked a model that is not the default keeps it. It applies to a sheet picture (`sheet_of`), a start picture (`shot_id`), and a clip of a shot that has a refused try. With Gemini, a sheet is made with Gemini 3 Pro Image at 0.134 US dollars, against 0.0336 for Nano Banana 2.1.
7. `get_story_guide` includes the lessons of the film. The lead can use them when writing its next prompt.
8. Severity: `faults` holds the blocking faults and `notes` the notes, in the answers and in the stored reviews. A count that differs stays blocking, and the critic counts only what is in the frame. A keep or a cut of a clip with a start picture is refused when the measure fires `does-not-start-on-the-start-picture` (a whole difference over 10).
9. `review_start` stores its verdict in `startReviews` of the shot. A second review of the same picture is refused (`already-reviewed`); a picture that did not change keeps its verdict. An end picture of a kept clip needs no start review: the critic saw it as the end of that clip.
10. A video request with a first frame and extra references returns `first-frame-only`. The provider receives the prompt the lead chose.
11. A repeated `review_clip` of a clip that the critic reviewed returns the stored verdict with `stored: true` and starts no critic. `saveVideoFrame` falls back to the last picture of the video when a time past the picture but inside the sound gives no picture (the clip of the third film had 3.000 seconds of picture and 3.029 of sound).
12. Brief facts: `put_cast_member` refuses a call that drops or changes a fact of `brief_facts` (`brief-fact-protected`) unless `person_asked_to_change_brief` is true. The plan check, the sheet review, and the start review show them, and a contradiction is blocking.
13. The measure: a shot is accepted on the first try when it has exactly one try and the critic kept or cut it. The money on refusals is the price of each picture of a failed sheet try that the entry does not use now and that no passed try holds, each clip that the critic refused and never kept, each start picture that only refused clips used, and each start picture that the critic failed. `@yumekit/project/film-measure` computes it for `get_work` and for the Story view.
14. The Story view has a part "Before the money": three numbers (right on the first try, tries so far, money on what failed), the plan check in plain words with its faults, the easiest and the hardest shot, and the lessons. Each shot shows its difficulty, its tries, the start picture check, and the notes. Each sheet shows its notes, its restrictions ("Used with a limit"), its brief facts ("From your brief, kept as is"), and its tries.
15. The critic instructions: rule 5 sorts blocking faults from notes, rule 6 keeps the bar for clips and counts only what is in the frame, rule 7 gives examples, rule 9 is the plan check. "A doubt is a fault" is gone. After the real run below, one more blocking example was added: a trait that the description names as the core of the design and that the picture lacks, and a part that reads as another object.
16. The test server `pricedMediaServer` of `@yumekit/tools` has a second picture model, `priced-image-pro`, so the strongest model can be tested.

### The video models and a first frame

25. Gemini Omni Flash 1.2 (`aistudio.google.com/docs/omni`, no date on the page): a first frame is an image part before the text, with no role; "By default, the model infers the generation mode and media roles directly from your natural-language prompt"; "Setting `task` adds strict constraints, such as limiting input images or locking how multiple media inputs combine"; first and last frame are two images in `input`. The page does not say if references combine with a first frame. The Gemini server now refuses that pair and sends `task: image_to_video` with a first frame.
26. The fal endpoints (each `fal.ai/models/<endpoint>/api`, no date on the pages; read by a helper agent, quoted by its summary): no image to video endpoint takes reference pictures with its first frame. Seedance 2.5 `image_url`, `end_image_url`. Kling 4 `start_image_url`, `end_image_url`, `middle_image_urls` (keyframes, not references). Gemini Omni Flash 1.2 `image_url`, `end_image_url` (10 seconds at most with it); references only on `reference-to-video` (`image_urls`), which takes no first frame. MiniMax H3 `image_url`, `end_image_url`; references only on `reference-to-video`. Wan 3 `start_image_url`, `end_image_url`. LTX 2.5 Pro `image_url`, `end_image_url`. PixVerse 6 `image_url`, no last frame. FLUX 3 `image_url`, and a separate `first-last-frame-to-video` with `start_image_url` and `end_image_url`. Grok Imagine Video 1.5 `image_url`, `end_image_url`, `keyframes`. The fal server already calls the image to video endpoint for a first frame and refuses references with it, so it needs no change. The OpenAI server has no video model.

### The start picture check

34. `review_start` on `start-step-2` of shot 1, the picture whose undescribed right fist became the "lumpy mitten" of its clip: `fail` in 35 seconds, blocking the leg wear that differs from the sheet of the moment, with notes that the framing is wider than the planned close up, that "the lifted sandal is over the puddle's rim, so the landing could miss onto dirt", and that "the right fist is small and undescribed ... Watch it in the clip for lumpiness". So the check names, before the clip, two of the faults that the clip then had. It named the fist as a note, not as blocking.

## Decisions for the plan check

| Id  | Decision                                                                                                                                                                                                                                                                                                     | Why                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| C33 | Each failed plan review records its findings as notes. An unresolved protected brief fact blocks affected shots.                                                                                                                                                                                             | Five checks spent 30 minutes and made nothing. Each later check found new fine points, not fewer faults |
| C34 | A sheet can start with its cast entry and prompt. Other generation checks depend on the requested shot.                                                                                                                                                                                                      | The person sees the first picture in minutes, and the sheets are the slowest part of a film             |
| C35 | A blocking fault of the plan check is only (a) a contradiction with a brief fact, (b) a prompt that contradicts itself, (c) a known limit with no working form used, or (d) a strike or effect with no contact or source. Everything else is a note. At most 3 blocking faults for one shot                  | The critic refused fine points that the film does not need                                              |
| C36 | `set_story_plan` and `review_plan` warn before the money when the planned seconds with one retry of the two longest shots pass the video limit, or the cost estimate passes the spending limit. Only the person can raise a limit, in Settings. The Story view shows the same line in "Before the money"     | The plan of the fourth run could not fit the limit, and nobody knew                                     |
| C37 | The person can set the Codex chat model and the reasoning effort of the picture turn: `YUMEKIT_CODEX_MODEL` and `YUMEKIT_CODEX_EFFORT` of the `codex` server, passed as `-m` and `-c model_reasoning_effort`. With no value, Codex uses its own default. A refused value is a failure that names the setting | The person picks the model of their own plan                                                            |

## The limit of the plan check (C33)

- The plan records the failed check count and its open notes.
- A later review can update the notes. Generation uses unresolved protected brief facts for the affected shots.
- The open faults go where they belong: the blocking faults of a shot to `planNotes` of the shot, of a cast entry (and each finding of the word test that the critic called a fault) to `planNotes` of the entry, and the faults of the whole plan to `planNotes` of the plan. `review_start` and `review_clip` add them to the brief: "Faults that the plan check left open. Look for each one: a fault that shows in the frame is judged by the usual rules, and one that does not show is fine."
- The answer of `review_plan` names each shot with open faults and their count (`shots_with_open_plan_faults`), and `get_work` and the Story view say the same.
- A brief fault names the cast entry, the shot when applicable, the protected fact, and the words to restore. Restoration clears the block for affected shots.

## Sheets do not wait (C34)

- A sheet picture can start while the lead prepares or reviews the plan. The required inputs depend on the requested shot.
- A sheet can use a planned prompt if the call omits one.

## A strict plan check (C35)

- Rule 9 of the critic instructions and the brief of the plan check give the four kinds. The plan list now says, for each item, what is blocking and what is a note.
- `give_plan_review` refuses an answer with more than 3 blocking faults for one shot, a brief fault whose fact is not a fact of the brief of the entry, and a fault of the whole plan that names a shot with no fault of its own. It removes a fault of the whole plan that names a shot whose entry already has a blocking fault, and a fault that repeats word for word, before it checks the answer.

## Before the money (C36)

- The allowance is one retry of the two longest shots. The cost estimate is each sheet prompt of the cast of the plan and one start picture for each shot, at the strongest picture model (C27), plus each planned second and the retry at the video model that applies. A model with no known price counts at the cautious price of document 15.
- `set_story_plan` and `review_plan` store the estimate in `storyPlan.costEstimateUsd`. `@yumekit/project/plan-budget` writes the line from the plan and the limits, so the harness and the Story view say the same words with the limits of now.

## The Codex chat model (C37)

- The two variables are optional settings of the server, not secrets, and follow `YUMEKIT_CODEX_PATH`: the environment, or `yumekit keys set`. The server passes `-m <model>` and `-c model_reasoning_effort="<effort>"` after its own settings and before the prompt. An empty value is no value.
- The product names no model as a default. With no value, the turn is as before.

## Details of the plan check

### The parts

4. The critic can report protected brief facts through `give_plan_review`.
5. New fields: `storyPlan.failedPlanChecks`, `storyPlan.planNotes`, `storyPlan.costEstimateUsd`, `planNotes` of a shot and of a cast entry, and `review.briefFaults` (`castId`, `shotId`, `briefFact`, `restore`, `seen`). None of them is in the key of the plan check, so a note or an estimate does not ask for a new check. `set_story_plan` keeps the count and the notes of each shot id that stays, and `put_cast_member` keeps the notes of the entry.
6. A brief fault counts as restored when its `restore` text is in the facts of the entry, or, for a fault with a shot, in its start picture prompt or video prompt. The test ignores case, extra spaces, and a final period. A brief fault with no shot blocks each shot whose place or cast is the entry. A picture with no shot is not blocked by it.
7. A brief fault in the answer must copy a fact of the brief of the entry (the same test of words), name a cast entry of the plan, and name a shot of the plan when it names one. It counts as blocking and toward the 3 of its shot.
8. The cost estimate uses the strongest picture model of the service in use (C27), or the picked one, and the video model that applies. With no service, the sample server, or Codex, the estimate is 0. A model with no price for its unit counts at the cautious price of document 15.
9. The Story view reads the limits from `/api/media-servers` and writes the line with `planBudgetOf` of `@yumekit/project/plan-budget`, a new entry point that the editor may import (document 01). It shows each shot's open plan faults ("Plan check: ..."), and a plan check that is used up in plain words.
10. The critic considers sheet restrictions when it reviews the plan.
11. A likeness to a known work is a note of the plan check, and stays blocking in the sheet review (C29). The sheet review judges the picture, and the plan check only the words.

### The Codex chat model

22. `codex exec --help` of Codex CLI 0.163.0 gives `-m, --model <MODEL>` ("Model the agent should use") and `-c, --config <key=value>` (a value parsed as TOML). The configuration reference (https://learn.chatgpt.com/docs/config-file/config-reference, no date) gives `model_reasoning_effort`: "Reasoning effort advertised by the selected model, such as `low`, `medium`, `high`, `xhigh`, `max`, or `ultra`. Available levels depend on the model and client." So yumekit checks no list of efforts and lets Codex judge.
23. A refused model ends the turn with `turn.failed` and the message "The '<model>' model is not supported when using Codex with a ChatGPT account." (code `model_not_found`). A refused effort ends it with "Invalid value: '<effort>'. Supported values are: 'none', 'minimal', 'low', 'medium', 'high', 'xhigh', and 'max'." The server turns each into a failure that names the setting. The fake Codex of the tests prints both texts as the real program did.

## Decisions for work at the same time

| Id  | Decision                                                                                                                                                                                                                                                                          | Why                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| P1  | Media calls of different shots run at the same time, with a limit for each service: 3 by default, 2 for Codex, lower with `limits.callsAtOnce`. Only the short write of the project is in a queue                                                                                 | The wait on a service is most of the time of a shot      |
| P2  | The spending limit and the video seconds limit hold the cost of a running call, so calls at the same time cannot pass a limit together                                                                                                                                            | Money stays safe                                         |
| P3  | An explicit continuation uses its predecessor’s end picture under C5.                                                                                                                                                                                                             | After the two calibration shots, each other shot is free |
| P4  | Reviews of different work run at the same time, with at most 3 critic turns. Never two reviews of the same work at once                                                                                                                                                           | A critic turn is 30 to 120 seconds                       |
| P5  | `get_work`, the story guide, and the instructions tell the lead to make all free shots in four steps                                                                                                                                                                              | The lead must know that it can                           |
| P6  | The editor shows each running call with its shot, its service, and its state                                                                                                                                                                                                      | The person sees what runs                                |
| C38 | Continuity is advice. A shot starts on the end picture of another shot only with `continues_shot` (the same camera, one unbroken action). Without it, a call in the same place as the shot before gets a note and is not refused. The plan check notes a missing `continues_shot` | A cut to a new camera position is not a continuation     |

## Details of work at the same time

### The parts

7. `generate_assets` takes 1 to 8 inputs of `generate_asset` and `review_several` takes 1 to 8 reviews (`review_start`, `review_clip`, `review_sheet`). Each part keeps every rule and answers on its own; the whole answer is a failure only when each part failed. The harness of the engine has 73 tools, and the lead sees 68. Why batch tools and not `readOnlyHint`: a client can run a read-only tool with no question to the person, and these calls cost money.
8. The Codex lead gets `mcp_servers.yumekit.supports_parallel_tool_calls=true`, so separate calls in one step also run at the same time there. Cursor is not checked.
9. The limit of a service: a description can give `calls_at_once`. The client runs `min(calls_at_once or 3, limits.callsAtOnce)` calls of one server at once, and the rest wait for a free place ("Waiting for a free place at <server>"). The price is held before the wait. `limits.callsAtOnce` is in `media-tools.json` only, not in Settings.
10. The work board of the harness holds each running media call and review: its id, its shot or cast entry, its service, its state (`waiting` or `running`), its start, and the video seconds it holds. It refuses a second call for the same asset id (`id-in-use`), the same shot (`shot-call-running`), or the same sheet (`sheet-call-running`), because each try needs its review first; and a second review of the same work (`review-running`). The video limit counts the clips in the project and the seconds on the board, and a call leaves the board only after its asset is in the project.
11. The critic desk of the harness runs at most 3 turns and gives each a review job id. The critic tools find their job by that id: the engine passes the job of the critic token, and a direct MCP client sends `_meta["yumekit/review-job"]`. The engine runs critic turns at the same time.
12. The write of a review reads the project and writes it in one queue of the harness (`writeLatest`), so two reviews that end together do not overwrite each other. The slow part (the end picture of a clip) runs before the queue.
13. `continues_shot` names an earlier shot of the plan. The `waits-for-shot` result identifies that shot. The exceptions are listed under [current review decisions](#current-review-decisions).
14. `get_work` reports what each shot needs for the next batch, including sheets, key pictures, or the end picture of an explicit continuation.
15. The editor reads `GET /api/work` and the event `work-changed`, and shows "Making now" above the chat box: each call with its shot or entry, its service ("the critic" for a review), and "Waiting for a free place" or the time it runs.
16. The steering guard (`person-message-waiting`) also covers `generate_assets`.

### The service quota

17. A Gemini interaction that ends with a status other than `completed` gives the code and the message of each entry of its `errors` ("... with the status failed: RESOURCE_EXHAUSTED: <message>"). An API error gives its `status` before its message. Neither gives the key or a header.
18. A message with `RESOURCE_EXHAUSTED` has `_meta: { "yumekit/failure": "service-quota" }`. The client gives the failure `service-quota` with the server and the message, and the hint says that the quota of the service for this model is used up, and that the person can wait or pick another service.
19. After the first `service-quota` of a group, `generate_assets` sends no more calls of that group to that service: each call that still waits for a place answers `service-quota` with "yumekit did not send this call". The calls that already run finish.

## Decisions for lessons and prompts

| Id  | Decision                                                                                                                                                                                                 | Why                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| C39 | A lesson never goes into a prompt for a picture or video model. It goes to the lead only, outside the prompt                                                                                             | A lesson is advice to the lead, and most lessons concern other shots                    |
| C40 | yumekit adds nothing to a prompt for a picture, video, or music model. The model gets the prompt of the lead byte for byte. `get_shot_brief` gives the lead what a complete prompt needs                 | Trust the lead. A model knows only its prompt and its pictures, so the lead writes both |
| C41 | The person can read every request. The view "Requests" in Files lists each media call of the project, also a failed one. `list_media_requests` gives the lead the same list                              | The person can see what a model got, and why a call failed                              |
| C42 | A limit that the person sets in Settings belongs to the project. The engine writes it to the `media-tools.json` of the open project                                                                      | A run lost its limits when its private configuration folder was removed                 |
| C43 | No test can reach a paid service. One guard in each test project removes the media keys, gives each test file an empty configuration folder, and fails a request to a host that is not local or declared | A test inherited `OPENAI_API_KEY` from the shell and picked the `openai` server         |

## Lessons for the lead only (C39)

- The answer of `record_lesson` lists each lesson of the film in `lessons_for_you` and as numbered lines. It says that yumekit sends no lesson to a model.
- `get_work` says the same before its list of lessons.
- `get_shot_brief` lists the lessons too.
- A picture or clip call with `shot_id` answers with the block "Lessons of this film, for you" and `lessons_for_you`. The lead decides which lesson concerns the shot.
- The guide includes lessons as advice. The lead can start another shot without a calibration review or a recorded lesson.

## A prompt as written (C40)

- `generate_asset` sends `input.prompt` as the call gives it. For the first try, it sends the prompt of the plan (C22).
- The harness adds no art direction, no sentence of the cast, no lesson, and no sentence about the first frame. It adds no camera sentence, no restriction, and no plan note. A defect that changes the prompt throws.
- The answer gives `prompt_from_you` (the prompt for the model) and `prompt_characters`. Its line says: "The prompt for the model is exactly as you wrote it".
- A video prompt over 900 characters gets a note with its length in the answer, and a warning in `set_story_plan`. It is not a refusal.
- `get_shot_brief` takes `shot_id`, and the `server` and `model` of the clip. It gives the facts of that shot only:
  - the action, the camera, the start state, and the end state;
  - the art direction;
  - each person, place, and prop of the shot, with its description, facts, brief facts, restrictions, plan notes, and sheet pictures;
  - the plan notes of the shot, and the prompts of the plan;
  - the lessons, and the known limits that the plan check named for the shot (each known limit before a plan check);
  - the limits of the picture model and the video model in use: a first frame, a last frame, references, and the lengths.
- `get_work` points to `get_shot_brief`.
- The lead, the standalone MCP client, and the story guide receive prompt guidance from the skill. The setup skill remains readable on its own. The guidance covers these points:
  - Write each prompt complete and self-contained.
  - The model knows nothing but the prompt and its pictures.
  - State the look of every character and of the place in your own words when the picture does not carry it.
  - Keep a video prompt short and about this shot only.
- The checks of a result do not change: the start picture against its sheets, and the clip against its first frame.

## The record of requests (C41)

- `@yumekit/tools` records each call of `MediaTools.run` in `<project>/.yumekit/requests.json`, next to the record of paid calls.
- The record holds a call that a service made or failed. It also holds a call that the spending limit or a missing key refused.
- The harness records a clip that its video seconds limit refused, with `MediaTools.recordRefusal`.
- A refusal of a rule of the story (a plan check, a review) is not a media call. The record does not hold it.
- `MediaTools.requests()` gives the records, the newest first. `GET /api/media/requests` gives them to the editor.
- `list_media_requests` gives the lead the newest 20, or `count` up to 50. `failed_only` gives only the failed ones.
- The view "Requests" is a tab of the Files view. Files lists what each call made. Requests lists the calls that made it and the calls that failed, so the two belong together. The Story view shows only the shots of a story film, and most requests (voice, music, sheets) are not shots.

## Limits of the project (C42)

- `MediaTools.setLimits` writes `limits` of `<project>/media-tools.json`, and keeps each other field of the file.
- Before, it wrote the user file. A limit of a project file wins over the user file, so the field of Settings could do nothing.
- The user file still gives the limit of a new project, and the person edits it by hand. Settings names each limit "in this project".

## The test guard (C43)

- The guard is in `packages/tools/src/testing/guard`.
- `globalSetup.ts` runs once for a test project:
  1. It points `YUMEKIT_CONFIG_DIRECTORY` at an empty temporary folder.
  2. It starts each server of `tools/` from its source, and reads the `keys` of its description.
  3. It removes each of those variables from the environment.
- `nodeTestGuard.ts` runs before each test file. It removes the keys again, and gives the file its own empty configuration folder. A test that sets the folder itself wins. It also replaces `fetch`.
- `browserTestGuard.ts` replaces `fetch` in the browser projects.
- The guarded `fetch` lets through 127.0.0.1, `localhost`, `::1`, the page of a browser test, and each host that a test declares with `allowTestHosts`.
- Any other request fails with "A test asked for <address>. No test may reach a real service". The test then fails, also when the code under test caught the failure.
- A media server runs as its own process, where the guarded `fetch` does not reach. That server gets no key: the keys are gone from the environment, and the configuration folder has no key file. A hosted server checks its key before a request.

## Details of lessons and prompts

### What yumekit no longer adds

1. Each addition that yumekit does not make, and where it was before:

   | Addition                                                                                   | Where it was                                                           | For                                                                           |
   | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
   | "Lessons of this film: ..."                                                                | `withPromptAdditions` in `storyPlan/promptAdditions.ts` of the harness | Each picture and clip of a project with a lesson                              |
   | "Art direction: <style>."                                                                  | The same function                                                      | Each picture, and each clip with no first frame                               |
   | "The first picture is the exact first frame of one continuous shot with no cut; ..." (C31) | The same function                                                      | Each clip of a shot with a first frame                                        |
   | "<name>: <description>. Fixed: <fact>; <fact>." for each cast entry (C3)                   | `withCast` in `cast/castRequest.ts`                                    | Each picture, and each clip with no first frame, with `cast_ids` or `shot_id` |
   | The sentence of the camera move (document 16, N2)                                          | `inputWithCameraMove` in `media/videoChoices.ts`                       | Each clip with `camera_move`                                                  |
   | The camera move of the plan as `camera_move` of the call, and so its sentence              | `shotRequestOf` in `storyPlan/shotRequest.ts`                          | Each clip of a shot whose call gave no `camera_move`                          |

2. Restrictions and plan notes were never in a prompt. They go to the critic and to the plan check, and now to `get_shot_brief`.
3. Some parts of a call stay, because they are not text in the prompt:
   - the sheet pictures of `cast_ids` and of the cast of a shot, as reference pictures of a picture call. The pictures of the call go first, up to the maximum of the model;
   - the refusal `first-frame-only`;
   - the strongest model for a sheet and a start picture (C27);
   - `camera_move`, as a record of the move.
4. The editor writes the sentence of a camera move into its own prompt when the person picks a move in "Make a real video clip". The person picked the move, so the sentence is part of the prompt of the person. When the sheet opens on a clip again, it shows the prompt without that sentence and picks the move.
5. Two servers of yumekit still wrap a prompt, because their service needs it:
   - The Codex picture server gives the Codex program an order around the prompt. The order says: make one picture and run no other tool. It gives the shape and the references, and then "Picture: <prompt>".
   - The Gemini music server adds the length and the instrumental sentence from its settings, because Lyria takes the length only in the prompt.

   Neither adds a fact, a lesson, or a style. They are not in `prompt_from_you`, because the harness does not see them.

### The parts

6. The harness of the engine has 75 tools, and the lead sees 70. `get_shot_brief` and `list_media_requests` are new, and both are read-only.
7. The record file is `{ "requests": [...] }`, with sorted keys, 2 spaces, and a final newline (document 03). Each record has these fields:

   | Field                    | Meaning                                                             |
   | ------------------------ | ------------------------------------------------------------------- |
   | `at`, `seconds`          | When the call started, and how long it ran                          |
   | `capability`, `asset_id` | What the call made, and the asset id of the call                    |
   | `shot_id`                | The shot of the call, when it names one                             |
   | `server`, `model`        | The service and the model                                           |
   | `prompt_from_you`        | The `prompt` of the call, or the `text` of a voice                  |
   | `pictures`               | Each picture sent, with `role` and `file` (the path in the project) |
   | `settings`               | Each other input with a plain value, such as `duration_seconds`     |
   | `usd`, `basis`           | The cost of a charged call                                          |
   | `files` or `failure`     | The files made, or the `kind` and the text of the failure           |

8. The role of a picture is `first-frame`, `last-frame`, `reference`, or `media`. The record never holds a header.
9. A server can echo its key in a failure. So the tools write `[<VARIABLE>]` in place of the value of each key that a server declares, in the prompt and in the failure text.
10. The record keeps the newest 500 requests.
11. When the record file is not valid, `MediaTools.requests()` fails with `request-log-not-valid`. yumekit then adds nothing to it until the person removes the file. Media calls still run: the record is for the person, and no money depends on it.
12. A call to a service that does not exist (`server-not-found`) keeps the name that the call gave. When the usage limit of a plan refuses a call and yumekit sends it to another service, the record holds two requests.
13. The view shows each request as a card:
    - "Made" or "Failed", the kind in words, the asset id, the shot, and the time;
    - the service and the model, the cost ("Free", "Not charged", or "About $0.40"), how long it ran, and the settings in words;
    - each picture sent, with its role ("Start picture", "Reference");
    - the prompt with its length, in four lines with "Show the whole prompt";
    - the file made, or the failure text with its kind.
14. "Only the failed ones" filters the list. The view reloads when the work of the AI changes.

## Decisions for the story

The principle: trust the lead, give it full information and good guidance, and check results. Do not add blanket rules that block.

| Id  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Why                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| C44 | A story comes before shots. `bible.json` gets `story`: the premise in one sentence; the world and its rule; each main character with background, want, fear, and what they do not know; the opposing force and why it acts; the arc in 3 to 6 steps; what stays unknown at the end. The tool `set_story` writes it. `get_work` and the Story view show it first, above the shots. A plan with shots and no story gets a note from `set_story_plan`, not a refusal. A cast entry links to a character of the story | A list of shots with no story gives generic words and scenes                  |
| C45 | The film has a form: `form` of the story plan is `trailer`, `short`, `explainer`, `music-video`, or `other`. The story guide gives the craft of each as advice with reasons, and the usual parts of a trailer                                                                                                                                                                                                                                                                                                     | A trailer that shows every fight to its end reads as the whole film           |
| C46 | Every word on screen and every spoken line comes from the story. A shot and a card can carry `story_fact`, the id of a part of the story. A card or a line with no story fact gets a note. The guide gives the test: a line is good when it could belong to this story only                                                                                                                                                                                                                                       | "the night is not empty" could belong to any film                             |
| C47 | A trailer card is a kit scene, `trailer-card`, with `variant: "title"` for the title. It costs nothing and uses the fonts and the look of the project. A card lands on a measured hit of the music when `check_music` measured one, else on the beat grid, and the answer says which                                                                                                                                                                                                                              | "a black screen ... with text ... like a real cinematic trailer"              |
| C48 | The person approves the story before money, as a free step: after `set_story`, the lead shows the story in plain words and asks for a yes or changes, unless the request said to go ahead without asking. An instruction and a `get_work` line, not a gate                                                                                                                                                                                                                                                        | A wrong story wastes every paid shot after it, and the question costs nothing |
| C49 | The story guide and `skills/yumekit/SKILL.md` get "Story first", with its reasons and one worked trailer built from an invented story                                                                                                                                                                                                                                                                                                                                                                             | A lead follows a reason better than a rule                                    |

## The story (C44)

- `story` has `premise`, `world`, `worldRule`, `characters` (each with `id`, `name`, `background`, `want`, `fear`, `doesNotKnow`), `opposingForce` (`id`, `name`, `what`, `why`), `arc` (3 to 6 steps, each with `id` and `text`), `unknownAtEnd`, and `approval?`.
- The parts of the story have ids for `story_fact`: the fixed ids `premise`, `world`, and `unknown`, and the id of each character, of the opposing force, and of each step of the arc.
- `set_story` replaces the whole story as one undo step, through `setBible`. It refuses an id that two parts share, or a fixed id, with `id-in-use`. Its answer lists the ids and says what to ask the person.
- `put_cast_member` takes `story_character_id`, the character or the opposing force that the entry plays.
- `get_work` gives "### The story" in the story part, after the voice and before the cast and the plan, with the id of each part in brackets.
- The Story view shows the story first: the premise, the answer of the person in plain words, the world and its rule, each character with what they want, fear, and do not know and the sheet that draws them, the opposing force with its reason, the arc, and what stays unknown.

## The form (C45)

- The story guide has "The form decides the structure": the craft of each form with its reason, and the usual parts of a trailer (the world as it was, the break, the stakes, the rise, the title), with what to leave out.
- `set_story_plan` notes a plan with no form, and gives the craft of a trailer in its answer for a trailer. The Story view shows the form above the logline.

## Words from the story (C46)

- A shot has `story_fact`. A card has the prop `storyFact`. The Story view shows "From the story: ..." in each shot row.
- Notes, never refusals: a card with no story behind it, with no `storyFact`, or with a `storyFact` that the story does not have; a shot whose `story_fact` is not a part of the story; a shot with words in quotes in its prompts and no story fact.

## The trailer card (C47)

- `trailer-card`: black, or the background of the look, or a still frame behind; one or two short lines in the display or body font of the look, with wide tracking; a fast fade in, a slow push, a hard cut out, and an optional flash of one frame on the beat where the words land. `variant: "title"` draws the name of the film larger.
- `check_music` measures the hits of a track. The answer of `put_scene`, `put_work`, and `set_timeline` says where each card lands: on a measured hit, on a beat of the grid, or between beats, with the nearest hits.

## The person approves the story (C48)

- Rule 42 of the instructions of the AI and step 6 of the server instructions: after `set_story`, end the turn, show the story in plain words, and ask for a yes or changes. A request to make a film is not a yes to its story. Skip the question only when the request says in words to go ahead without asking.
- `get_work`, the answer of `set_story`, and a note of `set_story_plan` say when the person has not said yes yet. No tool refuses for it.

## Story first in the guide and the skill (C49)

- The story guide starts with "Story first" (the order of work), then the form, the words, the cards, and later "A worked example: a trailer built from its story". `skills/yumekit/SKILL.md` has the same section in short.

## Details of the story

### The parts

1. The harness of the engine has 76 tools, and the lead sees 71: `set_story` is new. The project has no new edit kind: the story, the form, the story facts, and the hits go through `setBible`.
2. The kit already had `title-card`: an opening title with an accent circle that grows in and left aligned words that rise in. It does not fit a cinematic card, and a mode that changes all of its drawing would be two scenes in one. So the new scene is `trailer-card`, and `variant: "title"` is its larger form. The kit has 27 scenes.
3. The props of `trailer-card`: `lines` (1 or 2, at most 60 characters each), `variant` (`card` or `title`), `face` (`display` or `body`), `scale` (0.5 to 2), `tracking` (0 to 0.6 em; 0.28 for a card and 0.14 for a title by default), `capitals` (true by default), `color`, `background` (`black` or `look`), `backgroundAssetId` (a picture or a video, shown from its start and darkened by 62 percent), `landsOnBeat` (0 to 16), `holdSeconds`, `flash`, and `storyFact`, which does not draw.
4. The motion: the words fade in over 0.12 seconds from their beat. They push from 1 to 1.05 times their size until the end of the hold, and a still behind them pushes from 1.04 to 1.10 times over the clip. At the end of the hold the words cut to black with no fade. The flash is one frame of warm white (#f2eee6) on the frame where the words land. A calm look has no push and no flash. A clip too short for its beat brings the words in sooner, as each kit scene does, so a clip of one frame shows them.
5. The colors: black (#000000) by default. `look` takes the background of the look, also the own colors of `set_look`. The words take `color`, else the text color of the look when its contrast on the background is 4.5 or more, else warm white.
6. Two text roles join the type scale: `filmCard` (5.6, 6, and 6.2 units in wide, square, and tall) and `filmTitle` (12, 11, and 11). The words sit between the side margins of the film grid, in the true middle of the picture, and out of the caption area.
7. The hits: `measureMusicCurve` of `@yumekit/render` gives `hits`. It reads the level in windows of 20 milliseconds. A hit is a window at least 9 dB over the mean of the 10 windows before it, and at most 14 dB under the loud level of the track (the 95th percentile of all windows). Two hits are at least 0.3 seconds apart, and a track gives at most the 48 strongest. `check_music` stores them in seconds of the track as `hits` of the music check, and lists them in film seconds from the best start. A test track with two bursts at 1.0 and 2.5 seconds gives exactly those two hits.
8. The landing: the words land at the start of the clip plus `landsOnBeat` beats (half a second for a beat with no tempo, as in the film kit), minus the scene start of the clip. The hits are those of each audio clip in the video whose asset has a music check with hits, moved by the start and the asset start of the clip. On a hit means within 2 frames. On the grid means within 1 frame of a whole or a half beat. `put_scene` (for that card), `put_work`, and `set_timeline` add one line for each card clip and `card_landings` with `lands_on`: `hit`, `beat`, or `off`. `get_work` lists the cards with their lines, their story fact, and their landing.
9. The harness never moves a card. "Cards land on measured music hits" is reached by the measured hits, the guide, and an answer that says where each card landed. A snap of the start could move a cut that the lead chose, or make a card overlap a shot. This is the principle of the package: full information, no blanket rule.
10. The answer of the person: `story.approval` is `person-said-yes` or `request-said-go-ahead`, or it is absent. `set_story` keeps an approval only when the story stays the same word for word, so a changed story is asked again. The person answers in the chat, and the lead records the yes with a second `set_story` call. No tool refuses for a missing yes. The first real run (item 16) showed why the words "end the turn" are needed: with "before any money", the lead of a free graphics film did not ask, and it stored `request-said-go-ahead` for a request that did not say it.
11. A spoken line has no field of its own. The story fact of its shot covers it. A shot whose start picture prompt or video prompt has words in quotes and no story fact gets a note. This is a word test, so it is a note.
12. `put_cast_member` notes a person with no `story_character_id` when the project has a story, and a link to an id that is not a character or the opposing force of the story.
13. The key of the plan check does not hold `form` or `story_fact`, because they do not change a picture. The critic of the plan does not see the story yet.
14. The instructions of the AI get rule 42. The server instructions name `trailer-card` in step 3, and `set_story`, the question to the person, the form, the story fact, and the cards on the hits in step 6. `list_kit_scenes` names `trailer-card` for a trailer.

## Decisions for looks and design

| Id  | Decision                                                                                                                                                                                                                                                                                                                                                                        | Why                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| C50 | A character has base facts and one or more looks. Base facts belong to the person (face, eyes, hair, marks, build) and no look changes them. A look is a named costume and prop set with its own sheets. Every character has the look `default`. A new look of a character who exists is the decision of the person, and the entry records the words                            | A costume belongs to the scenes where the person wants it. The face never changes |
| C51 | Each shot names the look of each character (`cast_looks`, default `default`). A look does not change inside a shot. `get_shot_brief` gives the base facts, that look, and its sheets                                                                                                                                                                                            | The lead and the critic know which costume a shot wears                           |
| C52 | A look can have a kit: `expressions`, `poses` (the action poses that the shots need, named), and `hands-props` sheets. `get_work` proposes the poses, and `get_shot_brief` names the pose nearest to the start of a shot. Each sheet is checked against the turnaround of its look. The kit is a help, not a gate                                                               | Solid still pictures of each pose are easy for a video model to animate           |
| C53 | A shot can have a start picture and an end picture (`end_picture_asset_id`), both checked against the look. The clip then gets the first and the last frame, when the video model takes a last frame                                                                                                                                                                            | A move with a clear end pose ends on a checked design                             |
| C54 | The design check is the one hard check on results: an enlarged crop of each character next to the turnaround of its look, and a fixed list made from the facts, answered yes, no, or cannot see for each frame. A no on a key picture blocks its clip. A no in a clip sets `clean_until_seconds`, and `place_video` takes only the part up to it, and nothing under 1.2 seconds | "the lead's own look had passed it"                                               |
| C55 | The person can choose an asset: `person_kept` on a picture or a clip passes the design gates and is shown as the decision of the person                                                                                                                                                                                                                                         | No rule blocks what the person chose                                              |
| C56 | The story guide and `skills/yumekit/SKILL.md` get "One design, every frame" with these reasons and the working forms of the run                                                                                                                                                                                                                                                 | The lead writes the design into its own prompts                                   |

## Looks (C50)

- `put_cast_member` takes `looks`: each with `look_id`, `name`, `clothes` (each garment with its construction), `props` (each with `name`, `count`, and `side`), `sheets` (each with `asset_id`, `kind`, and for a poses sheet `poses`), and `person_asked_for_it`. `facts` are then the base facts.
- A new look other than `default` of an entry fails with `look-needs-person` unless it gives `person_asked_for_it`: the words of the person from the request or from a message. The entry keeps the words as `personAsked`. Nothing refuses a look that the request of the person already describes: the lead gives those words.
- `get_project`, `get_work`, the Cast view, and the Story view show the looks. A person with no look gets a warning in `put_cast_member` when the project has a plan.

## The look of a shot (C51)

- `set_story_plan` takes `cast_looks` for each shot, for example `{"hero": "rain-cloak"}`. It warns about a person that the shot does not name and about a look that the entry does not have yet. It refuses neither: the sheets come after the plan.
- A look does not change inside a shot. A change of clothes is a cut to a new shot.
- A start picture uses the sheets for the selected look. A non-default look needs its turnaround, or the request returns `cast-sheet-missing`.
- `get_shot_brief` gives, for each person, the base facts, the look with its clothes, props, and sheets, and the nearest pose.

## The kit of a character (C52)

- `generate_asset` with `sheet_of` takes `look_id`, `sheet_kind`, and `poses`. With `sheet_kind` `poses` and no `poses`, the source record keeps the poses that `get_work` proposes for that look, so the sheet knows what it shows. yumekit adds nothing to the prompt: the lead writes one figure for each pose.
- `get_work` proposes one pose for each shot of each look: the shot id, the state of the person at the start, the facing, and the prop in a hand.
- A kit sheet (expressions or poses) waits for no review and has no rule of tries. `review_sheet` with `look_id` checks the turnaround and the hands of the look with a verdict, and each kit sheet against the turnaround with the design check. A kit sheet with a break shows in the brief as "do not pass".
- `get_shot_brief` names the pose on a poses sheet whose name starts with the shot id, or else the pose with the most words in common with the start of the shot. The lead passes that sheet as a reference of the start picture.

## Key pictures (C53)

- `generate_asset` takes `key_picture` `end` for the end picture of a shot. It waits for no other review and has no rule of tries of its own.
- `review_start` takes `end_picture_asset_id`. One critic turn checks the start picture against the start state and the end picture against the end state, with the design check of both. The start review keeps `endPictureAssetId`.
- The design check also applies to a supplied last frame when the shot needs it. Gemini passes it as `last_frame_path`. `get_shot_brief` reports model support.
- The difference from the picture of the end of a kept clip (`<clip>-end`, C5): the end picture of C53 is a target that the lead makes before the clip, and the clip ends on it. `<clip>-end` is a result that yumekit saves after the review, at the end of the clean part, so that the next shot can continue from it. A clip with a design break saves `<clip>-end` at its last clean moment, so a continued shot never starts on a broken design.

## The design check (C54)

- The list is made from the facts: each base fact, each garment of the look, and each prop with its count and side ("Exactly 1 sword in a black scabbard, tucked through the rust-red sash on his left hip").
- The frames: each key picture; for a clip, the start, the middle, the end, and each moment that the measure flags.
- The checker looks at an enlarged crop of each person next to the turnaround of the look, and answers each question with `yes`, `no`, or `cannot-see`, with what it saw. For `no`, the observation names the visible discrepancy. The checker may clarify it in `visible_conflict`. Hidden or uncertain details stay out of review notes. See the [critic guidance](../../skills/yumekit/references/critic.md).
- In draft mode the lead uses `check_design`. In critic mode the lead can request design checks through `review_start` or `review_clip`.
- A no on a start or end picture marks a break. A clip from it fails with `design-break` unless the person chose the picture.
- A no in a clip sets `clean_until_seconds`: the last clean frame before the first break. `place_video` refuses a placement that shows the clip past it with `design-break-in-range`, and refuses any placement when the clean part is under 1.2 seconds.
- The Story view shows a mark for each shot: "Same design all through", "Same design until N seconds", "The design changes", or "Kept by you".

## The person decides (C55)

- `person_chose_this_picture` of `generate_asset` and `person_chose_this_clip` of `place_video` take the words of the person. The design check of the picture or the clip keeps them as `personKept`, and the gates of C54 let it pass. `get_work` and the Story view show the words.

## The guide (C56)

- The story guide has the section "One design, every frame", and `skills/yumekit/SKILL.md` has the same section in short. Both give the reasons above and the working forms of the run: name the construction of each garment (a sleeveless coat over a sleeved kimono), give each prop its count and side, and keep hands small unless the shot is about them.

## Details of looks and design

### The decisions

1. The crop of a person and the turnaround of the look are one picture. They stand side by side at the same height, so a figure of the turnaround has about the size of the person. When side by side would show the crop smaller than its own pixels, they stand one above the other, and the crop gets the most pixels. The picture stays within 1568 pixels on its longest side and 1.15 million pixels, a size that the agent programs read without a cut.
2. The crop of the design check shows the whole person, from the top of the hair to the feet or to the edge of the frame.
3. An answer for a person at a frame needs a crop of that person at that frame in the same review: the same picture, or a time of the clip within 0.07 seconds. Otherwise the answer fails with "without its enlarged crop". `check_design` keeps the crops of the lead for each picture or clip while the engine runs.
4. A break line ends a fact with one period before "Seen".

## Decisions for the model of each role

| Id  | Decision                                                                                                                                                                                                                                                                                                        | Why                                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| C57 | `settings.json` holds the model and the effort of each role (`lead`, `critic`) for each agent program, as `models`. The adapters pass a choice to the program. No choice gives no flag. The Settings view shows the two choices of the chosen program, and the chat shows the model and the effort of each turn | The last run set the model with a variable outside yumekit. The owner wants a choice in yumekit |
| C58 | The Codex picture tool adds nothing about what to draw. It keeps only the words that say how to use a file                                                                                                                                                                                                      | "i want lead to do so rather than us hardcoding"                                                |
| C59 | `set_story` takes `form`, and the story keeps it. The form of the film is the form of the story, else the form of the plan                                                                                                                                                                                      | A film with no AI video has no story plan, so it had no form                                    |

## The model and the effort (C57)

- `settings.json` gets `models`: for each agent id, `lead` and `critic`, each with `model?` and `effort?`. A model name of one program means nothing to another program, so the choice is kept for each program.
- `TurnOptions` of `@yumekit/brain` gets `choice?: { model?, effort? }`. Claude Code gets `--model` and `--effort`. Codex gets `-c model="..."` and `-c model_reasoning_effort="..."`, also on a resume. Cursor gets `--model`. Cursor has no effort flag, so the adapter passes no effort and Settings offers none.
- The lead and a helper run with the choice of `lead`. The critic runs with the choice of `critic`.
- A refusal of a chosen model or effort reaches the chat in plain words: the program, the refused value, the role in the words of Settings, the words of the program, and what to change. A refusal of the critic also goes to the lead in the failure of the review.
- `GET /api/settings/ai-models` lists each program with its suggested models, its efforts, and the two choices. `PUT /api/settings/ai-models` takes `{ agent, role, model, effort }`. An empty or `null` value removes the choice. An effort that the program does not take gives `effort-not-known` (400).
- Settings shows a model picker and reasoning effort for the selected program. Codex suggestions use its local catalog and supported efforts. A custom model ID and the program default remain available. The two roles are "The AI that makes the film" and "The AI that checks the work", each with a model field and an effort list.
- `session` of `BrainEvent` gets `model?`: the model that the program names in its first event. An answer entry gets `madeWith`: the program, the model, and the effort. The chat shows it under each answer.

## The Codex picture prompt (C58)

- The order around the prompt keeps: make one picture and stop, run no other tool, the shape, a transparent background when the call asks for one, and "The N attached picture(s) are references. Use them as the reference images of the image generation tool." It no longer says "Keep the same character, clothes, colors, and style." The lead writes the look of each character into its prompt (rule 41, `get_shot_brief`).

## The form on the story (C59)

- `story` gets `form?` with the values of the plan: `trailer`, `short`, `explainer`, `music-video`, or `other`. `set_story` takes `form`. A changed form is a changed story, so the yes of the person is asked again.
- `filmFormOf({ story, plan })` of `@yumekit/project` gives the form of the story, else the form of the plan. `set_story_plan` still takes `form`, and an older project loads as before.
- `set_story` notes a story with no form. `set_story_plan` notes a film with no form, asks for it in `set_story`, and notes a plan form that differs from the form of the story. The note of a trailer follows the form of the film.
- `get_work` gives "Form of the film" in the story part. The Story view shows the form at the top of the whole story, and shows the form of the plan only when the project has no story.

## Details of the model of each role

### The flags

1. `claude --help` of Claude Code: `--model <model>` ("Use an alias for the latest model (e.g. 'fable', 'opus', or 'sonnet') or a model's full name") and `--effort <level>` ("low, medium, high, xhigh, max"). Settings suggests these three aliases and offers these five efforts.
2. `codex exec --help` and `codex exec resume --help` of Codex CLI 0.163.0: both take `-c, --config <key=value>` and `-m, --model`. The adapter uses `-c model=` for both forms of the command. The efforts of Codex are those of its refusal text: `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, and `max`. Settings suggests no Codex model, because the models depend on the plan of the account.
3. Read in `cursor-agent --help` of version 2026.11.22-e9042b2: `--model <model>`, and no effort flag. A model with parameters can carry an effort in its name, for example `claude-opus-4-8[context=1m,effort=high,fast=false]`. The person can write such a name in the model field.

### The parts

8. The helper of `ask_helper` uses the choice of the lead, because it does the work of the lead.
9. The chat shows the model that the program names in its first event. Claude Code and Cursor name one. Codex names none in `codex exec --json`, so the chat shows the chosen model, or "its own model".
10. A refusal of the critic adds one notice to the chat for each refused value, also when `review_several` starts many critics.
11. The Settings view shows the choices of the program in use only. A choice of another program stays in `settings.json` and applies when the person picks that program again.

### Other text that yumekit adds to a media prompt

12. The Codex picture tool: "Make exactly one picture with your image generation tool, then stop.", "Run no other tool. Write no file yourself. Then answer with only the full path of the saved picture.", the shape from the size of the call, "Give the picture a transparent background." when the call asks for it, the use of the attached pictures, and "Picture: <prompt>". Each says how to run the tool or use a file. They stay.
13. The Gemini music tool: "Make it N seconds long." for a model that takes the length only in the prompt, and "Instrumental only, no vocals." unless the call sets `instrumental: false`. Each comes from a setting of the call, not from yumekit. They stay.
14. No other server in `tools/` adds words to a prompt. The sample server writes the prompt on its test picture, which is not a prompt.

## Decisions for speed

| Id  | Decision                                                                                                                                                                                             | Why                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| C60 | A project uses `draft` by default. In `critic` mode the workflow requests a critic review of each batch. Both modes consult the stored design check.                                                 | The critic on each result took most of the time. The person asks for a second look instead |
| C61 | A design break limits the shown range in both modes. The person can choose the asset. Input checks, the brief, take decisions, and money limits still apply.                                         | A gate is right only where no person wants the result                                      |
| C62 | A film runs in four batches: all sheets, all start (and end) pictures, all clips, then the music. `check_design` checks a whole batch in one call. `get_work` names the next batch                   | Calls of different shots run at the same time (P1). A batch makes that the normal path     |
| C63 | The clock: a time target of 10 minutes, and the start and end time of each stage. `get_work`, the Story view, and the final answer give it. Nothing stops when the time passes                       | What is measured improves, and the person sees where the time goes                         |
| C64 | Each fault of a clip review has `from_seconds` and `to_seconds`. The longest part with no fault is the clean part, and a short fault at the start or the end makes a cut. The critic names stiffness | The critic refused whole clips for one short fault, and missed a stiff body                |
| C65 | The default of `generatedVideoSeconds` is 60 seconds, not 30. The spending limit of 5 US dollars stays the guard of the money                                                                        | A 30 second film of 3 second clips needs 30 seconds and leaves no room for one new try     |

## Two ways to check the work (C60)

- `project.json` gets `checks`: `draft` or `critic`. With no value, it is `draft`. The edit `setChecks` and the tool `set_checks` change it. The person picks it in the editor Settings, under "This video": "Fast draft" or "Careful".
- `get_work` names the mode and what it means for the next batch.
- In `draft`, no tool waits for the critic. The lead checks the design of each batch with `check_design`.
- The critic tools stay. In `draft`, the lead calls them when the person asks for a second look. Each shot of the Story view has "Ask for a second look". It sends a message to the lead through the chat. While the lead works, the message steers it. The view never calls the critic: every other agent is a tool call of the lead.
- In `critic`, `review_start` and `review_clip` check each batch with `review_several`. They run the design check as in C54. The rest of the verdict is a note.

## One hard gate (C61)

| Refusal                                                                    | Now                                                                                                                                                      |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plan-not-reviewed`, `plan-failed-review`                                  | Removed. `review_plan` is advice. Each fault of a failed check is a note on its shot or cast entry, which `get_work` and `get_shot_brief` give           |
| `calibrate-first`, `lessons-missing`                                       | Removed                                                                                                                                                  |
| `start-from-refused` (shots and sheets), `simplify-first`, `tries-used-up` | Removed. Tries stay recorded and shown                                                                                                                   |
| `start-not-reviewed`, `end-not-reviewed`                                   | Become `design-not-checked`: a clip needs a design check of its start picture and its end picture, by the lead or the critic, or the words of the person |
| `start-failed-review`                                                      | Only a design break blocks (`design-break`). Other faults are notes                                                                                      |
| `clip-not-reviewed`                                                        | Becomes `design-not-checked`: a clip on a timeline needs a design check, or the words of the person                                                      |
| `clip-failed-review`                                                       | Only `clean_until_seconds` limits a placement (`design-break-in-range`, C54). Other faults are notes                                                     |
| `plan-breaks-brief`                                                        | Stays. It applies after any plan check with a broken brief fact                                                                                          |
| `first-frame-only`, `continuity-picture-missing`, `waits-for-shot`         | Stay. They protect the start picture and an explicit `continues_shot`                                                                                    |
| Money limits                                                               | Stay                                                                                                                                                     |

- The [current review decisions](#current-review-decisions) apply to all three ways a clip reaches the timeline.
- A design check is needed only when a person of the shot has a look with facts (C50). A place, a prop, and a person with no look need none.
- `person_chose_this_picture` and `person_chose_this_clip` open the gate. With no design check, the words of the person are stored as a design check `by` `person`.

## Batches (C62)

- A film in `draft` runs in four batches, each in one `generate_assets` call: all sheets, all start (and end) pictures, all clips, then the music.
- `check_design` takes `assets`: up to 12 pictures or clips, each with its shot. One call gives the brief of all of them. One call with `design` stores one check for each. Each answer names its `asset_id`.
- `get_work` names the next batch, what is ready for it, how to make it, and each shot that waits.
- Rule 40 of the AI instructions and step 6 of the server instructions describe the batches in short.

## The clock (C63)

- The clock of a project is `.yumekit/clock.json`: the time target in minutes (10 by default) and the start and end time of each stage. The stages are the story, the plan, the sheets, the start pictures, the clips, the music, the edit, and the render.
- A stage starts at its first tool call of the AI and ends at its last. The harness marks the time before and after each call. A change of the person in the editor does not move the clock.
- `get_work` gives "### The clock": the target, the time from the first call to the last, the time left, and the time of each stage. The final answer of the lead gives the same times (rule 36).
- The Story view shows "Time": the time used of the target, the time left, and the time of each stage. The engine serves it at `GET /api/clock`.
- The clock is information. Nothing stops when the time passes.

## The critic rates a fault by how long it shows (C64)

- Each fault of `give_clip_review` is `fault`, `from_seconds`, and `to_seconds`. The answer has no `keep_from_seconds` and `keep_to_seconds`.
- The harness finds the clean part: the longest part of the clip with no fault. A cut keeps it when it is at least 1.2 seconds (C54) and the action and each end entry happen inside it. A redo whose faults leave such a part is refused: it is a cut.
- The stored review keeps each fault with its seconds, for example "A second hammer appears in her left hand (3s to 4s)".
- The clip list names stiffness as a fault: a body where only one limb moves while the rest stays frozen.

## The default video limit fits a film (C65)

- The default of `generatedVideoSeconds` (`packages/tools/src/configuration.ts`) is 60 seconds. 60 seconds of the current video model cost about 4.20 US dollars, under the spending limit of 5 US dollars.
- Only the person raises a limit. The change applies to a project with no limit of its own. A limit that a person set stays.

## Details of speed

### The parts

1. `checks` is a field of `project.json`, like `videoStyle`. The new edit is `setChecks` and the new tool is `set_checks`. The harness of the engine has 78 tools, and the lead sees 73.
2. The rule of C61 removes more refusals than its table names, because each one waited for the critic or limited the tries: `review-first`, `prompt-not-reviewed`, `sheet-not-reviewed`, `sheet-failed-review`, and `plan-checks-used-up`. The inputs that existed only for them are gone: `simpler_form`, `person_asked_for_another_try`, and `person_asked_for_another_check`.
3. `cast-sheet-missing` stays. It asks for an input of a shot (a sheet picture and facts), not for a check, and the design check needs the turnaround.
4. With no `input.prompt`, a sheet or a shot still sends the next prompt of the plan. A call with its own prompt sends that prompt.
5. `review_plan` stores the faults of every failed check as notes, not only after the second fail. `failedPlanChecks` still counts.
6. `set_timeline` and `put_work` take no words of the person. They honor a choice that `place_video` stored. A clip on a timeline is a video-clip scene whose `assetId` is a clip of a shot. The check counts the frames from the start inside the clip (`sceneStartFrame`) to the end of the placement.
7. A design check of a clip, by the lead or the critic, saves the picture at the end of its clean part as `<clip>-end`, and the check keeps it as `endPictureAssetId`. A critic review saves it for each verdict, because a redo is a note now. A shot with `continues_shot` starts on the newest of these pictures. In `draft`, a shot that continues a shot with no design check to run (no person with a look) starts from its own start picture.
8. The next batch of `get_work`: for each shot, the first missing step in this order: its sheets, a checked clip, the clip of the shot that it continues, a start picture, a check of the start picture, a clip, a check of the clip. The next batch is the earliest step that a shot needs. When every shot has a checked clip, the next batch is the music, then the edit.
9. The Story view shows the first-try measure of C30 only in `critic` mode, because it counts verdicts of the critic.
10. The clock has no setting for its target yet. The file holds the target, so a later setting writes it there.
11. The stage of a call comes from its tool and input: `generate_asset` and `generate_assets` by `sheet_of`, the capability, and `shot_id`; `put_cast_member` with pictures is the sheets, and with none the plan; `check_design` by the kind of its first asset; `review_several` by its first review.
