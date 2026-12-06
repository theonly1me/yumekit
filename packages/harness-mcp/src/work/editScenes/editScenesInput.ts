import { z } from "zod";
import { idInput, jsonObjectInput } from "../../inputs.js";

const codeEdit = z.strictObject({
  scene_id: idInput(
    "The custom scene to change. Give scene_id or shared_name.",
  ).optional(),
  shared_name: idInput(
    "The shared module to change. Give scene_id or shared_name.",
  ).optional(),
  old_text: z
    .string()
    .min(1)
    .describe(
      "The exact text to replace, with its spaces and line breaks. It must occur once in the code, or give replace_all.",
    ),
  new_text: z
    .string()
    .describe("The text to put in its place. An empty text deletes it."),
  replace_all: z
    .boolean()
    .optional()
    .describe("Replace every place of old_text. Default false."),
});

const propChange = z.strictObject({
  scene_id: idInput("The scene whose props change."),
  set: jsonObjectInput
    .optional()
    .describe("Props to add or replace. Other props stay."),
  remove: z
    .array(z.string().min(1))
    .max(50)
    .optional()
    .describe("The names of props to remove."),
});

export const editScenesInput = {
  code_edits: z
    .array(codeEdit)
    .max(100)
    .optional()
    .describe(
      "Text replacements in the code of custom scenes and shared modules, applied in order. Several edits can change one scene, and one call can change many scenes.",
    ),
  prop_changes: z
    .array(propChange)
    .max(100)
    .optional()
    .describe("Changes to the props of kit scenes and custom scenes."),
};

export type EditScenesInput = z.infer<z.ZodObject<typeof editScenesInput>>;
export type CodeEdit = z.infer<typeof codeEdit>;
export type PropChange = z.infer<typeof propChange>;
