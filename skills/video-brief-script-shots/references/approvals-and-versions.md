# Approvals, spending and versions

## What needs a yes, and from whom

| Step | Needs |
|---|---|
| Script and shot list | the person you make it for reads both before anything is paid for |
| Each paid generation (voice batch, avatar take, AI clip, music) | a yes per take or per batch, with a spending cap stated first |
| A new face, a new voice, a new character | a yes before the first one is bought; a new person in a concept is a cast change, say so |
| The exact image a lip sync will use | a yes on that file, after every clean-up step, not on an earlier version |
| A review cut | feedback on the cut; feedback authorises the next revision, so act on it |
| Publishing | a separate, explicit word; approval of a cut is not permission to publish |

Feedback is not a request to stop and acknowledge. Make the next version.

## Spending caps and receipts

- **State the cap before you generate.** "This batch: 3 avatar takes, about N credits, cap M."
  Check the current price at the provider; prices change.
- **Record the balance before and after** every paid call. Some credit counters lag; leave real
  room under a cap, or wait for the counter to move before the next call.
- **One paid job at a time per receipt.** Before restarting a paid run after a crash or reboot,
  prove the old one is dead (process list, its output file, the provider's newest jobs). A second
  copy of a run can buy the same clip twice. A lock file next to the receipts stops that.
- **Never resubmit while a job shows pending.** Provider pages can show "failed" or "loading"
  before a job finishes.
- **Never use a VPN or region trick** to reach a model that is not offered where you are. Use a
  model that is.
- **Keep a receipt per paid output:** script hash, provider, model, voice or face id, settings,
  request or job id when returned, output file sha256, duration, cost seen.

## Versions

- Every revision is a new immutable version: `acme-calendar-v1`, `-v2`, `-v3`.
- Never overwrite an approved master. Never regenerate every avatar take for a one-line edit;
  replace only the take that holds the changed line.
- Keep a version label outside the video (file name, review page). Burned-in "REVIEW" labels come
  out of the release file.
- After any change to the film's length, rebuild captions, chapters and feature timestamps from
  the new edit. Old timestamps point at the wrong second.

## Review cuts

- Send **one** watchable review per round: the full film, chapter seeks, the transcript, and a
  short "what changed" list with the times to look at. Many small checkpoints and few full cuts
  wear out the reviewer.
- Show the current cut in the conversation at each step: the newest MP4 and one frame sheet, plus
  a close-up of anything you fixed.
- The `review-and-publish` skill covers the review page and going live.

## Failures seen in real productions

Match the symptom you see.

| Symptom | Cause | Fix |
|---|---|---|
| Voice changes speaker partway through | narration made in separate batches with loose settings | one take, or retakes with the same model and settings; check the whole track (see `narration-and-presenter`) |
| Lips drift late in an avatar clip | 25 fps avatar placed on a 30 fps timeline | convert with `fps=30` and keep the duration in seconds |
| Lips do not match new words | an old avatar take kept under a changed line | regenerate that take from the exact new audio |
| Captions overlap at cuts | cue ends ran past the next cue start | clamp each cue's end to the next start (see `captions-and-chapters`) |
| Music inaudible, then too loud | gain set by ear, a pass at a time | measure the bed against speech, one constant gain |
| Old logo in a "new" render | a retired logo shared the current file name | export from the current brand file and hash it |
| Editor said "done", clips sat at the wrong timecode | start timecode set after inserting clips | set the timecode first; check the output file, not the job status |
| Speech check passed, brand still mispronounced | speech-to-text matched a near spelling | listen; speech-to-text is not pronunciation proof |
| A silence cut clipped a word | cut placed at a speech-to-text gap | cut at measured silence (`ffmpeg -af silencedetect`) |
| Chapter link opens the previous chapter | floating-point rounding at a boundary | compare times at microsecond or frame precision |
| Browser will not open the review page | `file://` refused | serve the folder: `python3 -m http.server 8000 --bind 127.0.0.1` |
| Clicks land in the wrong window | two windows with the same title | one window per title; list windows again before each take |
| Narrated feature turned out not to work | planned from docs, not the product | read the product first; cut the shot |
