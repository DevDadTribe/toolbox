# QA before anyone sees a cut

Check the final file, not the source clips. Report each fail as time, rule, fix.

1. A speech read (faster-whisper or similar) of the FINAL file matches the script word for word.
2. Loudness within 0.5 LU of the target, true peak under the limit (`master_audio.py` prints
   both).
3. A frame sheet at 2 fps: no extra people with melted faces, no doubled props, no readable fake
   words, no real logos (zoom on shirts, cars, laptops, screens, monitor bezels, stickers).
4. Background faces read as real. Extras melt at small sizes. Prevent it at generation (shallow
   focus, few extras, extras turned away) rather than blurring the whole background.
5. First 1.5 s with the sound off: does it stop a thumb? Last shot: are the brand and the call
   clear?
6. Captions match the audio and sit in the safe area of every size.
7. No price, income claim, competitor name, film character or real brand anywhere in the picture.
8. Every cut lands on a beat or a hit, within 3 frames.
9. A phone screen that faces the camera is never black: plan a lit screen in the start still, or
   lay a drawn screen over the dark glass after, edges on the inner bezel.
10. A chained face matches that person's saved identity record (`performance-direction.md`
    section 7). A smoothed brow, a new or thinned freckle field, a changed face shape, or hair
    that looks filtered or drawn is a reject.
11. A chat preview is made: no spaces in the path, about 720 px wide, under about 20 MB,
    fast-start, embedded in the reply with one line on what changed and the times to look at.

Say what was checked and what is NOT VERIFIED, in those words. A human ear is always one of the
unverified items until the person listens.
