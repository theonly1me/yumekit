# 22. The Board and the Cut

This document turns the seventh pass of the prototype (`apps/prototype/studio/`) into the editor. The owner tried it and said: "overall looks much better". Where this document and document 21 disagree, this one wins. It replaces the take screens of document 21 (the step rail, the take menu, the take view, and Edit by hand). It keeps the data of document 21: `takes.json`, the notes, the drafts, the approvals, and the money rules.

## What the owner asked for

| The owner's words                                                                                                                          | What it decides                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| "story should have chapters, and chapter should have paragraphs"                                                                           | Each chapter has its own prose                     |
| "what we want is board, and board should have chapters and user needs to go into each chapter, and cut which is a cut from those chapters" | Two places: the Board and the Cut                  |
| "media can be inside the board per chapter"                                                                                                | Each chapter page has a Media tab                  |
| "the user should be able to type and change the story name and chapter names"                                                              | Names and prose change in place                    |
| "keep ux similar to that [takes] even for shots and if a shot has been redone we show all 3 under the shot name"                           | Every version of a shot sits under the shot's name |
| "agent should choose shot names smartly and name them properly"                                                                            | Each shot has a name that the lead writes          |
| "if user doesn't allow making pictures, well there's no story, we can't continue"                                                          | Approve the story starts the pictures              |
| "why are we numbering each shot, what if there are 50 shots"                                                                               | No spend dialog, and no list of shot numbers       |

## Decisions

| Id  | Decision                                                                                                                                                                      | Why                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| B1  | The project screen has two places: the Board and the Cut. "Edit by hand" becomes the Cut. The steps of a chapter move into the chapter head, and the last step is called Film | The owner's words above                                                            |
| B2  | The Board lists the chapters. A chapter page shows its prose, its shots, and its media                                                                                        | A person works one chapter at a time                                               |
| B3  | Each version of a shot sits under the shot's name in three groups: Finals, Draft clips, and Pictures. Each version has the review row of takes (T8)                           | The owner kept the review of takes and asked for it on shots                       |
| B4  | `takes.json` stays the record of the lead's rounds and the person's review. The Board groups the same items and notes by shot                                                 | Each note already names its asset, and each asset names its shot. T9 depends on it |
| B5  | A person can lock a shot. The store refuses each change that the AI makes to a locked shot, with `shot-is-locked`                                                             | An approval must hold. The lead asks before it changes approved work               |
| B6  | Approve the story starts the pictures of every shot, and opens chapter 1. A batch over the money left still stops before the first call (T11)                                 | With no pictures there is no film, so the person has nothing to choose             |
| B7  | The film name, a chapter name, the prose of a chapter, a shot name, and a version name change in place, as text. Each is one edit                                             | The owner asked for a WYSIWYG editor                                               |
| B8  | The Cut is the editor of the film by hand: split, trim, move, delete, and crop for each platform. It can show one chapter                                                     | The owner: the timeline "is not modifiable by user easily"                         |
| B9  | The lead's changes to the cut show as highlights, each with its own undo. History lists earlier versions of the cut, and a restore adds a new version                         | The person sees what changed, and nothing is lost                                  |
| B10 | A draft clip is a cheap clip that the person judges before the lead makes the final. A shot can skip drafts                                                                   | Motion is judged for cents. The final costs the most                               |

## The Board (B1, B2)

- The top bar shows the film name (editable), "Board", "Cut", "Export", and "Settings".
- The Board lists the chapters as cards: the chapter number, its name, a picture of each shot, the count of shots, and the state ("2 shots wait for you", "Making 3 pictures", "Done").
- A click on a card opens the chapter page. The page has "Board", "Previous chapter", and "Next chapter", the chapter name (editable), its prose (editable), the steps of the chapter (Story, Pictures, Clips, and Film), and the menu of earlier takes.
- The foot bar with the next action ("All good. Make the clips") shows only on the Shots tab of a chapter page. The Board overview and the Media tab have nothing to review, so they show no foot bar.
- The take header counts the versions that the lead made in this take apart from those it put in from before: "The lead made 2 new and put 1 from before in this take."
- A film with one chapter opens its chapter page at once.
- After "Approve the story", the screen opens chapter 1 while its pictures are made.

