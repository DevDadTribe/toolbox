# Asset prep and coverage

The method is three steps: build every asset first, write a shot list, then generate shots like
film coverage. If one step is missing, the ad looks plastic.

## 1. Build the assets before any video

- **Character sheet per person.** Fill a sheet: name, look (age band in words, build, hair, face
  hair, outfit), voice (tone, pace, feeling, accent), personality (traits, humour, how they feel
  about the product), one sample line, camera (straight-on, medium close-up). Generate 4
  versions, pick one. In the video prompt say "an adult", never an age number.
- **One outfit per scene, made now.** A person who changes clothes gets a sheet per outfit, made
  in this step, from the first sheet.
- **Each image edit loses detail.** Skin and face soften on every edit, and a soft start frame
  gives a plastic video. Count edits. After the last edit, paste the face from the FIRST
  (sharpest) image back over the face in the final sheet, in any photo editor.
- **One face per sheet.** A sheet with a face in the full-body picture and a close-up face gives
  the video model two faces to copy, and it may copy the worse one. Erase the head in the
  full-body picture so the close-up is the only face.
- **Places at a three-quarter angle.** A place still seen from three-quarters gives the video
  model depth and sides. A flat straight-on still gives it less to work with.
- **Prop sheet for anything the cast touches.** The product, a drink, a car, an animal: one clean
  sheet each, three-quarter view, so it looks the same in every shot. Build a hero prop as a real
  3D object (the `blender` skill) and use that render as the reference; never paste a flat logo
  onto a frame to stand in for an object.
- **Your hero's props never look like a competitor's mark.** Check every prop and colour block
  against the rivals' logos.
- **Name every file simply** and use the same name everywhere: `jack`, `jack_beach`,
  `sunglasses`. The shot list writes `@jack_beach`, and the generator's reference picker uses the
  same name. One name, three places: file, shot list, generator.

## 2. The shot list is the director

Give the director (this skill) the full script with clothes, places, actions and feelings, plus
every asset with its `@name` and a few words on what it is. Thin input gives thin shots. Each
shot's prompt names assets by `@name`, never by a look description that could fight the picture.
Where a person has a picture, describe the action, not a new look.

The fine detail still has to be locked in words: the lines between the eyebrows when they are
there, each freckle in its place, photographic hair. "The same face" is not that lock. Before a
second clip of that person, save the identity record (`performance-direction.md` section 7).

Every prompt still stands alone: restate the place and the person's state in full, even in part
b of the same scene. "Same room as before" means nothing to the model.

Before any build, show a storyboard strip that marks each shot FILMED, STILL or CARD and names
who is on screen. Say plainly "N of M shots are real video". A "cinematic" ask means people
acting in real places in most shots, with cards only as a light overlay.

## 3. Generate like a film crew shooting coverage

- **Multi-cut prompts.** One generation can hold 2 to 3 cuts (CUT 1, CUT 2, CUT 3), each with a
  shot size, lens and move. One paid clip can give 3 usable shots.
- **Keep the good cuts, redo only the bad ones.** A clip with cuts 1 to 3 good and 4 to 6 bad:
  copy the prompt, delete cuts 1 to 3, renumber 4 to 6 as 1 to 3, and generate only that length.
  Stitch in the edit. Never pay again for a shot that already works, and never chase one perfect
  generation.
- **Fix by one sentence, not a rewrite.** Name the change ("scene 1: no punch-in, keep one
  continuous 35 mm shot"; "cut 1: car-mounted, facing the front of the subject"; "sunglasses stay
  on the whole sequence"), get the updated prompt, regenerate.
- **A rerun of the same prompt is a fair try** when the prompt is right and one action is off.
- **Test two edits of the payoff** (start close then go wide, or start wide then go close) when
  you cannot tell which tells the story. Pick by watching.
- **Movement to music:** give the generator the track as a reference and ask for the move on the
  beat.
- **Match cuts are planned in the list:** end scene A on a face, start scene B on the same
  expression from another person.
- **A walk-and-talk is one route.** Each shot starts where the last one ended. Shot separately
  from the same reference picture, every shot restarts near the same spot and the background
  jumps. Chain shots by start frame (the next shot starts on the last frame of the one before)
  where the tool allows it.
- **The logo goes on last**, in the edit or as one final pass, placed where it does not cover the
  product.

Check prices and limits at the vendor before any quote. A course or a blog post is not a price
sheet.
