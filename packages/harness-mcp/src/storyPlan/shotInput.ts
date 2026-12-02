import {
  cameraMoveIds,
  facings,
  hands,
  musicIntensityRange,
  screenSides,
  shotAngles,
  shotColors,
  shotLenses,
  shotLights,
  shotSecondsRange,
  shotSizes,
} from "@yumekit/project";
import { z } from "zod";
import { castLooksInput } from "./shotLooks.js";
import { videoPromptLimit } from "./firstFrameRule.js";
import { idInput } from "../inputs.js";

const words = z.string().trim().min(1);

const stateEntryInput = z.strictObject({
  cast_id: idInput("A person or a prop of the shot."),
  count: z
    .int()
    .min(1)
    .max(99)
    .optional()
    .describe(
      "More than 1 only for a uniform group of copies of one design. Each opponent of a fight is better its own cast entry.",
    ),
  where: words.describe(
    "Where it is in the place, for example 'on the path, two steps in front of the giant tree' or 'high on the left branch'.",
  ),
  screen: z
    .enum(screenSides)
    .describe("Its side of the picture, or off when it is out of the shot."),
  facing: z.enum(facings).describe("Which way it faces in the picture."),
  held_by: z
    .strictObject({
      cast_id: idInput("The person who holds it."),
      hand: z.enum(hands),
    })
    .optional()
    .describe("For a prop in a hand: who holds it, and in which hand."),
  state: words.describe(
    "Its state, for example 'sheathed at his left hip', 'bare, raised high', 'crouched, claws spread'.",
  ),
  enters_from: words
    .optional()
    .describe(
      "Where it waited or how it enters, when it was not in the shot before.",
    ),
});

const strikeInput = z.strictObject({
  by: idInput("Who strikes."),
  target: idInput("The ONE target of the strike."),
  contact: words.describe("Where the blow lands, for example 'the left arm'."),
  reaction: words.describe(
    "What that target does, for example 'is thrown back and bursts into ink smoke'.",
  ),
  effect: z
    .strictObject({
      kind: words.describe("For example 'a wave of water'."),
      source: words.describe("Where it starts, for example 'the blade edge'."),
      path: words.describe("Where it travels, for example 'along the cut'."),
    })
    .optional()
    .describe("A drawn effect: it starts at its source and travels its path."),
});

export const shotInput = z.strictObject({
  shot_id: idInput("The id of the shot, for example 'strike'."),
  name: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .optional()
    .describe(
      "A few plain words that say what the shot shows, for the person, for example 'Wren casts off'. Each shot gets its own name. Leave it out to keep the earlier name.",
    ),
  purpose: words.describe("Why the film needs this shot."),
  action: words.describe(
    "ONE action as a verb with its object, and what is different after it, for example 'she strikes the red steel and the blade bends'. Start inside the action.",
  ),
  place_id: idInput("The cast entry of kind place where the shot happens."),
  cast_ids: z
    .array(idInput("A person or a prop of the cast."))
    .describe("Each person and each prop that shows in the shot."),
  camera_size: z.enum(shotSizes).describe("How much the camera shows."),
  camera_angle: z.enum(shotAngles).describe("Where the camera looks from."),
  camera_lens: z
    .enum(shotLenses)
    .describe(
      "The lens feel: wide (deep space, speed), normal, or long (flat, soft background, a face).",
    ),
  camera_move: z
    .enum(cameraMoveIds)
    .optional()
    .describe("The camera move of the clip."),
  camera_light: z
    .enum(shotLights)
    .optional()
    .describe(
      "The time of day or the light source. Left out, the shot keeps its light.",
    ),
  camera_color: z
    .enum(shotColors)
    .optional()
    .describe("The film look. Left out, the shot keeps its color."),
  seconds: z
    .number()
    .min(shotSecondsRange.minimum)
    .max(shotSecondsRange.maximum)
    .describe("The length in seconds. One action fits 2 to 5 seconds."),
  start_state: z
    .array(stateEntryInput)
    .describe("One entry for each person and prop of the shot at the start."),
  end_state: z
    .array(stateEntryInput)
    .describe("One entry for each person and prop of the shot at the end."),
  inherits: z
    .string()
    .trim()
    .describe("What the next shot takes from this one. Empty only last."),
  continues_shot: idInput(
    "Only when this shot continues the last frame of an earlier shot with the same camera, as one unbroken action: the id of that shot. This shot then starts on the end picture of its kept clip, and waits for it. Leave it out for a cut to a new camera position: the shot then starts on its own start picture and waits for nothing.",
  ).optional(),
  strikes: z
    .array(strikeInput)
    .optional()
    .describe("Each strike of the shot, with its one target."),
  start_picture_prompt: words.describe(
    "The prompt of the start picture that you will send. yumekit adds nothing, so write it complete: the art direction, and the look of each person, place, and prop of the shot. Describe every visible part: each garment, each hand, the ground, the light. review_plan checks it, and the first try sends it.",
  ),
  video_prompt: words.describe(
    `The prompt of the clip that you will send: the format, the start, the action in beats with seconds, the body, the physics, what must not change, what moves in the background, the camera in words, and no writing. yumekit adds nothing, so keep it under ${String(videoPromptLimit)} characters and about this shot only. review_plan checks it, and the first try sends it.`,
  ),
  cast_looks: castLooksInput,
  music_intensity: z
    .int()
    .min(musicIntensityRange.minimum)
    .max(musicIntensityRange.maximum)
    .describe("How strong the music is in this shot: 1 quiet to 5 the peak."),
  music_hits: z
    .array(z.number().min(0))
    .optional()
    .describe("Seconds inside the shot that the music marks: a strike, a cut."),
  story_fact: idInput(
    "The id of the part of the story (set_story) that this shot shows: a character, a step of the arc, the world, or the premise. A spoken line or a text in the shot comes from this part.",
  ).optional(),
});

export type ShotInput = z.infer<typeof shotInput>;

export type StateEntryInput = z.infer<typeof stateEntryInput>;

export type StrikeInput = z.infer<typeof strikeInput>;