## Shots and their versions (B3, B4)

- Each shot shows its number, its name (editable), its state ("Pick a picture", "Making drafts", "Locked"), the line of the story it shows, and its camera.
- The versions of a shot are in three groups that fold: Finals, Draft clips, and Pictures. A group with a version that waits opens at first. The Board remembers which group the person opened.
- A version is an asset whose `source.input.shot_id` is the shot. A version that replaces another shows "Remade from" its name, and the older one shows "Replaced by".
- The row of a version is the review row of takes (document 21, T8): the picture or the clip at a size to judge, the name (editable), the badges ("In use", "New"), the verdicts "Use this one", "Has mistakes", and "Don't use this one", the tags, the pins with their own words, and one note.
- The review saves as the draft of the take that holds the version (`.yumekit/take-drafts/`), as today. A version that is in no ready take saves its review into the newest take of its chapter.
- Filters above the shots: All, Not reviewed, Has mistakes, In use, and New, each with its count, and "5 of 14 reviewed".
- Buttons on a shot: "More pictures", "More drafts", "Approve and lock", "Unlock", and "Stop" while the lead works on it.
- One footer for the chapter has the next action. The editor picks it in this order: remake the versions with mistakes; make the pictures; make the drafts of the picked pictures; make the finals of the picked drafts; lock the shots; open the chapter in the Cut. The words give the count and the price, for example "All good. Make draft clips for 3 shots, about $0.48". The words never list shot numbers.
- A version that the person did not mark counts as approved, as in T8.

## Names and prose (B7)

- The story plan keeps the prose of each chapter in `chapters[].paragraphs`. The lead writes it in `set_story_plan`. The film name is `project.name`.
- Each shot has `name`: a few words that say what the shot shows, for example "Wren casts off". The lead writes it, and the person can change it.
- A version's name is its asset `label`. The lead names each version from its picture and its camera, for example "Wren at the wheel, handheld".
- The editor shows each of these as plain text that the person edits in place. Enter or a click outside saves. Escape keeps the old text. An empty name keeps the old name.

## The lock (B5)

- `shot.locked` is true for a locked shot. Only the person locks or unlocks a shot.
- While a shot is locked, the store refuses a change by the AI that:
  1. changes the shot in the story plan, or sets `locked`;
  2. adds, changes, or removes an asset whose `shot_id` is the shot;
  3. adds, removes, or changes the content of a clip that shows a version of the shot. Content is the scene, the duration, and the start inside the scene or the asset. A move of the clip in time is not a change.
- The failure has the kind `shot-is-locked`, the shot ids, and the message "The person locked this shot. Ask the person before you change it." No edit of the change applies.
- The person's own changes always apply.

## The Cut (B8)

- The Cut is the editor of the film by hand, with the preview, the transport, and the timeline of document 21 (WP84).
- A chapter bar above the timeline has "Whole film" and one chip for each chapter. A chip zooms the timeline to the time of its chapter.
- The scroll wheel zooms the timeline at the pointer. A sideways scroll moves it.
- "Split" at the playhead cuts the selected clip in two with the edit `splitClip`. The second clip starts at the playhead, and its start inside the scene or the asset moves by the same frames.
- "Crop" sets `crop` on a scene clip of one output: the center as parts of the picture (0 to 1), and the zoom (1 to 4). Each output has its own timeline, so a crop for TikTok does not change YouTube. The renderer and the preview scale and move the layer of the clip.
- The timeline has "Split at the playhead" and "Crop for this shape" (zoom, left to right, top to bottom, and "Show the whole picture") for the picked clip.
- Every place that names a clip the lead made (the scene cards, the timeline lanes, the clip sheets, and the export list) shows the name of its shot. A scene title that the person wrote wins. A clip with no named shot keeps the name of its version.
- A video clip whose picture has another shape than its output, by more than 2 percent, shows a small ⤢ "Reframe" mark until it has a crop or a `focus`. For the picked clip, "Frame for <output>" sets `focus` of its `video-clip` scene with `put_scene`: the point of the picture that stays in view when `cover` cuts it.
- Scene tracks with a `role` show it as their name: "Overlay" or "Captions". An overlay track holds titles, logos, and pictures over the film. `place_narration` puts its captions on a track with `role: "captions"`. Neither role is the scenes row.

