# Failures and their fixes

Each row happened on a real production. Match the symptom you see.

| Symptom | Cause | Fix |
|---|---|---|
| The voice changes speaker halfway; chapters at very different loudness | narration made in separate batches with loose settings | one take, or retakes with steadier settings and a pitch check; level the whole film to one target |
| Volume fades and the voice drifts after minute two | a defect in the source audio, not the editor | measure the original file across its whole length before editing (`narration-and-presenter` has a script) |
| The mouth freezes or drifts late in a presenter clip | a 25 fps clip on a 30 fps timeline | convert with `fps=30`, keep the duration |
| Lips do not match new words | an old presenter clip kept under new narration | re-make the clip from the new audio; never retime |
| Captions overlap at cuts or sit on footer text | cue ends run past the next start; no clear caption band | clamp cue ends; keep a caption band clear |
| Sharp screen recordings look squashed | a capture path that resized the Retina image | record at native size; check width and height after import |
| Music too quiet, then too loud | gain set by ear each pass | measure the bed against the speech, one constant gain |
| An old logo shows in a new render | a retired logo kept the current file name | export the logo fresh from the brand kit and check its hash |
| The editor said success but clips sat in the wrong place | timeline start set after clips were added | set the start first; check the output file, not the job status |
| Credits ran out mid-production | no budget per batch | state the cap before generating; record before and after |
| "Another agent controls BluCaster" | another session holds the recorder | finish or close that session; keep one session per job |
| Clicks land in the wrong window | two windows with the same title | one window per title; list windows again before each take |
| A chapter link opens the previous chapter | rounding at a chapter edge | compare times at microsecond precision |
| A silence cut clips a word | cut placed from a speech-to-text gap | cut from a measured silence (`ffmpeg silencedetect`) |
| A cut clips the end of a word | cut on the word's end time from alignment, which ends before the sound does | cut at the next measured silence, not the alignment time |
| A lip-sync card shows failed, then completes | provider screen lag | wait; never resubmit while a card is pending |
| A lip-sync model returns a black frame | a very dark reference picture | use a well-lit reference |
| A keystroke typed into the wrong app | keys go to the frontmost app | read which app is in front before every key |
| The browser will not open the review page | browser tools refuse `file://` | serve it on a local HTTP port |
| A burned-in caption is still wrong after a fix | only the caption file was changed | render the picture again |
