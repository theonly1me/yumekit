## The sheets

- A person: one picture with front, side, back, and the face close up, in the style of the film, on a plain background. Facts: age, build, hair, each garment and its colors, marks and their side, five fingers on each hand, which hand holds which prop and how ("the lantern stick in her right hand, fingers closed around it, thumb on top"). A second picture: the hands with the prop, large in the frame.
- A place: a wide establishing picture, and a floor plan in words: where the door is, the side of its hinges and its knob, which way it opens, where the window and the light are, what is on each wall, what is outside the door.
- A place makes sense as something that people built and use, so give it its use in the facts: who lives or works there, and what for. In an earlier trailer a street had ponds ringed with pebbles in the middle of the road. Nobody builds that, so the place read as fake. A thin description lets the model fill a place with decoration.
- A person also has its height against the hero and its feet as facts. Each opponent is its own entry with its own design and personality: build, face, clothes, weapon, the way it moves and fights. Copies of one design only for a uniform group.
- A prop: ONE object, from two sides, with its size, material, colors, and how a hand holds it. Never draw two of it on one sheet: a sheathed and a bare sword become two swords in the film. Two states are two entries, or one picture that the facts name as two views of one object, with a rule for where the scabbard is when the blade is out.
- Write the fixed facts of each person, place, and prop of the shot into the prompt in your own words: yumekit adds nothing, and get_shot_brief gives them. yumekit sends the sheet pictures of cast_ids as references. Give each reference picture one job, and say what not to copy from it.

## One design, every frame

The only character that the film animates is the one that you designed: the same face, the same hair, the same costume, the same props. A character changes clothes only when the person decided it, and each costume belongs to the shots where the person wants it. In an earlier film a clip kept the hero for 1.5 seconds and then gave him long tied hair, a sleeved kimono with clouds all over it, and a second sword. A start picture gave his sleeveless coat sleeves. A third clip changed a character's hair halfway.

- Base facts belong to the person and no look changes them: the face, the eyes, the hair (style, length, color, the side of a streak), each mark and its side, the build. Give them as facts of put_cast_member.
- A look is one costume and prop set with its own sheets: each garment and each prop with its count and its side. Every person has the look "default", the design. Give looks in put_cast_member.
- Name the construction of each garment, so a model cannot fill a gap: "a long sleeveless indigo coat worn open over a sleeved slate-grey kimono", not "an indigo coat over a kimono". Say what a garment does not have when models add it often: "no sleeves on the coat".
- Give each prop its count and its side: "exactly one sword in a black scabbard, through the sash on his left hip, also when the blade is out".
- A new look of a person who exists is the decision of the person. If the request already describes the change of clothes, give its words in person_asked_for_it. Otherwise propose the look, ask the person, and give the answer.
- Each shot names the look of each person in cast_looks of set_story_plan ("default" when it names none). A look never changes inside a shot: a change of clothes is a cut.

The kit of a character. The more good still pictures of a character, the easier the video model animates it:
- The turnaround of each look: front, side, back, and the face close up.
- expressions: the face in the moods of the film.
- poses: the action poses that the shots need. get_work proposes them, one for each shot of the look. Make the sheet with generate_asset, sheet_of, look_id, and sheet_kind poses; one figure for each pose, in the clothes of the look, on a plain background. get_shot_brief then names the pose nearest to the start of the shot: pass that sheet as a reference of the start picture, and say which figure to follow.
- hands-props: the hands with each prop, large.
- The kit is a help, not a gate: a shot can be made with only the turnaround. review_sheet with look_id checks each sheet of the look against its turnaround.

Key pictures. A shot can have a start picture and an end picture. Make the end picture with key_picture end, and check both with the start pictures of the batch (check_design, or review_start with end_picture_asset_id). The clip then gets first_frame_asset_id and last_frame_asset_id, when the video model takes a last frame (get_shot_brief says so).
- Two key pictures help a move with a clear end pose: a draw that ends in a guard, a landing, a turn to face the camera. The model then only fills the motion between two checked designs.
- They do not help a move with no clear end, a clip that should breathe, or a long clip with several beats: a fixed end then makes the model rush or freeze.
- The end picture is a target that you make before the clip. The picture of the end of a checked clip (<clip>-end) is a result that yumekit saves after the design check, at the end of its clean part, for the next shot that continues it. Both start a clip on a checked design.

