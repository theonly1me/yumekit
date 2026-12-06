const personSentencesByToolName: Record<string, string> = {
  set_script: "You changed the script.",
  set_bible: "You changed the style notes.",
  put_cast_member: "You changed the cast.",
  remove_cast_member: "You removed an entry from the cast.",
  put_scene: "You changed the text of a scene.",
  remove_scene: "You removed a scene.",
  add_clip: "You added a part to the video.",
  update_clip: "You changed a part of the video.",
  remove_clip: "You removed a part of the video.",
  set_timeline: "You changed the order of the video.",
  copy_timeline: "You copied the video to another shape.",
  add_output: "You added a video size.",
  remove_output: "You removed a video size.",
  add_platform: "You added a platform.",
  remove_platform: "You removed a platform.",
  place_narration: "You added the voice.",
  place_video: "You added a video clip to a scene.",
  place_picture: "You put a picture in a scene.",
  set_chapters: "You changed the chapters.",
  set_chapter_text: "You changed the story of a chapter.",
  set_shot_name: "You renamed a shot.",
  set_shot_look: "You changed the light or the color of a shot.",
  set_shot_lock: "You locked or unlocked a shot.",
  set_asset_label: "You renamed a version.",
  discard_asset: "You discarded or restored a version.",
  split_clip: "You split a clip.",
  generate_asset: "You made a new picture or sound.",
  import_asset: "You added a file to the project.",
  remove_asset: "You removed a file from the project.",
  mark_asset: "You marked a part of a file.",
  align_words: "You matched the captions to the voice.",
  resize_scene_clip: "You changed the length of a scene.",
  move_scene_clip: "You moved a scene.",
  remove_scene_clip: "You deleted a scene.",
  duplicate_scene_clip: "You duplicated a scene.",
  set_track_off: "You turned a sound or the captions on or off.",
  set_video_style: "You changed how the video is made.",
  set_look: "You changed the look of the video.",
  set_transitions: "You changed how the scenes change from one to the next.",
  delete_everything: "You cleared the project.",
  set_project_name: "You renamed the project.",
  set_story: "You changed the story.",
  set_story_plan: "You changed the plan of the shots.",
  record_lesson: "You added a lesson for the AI.",
  open_take: "You started a take.",
  ready_take: "You marked a take as ready to check.",
  set_tempo: "You changed the beat of the video.",
  put_shared_code: "You changed the parts that scenes share.",
  put_work: "You changed the video as one piece.",
  edit_scenes: "You changed part of the scenes.",
  set_fonts: "You changed the fonts of the video.",
  place_sound: "You added a sound to the video.",
  replace_narration: "You changed the voice.",
  replace_music: "You changed the music.",
  set_checks: "You changed how the AI checks the film.",
  set_approve_pictures_first: "You changed when the lead may make clips.",
  generate_assets: "You made new pictures or sounds.",
  review_clip: "You asked for a review of a clip.",
  review_sheet: "You asked for a review of a sheet of the cast.",
  review_plan: "You asked for a review of the plan of the shots.",
  review_start: "You asked for a review of a start picture.",
  review_several: "You asked for a review of several pictures and clips.",
  check_design: "You checked that the cast keeps its design.",
  check_music: "You checked the music.",
  set_asset_origin: "You recorded where a file came from.",
  render_video: "You made the cut of a chapter.",
  make_sharper_copy: "You made a sharper copy of the video.",
};

export const defaultPersonSentence = "You changed the project.";

export function leadSentenceOf(toolName: string): string | undefined {
  const sentence = personSentenceOf(toolName);
  return sentence === defaultPersonSentence
    ? undefined
    : sentence.replace(/^You /, "The lead ");
}

export function personSentenceOf(toolName: string): string {
  return (
    Object.entries(personSentencesByToolName).find(
      ([name]) => name === toolName,
    )?.[1] ?? defaultPersonSentence
  );
}
