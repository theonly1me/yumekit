import type { ScriptedCall } from "./everyToolCall.js";

export const soundEffectCalls: ScriptedCall[] = [
  {
    name: "generate_asset",
    input: {
      asset_id: "splash",
      capability: "sound-effect",
      input: { prompt: "a small splash", duration_seconds: 1 },
    },
  },
  {
    name: "place_sound",
    input: { output_id: "wide", asset_id: "splash", start_frame: 5 },
  },
  { name: "replace_music", input: { prompt: "a calm pad" } },
  { name: "replace_narration", input: {} },
  {
    name: "generate_asset",
    input: {
      asset_id: "still-sharper",
      capability: "sharper",
      input: { scale: 2 },
      media_asset_id: "still",
    },
  },
];

export const sharperCopyCalls: ScriptedCall[] = [
  { name: "make_sharper_copy", input: { output_id: "wide" } },
  {
    name: "generate_asset",
    input: {
      asset_id: "still-talking",
      capability: "talking-clip",
      input: {},
      media_asset_id: "still",
      voice_asset_id: "line-one",
      voice_part: { start_seconds: 0, duration_seconds: 1 },
    },
  },
  {
    name: "place_video",
    input: {
      output_id: "wide",
      asset_id: "still-talking",
      start_frame: 300,
      sound_gain_decibels: 0,
      quiet_voice: true,
    },
  },
];

export const askPersonCalls: ScriptedCall[] = [
  {
    name: "ask_person",
    input: {
      questions: [{ id: "q1", text: "How long?", options: ["1 min", "3 min"] }],
    },
  },
  { name: "tell_person", input: { text: "I am adding the lake." } },
];

export const chapterCalls: ScriptedCall[] = [
  {
    name: "add_clip",
    input: {
      output_id: "wide",
      track_id: "main",
      clip_id: "split-me",
      scene_id: "intro",
      start_frame: 3000,
      duration_frames: 20,
    },
  },
  {
    name: "split_clip",
    input: {
      output_id: "wide",
      clip_id: "split-me",
      at_frame: 3010,
      new_clip_id: "split-end",
    },
  },
  {
    name: "set_chapters",
    input: {
      chapters: [{ chapter_id: "lake", title: "The lake", shot_ids: ["dawn"] }],
    },
  },
  {
    name: "set_chapter_text",
    input: { chapter_id: "lake", paragraphs: ["The fox finds the lake."] },
  },
  { name: "set_shot_name", input: { shot_id: "dawn", name: "Fox at dawn" } },
  {
    name: "set_asset_label",
    input: { asset_id: "still", label: "The lake at dawn" },
  },
  {
    name: "set_shot_look",
    input: { shot_id: "dawn", light: "dawn", color: "warm-film" },
  },
  { name: "set_shot_lock", input: { shot_id: "dawn", locked: true } },
  { name: "discard_asset", input: { asset_id: "still", discarded: false } },
  {
    name: "place_picture",
    input: {
      output_id: "wide",
      asset_id: "still",
      replace_clip_id: "video-clip",
    },
  },
];

export const gatewayCall = {
  name: "request_gateway",
  input: {
    provider: "anthropic",
    path: "v1/messages",
    body: { model: "test" },
  },
};

export const realMaterialCalls: ScriptedCall[] = [
  {
    name: "capture_page",
    input: { url: "http://127.0.0.1:9/", asset_id: "still" },
  },
  { name: "find_public_media", input: { query: "kitebird" } },
  {
    name: "import_public_media",
    input: { file_title: "File:Kitebird.jpg", asset_id: "still" },
  },
  {
    name: "cut_out_subject",
    input: { asset_id: "no-such-asset", new_asset_id: "cut" },
  },
  {
    name: "set_ducking",
    input: { track_id: "music", under_track_id: "narration" },
  },
  { name: "tighten_voice", input: { asset_id: "no-such-asset" } },
  {
    name: "replace_voice_span",
    input: { asset_id: "no-such-asset", start_seconds: 0, end_seconds: 1 },
  },
  {
    name: "cut_clip",
    input: { asset_id: "no-such-asset", start_seconds: 0, end_seconds: 1 },
  },
  {
    name: "render_html_still",
    input: { html_path: "../outside.html", asset_id: "cover" },
  },
  {
    name: "fit_clip_to_voice",
    input: { clip_asset_id: "no-such-clip", voice_asset_id: "no-such-voice" },
  },
  {
    name: "set_captions",
    input: { output_id: "wide", style: { key_words: ["lake"] } },
  },
];

export const closingCalls: ScriptedCall[] = [
  ...askPersonCalls,
  ...realMaterialCalls,
];

export const sceneEditCalls: ScriptedCall[] = [
  { name: "get_scene", input: { scene_id: "intro" } },
  {
    name: "edit_scenes",
    input: {
      prop_changes: [{ scene_id: "intro", set: { heading: "The cold lake" } }],
    },
  },
];

export const importedLogoCalls: ScriptedCall[] = [
  { name: "mark_asset", input: { asset_id: "logo", name: "a", seconds: 0 } },
  {
    name: "set_asset_origin",
    input: { asset_id: "logo", origin: { service: "a photo site" } },
  },
];