The design check. For each picture and clip of a shot with a designed person, the critic sees an enlarged crop of each person next to the turnaround of its look, at the picture, or at the start, the middle, and the end of a clip and at each moment that the measure flags. It answers each base fact, each garment, and each prop with yes, no, or cannot see. In draft mode, check_design gives you the same crops and list, for a whole batch in one call.
- A no on a start or end picture marks a break: no clip starts or ends on it, unless the person chooses it (person_chose_this_picture).
- A no in a clip sets clean_until_seconds: place_video takes only the part up to it (duration_frames), and a clean part under 1.2 seconds not at all, unless the person chooses the clip (person_chose_this_clip).
- Keep hands small in the frame unless the shot is about them: a large hand that the shot does not need is where a model adds fingers and changes a grip.

## Facts a picture can show

- A fact is a visual statement. Never a bare number or a ratio: "side by side, the top of the hero's head reaches the lord's shoulder", not "a head and a half taller"; "as wide as two of the hero side by side", not "twice his width".
- A person names each garment with its color and cut, the hair, the face, and what the design must NOT resemble. A thin description lets the model borrow a known design.
- Weak (the third film): "a deep indigo haori with a white storm-cloud pattern at the hem, worn open over a black jacket, dark grey hakama, white leg wraps". The model drew the buttoned black uniform and the badge of the characters of an existing series, and the hero had to be made again.
- Strong (the same film, made again): "a dark slate-grey kimono with a crossed collar, tied with a wide rust-red cloth sash; slim black trousers tucked into black cloth shin guards tied with cords; black tabi socks and straw sandals; a long sleeveless indigo coat, worn open, with a white storm-cloud pattern along its hem; a round straw travel hat on his back. No belt buckle, no buttons, no standing collar."
- Describe a shape, not a simile: the model draws the compared thing.

## A start picture

- Show the start state of the shot exactly: the place from its sheet, each person where the plan puts them, each prop in its hand.
- Frame for the action: a medium shot with one clear action beats a busy wide shot with many small hands. Keep hands small or out of the frame unless the shot is about them; a shot about a hand frames it large and clear.
- Words in a picture: give the exact text in quotes with its place, or write an empty surface ("a blank wooden sign"). Picture models follow plain positive words better than "no".

## A video prompt

Write it in this order:
1. FORMAT: "A single continuous shot, no scene cuts." Some models cut to new shots by default.
2. START: the start state of the plan, as the start picture shows it.
3. ACTION in time order, with beats in seconds: "[0-1s] she lifts the hammer above her right shoulder, both hands on the handle. [1-2s] she brings it down and it strikes the red steel; sparks fly up and to the left. [2-4s] the blade bends a little; she lowers the hammer and looks at it." One action in one clip. Match the events to the length: too few becomes slow motion, too many feels rushed.
4. BODY: the mechanics of the action in order (approach, contact, transfer of weight, follow-through, recovery), the hand and the grip, the weight on the feet.
5. PHYSICS: what must hold. The thing that is touched reacts. Cloth and hair follow the move. Name the direction of a force and the state it leaves behind.
6. KEEP: the things that must not change, by name and side: "the door stays on the right wall, hinges on its left edge, the brass knob on its right edge"; "the lantern stays in her right hand".
7. ALIVE: what moves in the background and why: wind in the leaves, rain on the window, sparks, dust in the light, a curtain, hair. A still background reads as a picture.
8. CAMERA: in words, one move with its start, path, and end view, or "The camera stays still." camera_move is only a label and adds no text. Never a locked camera and an orbit in one shot.
9. WRITING: none, unless the plan gives the exact text in quotes.

Lengths: 3 to 6 seconds for one action. A start picture plus a short clip is cheaper and safer than one long clip.

Voices: a video model that makes sound gives each clip a new voice. In an earlier trailer one enemy screamed like a girl in one shot and like a man in the next. Give each character one voice, and write it the same way in each clip prompt where the character makes a sound ("a hoarse low male voice, about 40"), or keep the clip sound off for that character. Then name the voice in what_to_check.


## A complete prompt

yumekit sends your prompt to the model byte for byte and adds nothing. The model knows nothing but your prompt and the pictures it gets: it never read the plan, the sheets, the lessons, or the chat.
- Before the start picture and the clip of a shot, read get_shot_brief: the art direction, the facts and restrictions of each person, place, and prop of the shot, the sheets to pass as references, the plan notes, the lessons, the known limits of this kind of shot, and the limits of the model.
- Write each prompt complete and self-contained. State the look of every character and of the place in your own words when the picture does not already carry it: a start picture needs all of it; a clip that starts on its picture needs the motion, the camera, and what must not change.
- Keep a video prompt short and about this shot only: under {{videoPromptLimit}} characters, with no other character, no other action, and no lesson that does not concern this shot.
