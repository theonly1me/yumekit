import type { AnswerStep } from "./chatSchemas.js";

const reading = "Reading the project";
const puttingTogether = "Putting the video together";
const changingPlatforms = "Changing the platforms";
const lookingAtTheVideo = "Looking at the video";

const sentencesByTool: Record<string, string> = {
  generate_assets: "Making media",
  review_several: "Checking the shots",
  review_asset: "Checking an asset",
  get_shot_brief: "Reading the shot brief",
  open_take: "Starting a take",
  ready_take: "Preparing the review",
  command_execution: "Running a command",
  web_search: "Searching the web",
  file_change: "Editing files",
  getMcpToolsToolCall: "Reading the available tools",
  readToolCall: "Reading a file",
  writeToolCall: "Writing a file",
  shellToolCall: "Running a command",
  get_work: "Reading the whole video",
  get_project: reading,
  get_timeline: reading,
  get_scene: reading,
  get_scene_guide: "Reading a guide",
  get_story_guide: "Reading a guide",
  get_asset_words: "Reading the word timings",
  list_assets: reading,
  list_kit_scenes: "Reading the kit scenes",
  list_media_tools: "Checking the media tools",
  set_script: "Writing the script",
  set_bible: "Writing the style notes",
  put_cast_member: "Changing the cast",
  remove_cast_member: "Changing the cast",
  put_scene: "Writing a scene",
  remove_scene: "Removing a scene",
  generate_asset: "Making media",
  import_asset: "Adding a file",
  remove_asset: "Removing a file",
  mark_asset: "Marking a part of a file",
  set_asset_origin: "Recording where a file came from",
  place_narration: "Placing the voice",
  place_video: "Placing a video clip",
  place_sound: "Placing a sound",
  align_words: "Matching the captions to the voice",
  set_captions: "Adding captions",
  set_ducking: "Lowering the music under the voice",
  check_music: "Checking the music",
  replace_music: "Changing the music",
  replace_narration: "Recording the voice again",
  tighten_voice: "Tightening the voice",
  replace_voice_span: "Fixing a line of the voice",
  cut_clip: "Cutting a clip",
  capture_page: "Capturing a web page",
  render_html_still: "Drawing a page as a picture",
  find_public_media: "Searching public pictures",
  import_public_media: "Adding a public picture",
  cut_out_subject: "Cutting out a subject",
  preview_assets: lookingAtTheVideo,
  add_clip: puttingTogether,
  update_clip: puttingTogether,
  remove_clip: puttingTogether,
  set_timeline: puttingTogether,
  copy_timeline: puttingTogether,
  add_output: changingPlatforms,
  remove_output: changingPlatforms,
  add_platform: changingPlatforms,
  remove_platform: changingPlatforms,
  resize_scene_clip: "Changing the length of a scene",
  move_scene_clip: "Moving a scene",
  remove_scene_clip: "Deleting a scene",
  duplicate_scene_clip: "Duplicating a scene",
  set_track_off: "Turning a sound on or off",
  set_video_style: "Changing how the video is made",
  set_look: "Changing the look",
  set_tempo: "Setting the beat",
  put_shared_code: "Writing the parts that scenes share",
  put_work: "Writing the video as one piece",
  edit_scenes: "Changing parts of scenes",
  ask_helper: "A helper made a part of the video",
  ask_person: "Asking you a few questions",
  set_fonts: "Choosing the fonts",
  set_transitions: "Setting how the scenes change",
  preview_frame: lookingAtTheVideo,
  preview_frames: lookingAtTheVideo,
  preview_scenes: lookingAtTheVideo,
  contact_sheet: lookingAtTheVideo,
  render_still: lookingAtTheVideo,
  render_video: "Exporting the video",
  make_sharper_copy: "Making a sharper copy",
  undo: "Undoing a change",
  redo: "Doing a change again",
  delete_everything: "Clearing the project",
  Bash: "Running a command",
  WebFetch: "Opening a web page",
  WebSearch: "Searching the web",
  Read: "Reading a file",
  Grep: "Looking through files",
  Glob: "Looking through files",
  Write: "Writing a file",
  Edit: "Writing a file",
  Agent: "Starting a helper of the AI",
};

export function progressLineOf(
  progress: AnswerStep["progress"],
): string | undefined {
  if (progress?.message === undefined) return undefined;
  const { done, total } = progress;
  if (total === undefined || total <= 0) return progress.message;
  return `${progress.message}: ${String(Math.floor((done / total) * 100))} percent`;
}

const makingSentences: Partial<Record<string, string>> = {
  image: "Generating pictures",
  video: "Generating video",
  "talking-clip": "Generating a speaking shot",
  "sound-effect": "Making sound effects",
  sharper: "Sharpening media",
  speech: "Recording the voice",
  music: "Making the music",
};

export function lineTextOf(step: AnswerStep): string {
  const progressLine =
    step.state === "running" ? progressLineOf(step.progress) : undefined;
  const making =
    (step.tool === "generate_asset" || step.tool === "generate_assets") &&
    step.capability !== undefined
      ? makingSentences[step.capability]
      : undefined;
  return (
    progressLine ??
    making ??
    Object.entries(sentencesByTool).find(([name]) => name === step.tool)?.[1] ??
    step.tool
  );
}
