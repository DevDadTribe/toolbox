# Checks before you pay for a clip

Generated faces, lip sync, video clips, voices and music all cost money. These checks keep the
spend on takes you will use.

## Before the first paid call

1. **The words are approved.** The script is final and has passed `anti-ai-slop-copy`. The voice
   job reads from the approved text at send time, never an earlier draft.
2. **The storyboard is approved.** Each shot marked FILMED, GENERATED, STILL or CARD, with who is
   on screen. The person saw it and said yes.
3. **The start image is approved.** The exact file the video or lip-sync model will use, after
   every clean-up, shown at full size. Paint out small marks locally for free instead of buying a
   new image.
4. **The price is current.** Check the price of each model at the vendor (or the gateway you buy
   through) on the day. Never quote from memory or an old plan. Write the total with retakes
   (plan 2 takes a clip), set a cap, and get a yes on the number.
5. **One test take first.** Buy one clip of the hardest shot (usually the hook) and look at it
   before you buy the batch. A new direction gets its own test.

## While it runs

- **Write a receipt before every paid call** (the prompt, the inputs, the time, the job id when
  it comes back) and never resend a job that has a receipt. A crash mid-call may still have
  charged.
- **One copy of the run.** Use a lock file next to the receipts. After a restart or reboot, check
  the old run is dead (process list, its output, the account's newest generations) before
  starting again.
- **Do not trust a credit counter right after a call.** Many lag by minutes. Leave real room
  under the cap before the next call.
- **A refusal is not a charge, and a 429 means busy.** Read the error: a malformed request is
  usually refused free, a rate limit means wait and retry reads, not resend creates.
- **Never use a VPN or a region trick** to reach a model your account cannot use. Pick another
  model.

## Prompt rules that save retakes

- Say "an adult" and describe the look. Age numbers and words like "young" trip many safety
  filters, and the refused prompt wastes a turn.
- Never write "music" in a video prompt: the model mixes it loud and it cannot be removed. Put
  "no music, no subtitles, no on-screen text" in the negative.
- No real brands, logos, film titles or real people. Describe the object ("a red sports car, no
  badges").
- Start from a still that fixes the whole room, object by object with counts and a NOT IN THE
  PHOTO list. A text prompt plus a face picture lets the model invent the room.
- Check whether the API takes a true start frame or only a "subject" or "style" reference.
- Every prompt stands alone: restate the person, place and light in full.

## After each take

- Read the speech with a local speech-to-text model before the edit. Generated voices swap
  sounds (a soft "f" can come back as a "p"), and a voice changer keeps the wrong sound.
- Look at a frame sheet for doubled props, melted background faces, drawn text and real logos.
- For a person in more than one clip, compare with their identity record
  (`presenter-and-ugc.md`).
- Record what each take cost, so the next quote starts from measured numbers.
