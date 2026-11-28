# Failures and their fixes

Each row happened on a real production. Symptom first, so you can match what you see.

| Symptom | Cause | Fix |
|---|---|---|
| The voice sounds like a different speaker partway through; chapters at very different loudness | narration made in separate batches with loose voice settings; no levelling step | one take, or isolated retakes with steadier settings; normalize every segment to the same target and re-measure |
| The presenter's mouth freezes or drifts late in a clip | a 25 fps clip dropped onto a 30 fps timeline | convert with `fps=30`, compute durations in seconds |
| Lips do not match new words | an old presenter clip kept under revised narration | make a new clip from the exact new audio |
| Captions overlap at cuts, or sit on footer text | cue ends ran past the next cue; no clear caption band | clamp each cue's end to the next start; keep a clear band |
| Retina UI looks squashed | an ingest step resized to a fixed height | ingest at native size, keep the aspect ratio |
| Music inaudible, then too loud | gain set by ear, a pass at a time | measure the bed against speech, one constant gain |
| An old logo in a "current" render | a retired logo shared the current file name | export from the brand kit's current file and check its hash |
| The editor said "success" but clips sat in the wrong place | a timeline setting changed after clips were placed | set the timeline first; verify the output file, not the job status |
| The browser will not open the review page | browser tools refuse `file://` | serve the folder on loopback HTTP, or send the MP4 |
| Credits ran out mid-production | no budget per batch | state the cap before generating; record the balance before and after |
| Clicks land in the wrong window | two windows with the same title | one window per title; list windows before each take |
| A chapter link opens the previous chapter | float rounding of the start time | compare at fine precision |
| ASR passes but a brand name is said wrong | ASR heard a near-miss and matched it | listen; ASR is not pronunciation proof |
| A silence cut clips a word | cut taken from an ASR gap | cut from `silencedetect` |
| A provider shows a job failed, then it completes | the provider's page lags | wait; never resubmit while a job is pending |
| A generated clip comes back black | a very dark reference image | use a well-lit reference |
| A board's lower half sits empty while the voice runs | a card list where motion was needed | one designed motion per spoken line: the thing named moves when it is named |
| A cut feels unfinished next to another | no sound design | wire the whooshes, pops and impacts before the review cut |
| A dashed "capture pending" card ships | a missing capture | stand in a real capture of a public page and say so in the notes |
| The audio cut between clips sounds rough | cut on the voice service's character times | cut on the measured sound, mid-pause, with short fades |
| The voice slowly loses level and changes tone | a defect in the generated source file | check the source and the encode across the whole length, not only the overall loudness |

## Process lessons

- Too many checkpoints and too few watchable cuts wear a reviewer out. Send one review page
  per round with the whole film (see `review-and-publish`).
- Take the look from the words of the person you make it for. If they describe a cinematic,
  high-polish film, a clean slide deck look will miss.
- When the person dictates claims for a film, keep their claim and flag any line you cannot
  find a source for. Do not silently drop it.
- When the person lists features for a film, give each one a line or a shot and tick them off
  in the brief.