## Notes and the lead's changes (B9)

- A note sits on a moment, a range, or a pin on the picture. "Mark a range" in the player takes a start and an end. The draft keeps `endSeconds` next to `seconds`, and the note of a take gets `endSeconds`. The request to the lead says "From 2 seconds to 3.5 seconds".
- Each change entry of the chat gets `at` (its time) and `clipIds`: one key `<output id>/<clip id>` for each clip that it added or changed. The Cut marks only the clips of the output on screen. An older entry with plain clip ids marks that clip in every output.
- The Cut marks the clips of the newest change of the lead that is not undone. One line names the change, with "Undo this change".
- History of the cut lists the changes that touched a clip, newest first, with the time, who made it, and its summary. "Show every change of the project" lists the rest too. A change by the person names what changed ("You renamed a shot."), and a change of the lead outside a request does too ("The lead split a clip."). "Go back to before this change" undoes it and each later change. The later changes stay in the list as undone.
- "Watch the cut before" moves the playhead to the first changed clip and shows the project as it was before the change in the preview, with "Back to the cut" and "Restore this version". The engine reads the undo step of the store (`readEarlier`), and the preview page takes `stepsBack`. Restore applies that state as a new change (`restoreEarlier`), so one undo brings back the newer cut. The watch ends when the project changes.
- A picker above History shows the lead's newest change as Highlights, Compare, or Suggestions. Compare moves the playhead to the first changed clip of this output and shows a "Before" frame and an "After" frame at that frame. Suggestions gives each changed clip "Keep" and "Reject". Reject puts that clip back as it was before the change, as a new change by the person (route `POST /api/chat/changes/<id>/clips/<clipId>/reject`). If the clip cannot go back, for example because another clip took its place, nothing changes and the editor says why.
- In the Film view, "Note on the clip" marks the whole clip under the playhead. The note keeps its range and gets `clipId`. The request to the lead says 'On the clip "<clip id>", from 2 seconds to 3.5 seconds'.

## Light and color of a shot

- A shot camera has an optional `light` (dawn, day, golden hour, blue hour, night, overcast, lamp light) and `color` (natural, warm film, cold steel, faded print, black and white).
- The shot head on the Board shows "Light" and "Color" chips. A click moves to the next choice, and after the last choice the chip is "not set".
- The lead sets them with `set_shot_look` or with `camera_light` and `camera_color` of `set_story_plan`, and puts them in the prompts of the shot. A locked shot keeps them, because the lock covers the whole shot.

## The Board on a phone

- The Cut bar has "Zoom out" and "Zoom in" buttons next to the wheel zoom, so a touch screen and the keyboard can zoom the timeline.
- Below 640 pixels, the chapter cards stand in two columns, and below 380 pixels in one. A shot head puts its lock button under the name. A media row puts its button under the name.

## The media of a chapter

- The Media tab lists every asset of the chapter, grouped by shot, with the newest first. Each row names its kind (Picture, Clip, Sound) and shows a picture: a clip shows its start picture. The first chapter also lists the assets with no shot, under "For the whole film".
- "Discard" sets `discarded` on the asset with the tool `discard_asset`. A discarded asset leaves the Board and stays in Media with "Restore". "Empty discarded" removes the discarded assets of the chapter with `remove_asset`.
- The editor builds the list from the project snapshot, so it needs no route of its own.

## Draft clips (B10)

- A request for a clip can set `draft: true`. The lead uses the cheapest video model of the catalog at its lowest size. The asset gets `draft: true`, and the Board shows it under "Draft clips". A clip with no `draft` is a final and shows under "Finals".
- The final of a shot is made from the picked draft: the same start picture, prompt, and camera, at the size of the output. Its take item `replaces` the draft.
- When the catalog has no cheaper model than the final, the lead makes the final at once and says so.

## Format changes

