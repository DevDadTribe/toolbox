# Performance direction: what the face and body do

A prompt that gives the model words but no performance gets a flat face. These rules fix that.

## 1. Open at the peak, never at the setup

Each clip starts on its strongest picture. The first frame is the joke, not the walk up to the
joke. Pick the row that fits the shot and put its three parts in the prompt.

| Shot mood | First frame shows | Camera | Subject in frame |
|---|---|---|---|
| Deadpan | a calm, unimpressed face inside an absurd situation | static, locked off | the contrast is clear at once |
| Comedy reaction | the face at the peak of the absurd moment | tight on the face, hold half a second before any move | face about 60% of frame |
| Shock, "wait, what?" | the odd thing itself, before any context | start close on it, then pull back | the odd thing fills the frame |
| Chaos | chaos already going, no ramp-up | handheld, mid-action | several things in motion |
| Hero, power | the pose at its peak | low angle | subject fills the frame |
| Satisfying | the payoff already starting | static wide | payoff visible in the first half second |
| Premium product | the product detail | slow track that starts on the detail | product about half the frame |

Timing: the hook is readable in the first 1 to 2 seconds. In an 8 s clip: hook 0 to 2 s, build
2 to 6 s, payoff 6 to 8 s.

## 2. Give the face a cue for every beat

A mood word ("funny", "sad") gets a flat face. A physical cue per beat gets a performance.
Write the beats as what we SEE.

| Arc | Beat 1 | Beat 2 | Beat 3 | Beat 4 |
|---|---|---|---|---|
| Comedy | calm, a forced small smile | slight confusion | the big reaction | blank stare at the camera |
| Shock and reveal | neutral interest | eyes widen a little | jaw drops | hand over mouth |
| Payoff | focused attention | leans forward | eyes light up | satisfied smile |
| Tension and release | relaxed | small worry | visible stress | relief |
| Hero | reads the problem | set jaw | focused effort | quiet confidence |

For a deadpan chain the comedy arc is cut to its ends: beat 1 held, then beat 4. The face never
reacts to the absurd thing.

Show, do not tell. Never write happy, sad, angry, scared, excited, nervous or anxious in a
prompt. Write the cue: shoulders drop, eyes narrow, raised eyebrow, jaw set, breath held, hands
still. `lint_pack.py` fails a shot that uses one of those seven words.

A comedy prompt directs the delivery, not only the words: timed beats with a face cue and a
physical action, a held pause before the punch, a reaction shot. Test one 8 s clip on a new
direction before you pay for five.

## 3. One action, with real cause and effect

- One action arc per clip. Start, action, rest. Not three actions.
- Cause then effect, in order. "She lifts the phone. The chain runs out. Her arm stops."
- Say where things move: FROM, TO, ONTO, THROUGH.
- Materials act like themselves: rigid things stop or break, soft things bend, liquid splashes.
- No pair that fights itself ("breaks but bounces").
- Direction of travel is stated once and nothing contradicts it. A look back is a look only:
  write "looks over the shoulder, keeps moving forward". "Rides backward" turns the rider or the
  animal around unless the shot is a stunt on purpose. The lint fails backward travel with no
  "stunt" in the shot.

## 4. The prompt is one flowing paragraph, in this order

1. Shot type and length ("An 8-second deadpan comedy shot.")
2. Who does what, with the face cue
3. Where, with one or two things we can see or feel
4. Camera: move and framing
5. Light and colour
6. Style line
7. Rules for the shot (no logos, no readable text, wardrobe)

80 to 150 words. No bullet lists inside the prompt. No frame rates, no resolution, no "at 2.5
seconds" marks outside the beat brackets. "An adult" and no age words, never the word "music", no
real people or brands, every prompt stands alone. A continuation of a person already on screen
adds the face-lock block in section 6 even when that makes the prompt longer.

## 5. Takes that differ on purpose

When a clip gets two takes, do not send the same prompt twice. Change one axis, and keep the face
lock on both:

- closer and harder light (close-up, side light, high contrast), or
- wider and softer (wide shot, slow pan, warm light), or
- more motion (tracking, medium shot, bright).

Two different takes teach more than two tries of the same one.

## 6. A chained take freezes the face it already has

"The same face" is not a lock. Across a chain of takes a model will smooth away the lines between
the eyebrows, then add a new set of freckles, then put a filter on the person: the hair loses real
video detail and picks up a drawn, artwork edge.

Name the marks that are in the identity frame and say they stay for the whole clip: brow lines
when they are there, each freckle in its place, moles, pores, the hairline, phone-video strands
and flyaways. A raised eyebrow moves the brow already in the frame. It does not erase lines, add
freckles or restyle the hair. The negative bans a beauty filter, airbrushed or plastic skin, extra
or erased freckles, illustrated hair, ink edges, cartoon, painting and an artwork look. Paste the
sentences; do not shorten them. Keep them in a `face-lock.md` per person.

A "clear, healthy skin" rule is for a new portrait. It does not apply to a continuation. Do not
start the next take from a frame that already lost those features. The identity frame is the
approved first take.

## 7. Save the identity record before the second clip

Every moving character who appears in more than one generated clip gets an identity record from
the approved first take before another clip is bought:

- A folder of stills from that take only: a front view with the eyes on the lens, a frame
  mid-line, the frame where the marks read strongest, and a tight face crop.
- A short `SET.md` beside them that names the marks (structure, freckles, lines, moles, hair).
- One simple face measure on the front view (for example the height-to-width ratio of a face
  detector's box), with that person's own accepted range. Never reuse one person's number on
  another person: faces differ, and a box can also catch hands or an open mouth.

A later clip is kept only when it matches the record: same facial structure, same imperfections
in the same places. A longer or narrower face, thinned or new freckles, a smoothed brow or
filtered hair is a reject.