| Where                  | Change                                                                     | Edit                                 | Tool                                 |
| ---------------------- | -------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------ |
| `storyPlan.chapters[]` | `paragraphs`: 1 to 40 strings, each 1 to 2000 characters, optional         | `setChapterText`                     | `set_story_plan`, `set_chapter_text` |
| `storyPlan.shots[]`    | `name`: 1 to 60 characters, optional                                       | `renameShot`                         | `set_story_plan`, `set_shot_name`    |
| `storyPlan.shots[]`    | `locked`: `true`, optional                                                 | `setShotLock`                        | `set_shot_lock` (the person only)    |
| `assets[]`             | `draft`: `true`, optional. `discarded`: `true`, optional                   | `setAssetLabel`, `setAssetDiscarded` | `generate_assets` (`draft`), routes  |
| `timelines[].tracks[]` | Scene clip `crop`: `centerX` and `centerY` 0 to 1, `zoom` 1 to 4, optional | `updateClip` (`crop`), `splitClip`   | `update_clip`, `split_clip`          |
| `takes[].notes[]`      | `endSeconds`, optional, after `seconds`                                    | `sendTake`                           | the send route                       |
| `takes[].notes[]`      | `clipId`, optional, with `seconds` and `endSeconds`                        | `sendTake`                           | the send route (`clip_id`)           |
| `storyPlan.shots[]`    | `camera.light` and `camera.color`, optional, from fixed lists              | `setShotLook`                        | `set_story_plan`, `set_shot_look`    |
| `timelines[].tracks[]` | Scene track `role`: `overlay` or `captions`, optional                      | `setTimeline`                        | `set_timeline`, `place_narration`    |

Each new field is optional, so a project from an earlier version opens with no change.

## Work packages

| Id    | Scope                                                                                                                                                | Needs        |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| WP94  | This document, and the links from documents 03 and 21 and the index                                                                                  |              |
| WP95  | The format changes for names, prose, and the lock. `setChapterText`, `renameShot`, `setShotLock`, `setAssetLabel`, the tools, and `shot-is-locked`   | WP94         |
| WP96  | The Board: the chapter cards, the chapter page, the shots and their versions with the review row, the filters, the next action, and names in place   | WP95         |
| WP97  | The Cut: Edit by hand becomes the Cut, with the chapter bar, wheel zoom, `splitClip`, and `crop` in the format, the renderer, and the preview        | WP95         |
| WP98  | Notes on a range or a clip, the highlights of the lead's changes with an undo for each, and History with Look and Restore                            | WP96, WP97   |
| WP99  | The Media tab with Discard and Restore, and draft clips                                                                                              | WP96         |
| WP100 | The lead guidance for names, prose, the lock, and drafts, and a full film run on the sample media server                                             | WP95 to WP99 |
| WP102 | The fixes from the dogfood of 0.4.1, and the prototype brought in line with the product                                                              | WP101        |
| WP101 | Clip names by shot, the Reframe mark, Watch and Restore, Compare and Suggestions, notes on a clip, track roles, light and color, and the phone Board | WP100        |

### Checks of the work packages

1. WP95, through the store: each new edit applies and undoes; a project from 0.3.0 opens; an AI change to a locked shot fails with `shot-is-locked` for the plan, an asset, and a clip; a move of a locked clip in time passes; the person's change passes.
2. WP96: browser tests of the chapter cards, a chapter page, a pin and a verdict on a version, a filter, approve and lock, and a rename in place. Screenshots next to the prototype, dark and light, wide and phone.
3. WP97: store tests of `splitClip` and `crop`; a render test where a crop for one output moves the picture and the other output is unchanged; browser tests of split, the chapter bar, and wheel zoom.
4. WP98: a send with a range note gives a request with the range; a highlight shows after a lead change and its undo removes only that change; a restore adds a version and keeps the later ones.
5. WP99: the route lists the assets of a chapter; discard and restore; a draft clip from the sample media server has `draft: true`, and its final replaces it.
6. WP100: a film from an idea to the export on the sample media server, with the lead's names, prose, drafts, and a locked shot that the lead leaves alone.

## Not in this version

- A preview of one version of a shot inside Compare.
- Light and color as defaults of the project that each shot can change.
