# Production format

## Script and shot plan

Open with what the viewer will be able to do. Use short section introductions from the guide at meaningful changes of task, then return to the product. A tutorial should explain where a control lives, how to use it, and what the result means.

For each spoken step, record its chapter, exact navigation path, target control, demonstration action, resulting state, source recording, and intended framing. A statement about a setting should coincide with that setting. A statement about an outcome should show the outcome or clearly state what has not been tested.

Remove unavailable-feature explanations from the finished lesson. Keep draft, audience, routing, consent, and pause controls when they are needed to understand safe operation. Availability labels and operational states have different purposes.

Use the approved brand kit's actual vector or high-resolution assets. Keep the guide's name, voice, shirt logo, and background consistent. Pick these once per product and reuse them in every film.

## Capture recipe

1. Open the product at the intended capture size. Record the actual viewport and source pixel dimensions.
2. Begin with enough of the app visible to establish the navigation path.
3. Move to the control, perform the click or scroll, and hold the result long enough to read it.
4. Return to context when moving to another part of the product. Do not jump between isolated crops that leave viewers unsure where they are.
5. Inspect the encoded capture for native cursor, AI click markers, browser overlays, loading states, and accidental private data.

Keep one uniform scale throughout a shot. Given a source size and a normalized focus rectangle, use:

`scale = min(1, stageWidth / focusPixelWidth, stageHeight / focusPixelHeight)`

Center the focus rectangle with a translation. Preserve the original aspect ratio. If the text still cannot be read, take a better capture or simplify the framing; do not stretch or upscale it.

Use deliberate ease-in/ease-out camera moves. A brief crossfade can join adjacent UI views; avoid bright flashes and arbitrary moves on every sentence. Recorded actions should play once. Holding the final state is preferable to replaying a click loop.

## Voice, avatar, and soundtrack

Choose one provider voice ID, model, settings, and pronunciation policy for the whole film. Record identifiers without credentials. Verify a sample, including product names and ambiguous words such as the verb “record.” Review tone at sentence endings before generating avatars.

Generate lips from the final approved speech asset. Record the avatar source frame rate and convert it explicitly to the delivery frame rate. A 25 fps avatar placed on a 30 fps timeline must retain its original duration. Do not reinterpret its frame rate.

Use the same speech asset in the mix that drove the avatar. When a line changes, replace the synchronized avatar segment, or show relevant UI while the revised voice speaks. Inspect mouth timing on “tap,” “book,” and similar consonants, plus the start and end of every introduction.

Use a licensed warm, modern music bed suitable for sustained listening. A good tutorial starting point is roughly −16 LUFS speech and a bed initially 13 LU below it, followed by gentle ducking. These are starting points, not proof of musical fit. Adjust for the delivery platform and listen at ordinary speaker/headphone volume.

Assemble decoded PCM speech on the final timeline before encoding. Build one continuous music cycle with a short equal-power tail/head crossfade; do not restart compressed chapter tracks at every cut. Keep music audible underneath the narration and raise it slightly in purposeful pauses. Avoid empty sound at transitions.

Measure the encoded output, not only the pre-encode mix. Keep true peak below −1 dBTP, check chapter loudness for unexplained jumps, and confirm no wrong-voice segment slipped into the film. Preserve an audio measurement receipt and complete a listening pass.

## Editing and revisions

Keep a versioned master, decoded speech stems, picture segments, source hashes, and frame-based edit map. Use exact word alignment to choose edits, but verify the resulting sound. Decode before trimming; MP3 packet seek is unsuitable for precise spoken-word cuts.

If a cut crosses a caption cue, rewrite and re-time that cue. If captions are burned into the picture, re-render the affected picture. Changing a VTT file does not repair a burned-in caption. Rebuild all later chapter and feature timestamps after any duration change.

A production review should contain the complete film, a clear version label outside the video, optional chapter clips, and a transcript. Remove burned-in review labels from release media. Preserve the reviewed version when creating the next version.

## Navigation and release

Generate chapter and setting links from measured final frame counts. Include the section introductions in the map. The player should offer captions, searchable chapters or transcript where supported, and a direct link to the relevant control's explanation. Verify each link lands in its intended section after cuts.

Check the destination's file-size, MIME type, range-request, and caption policies before uploading. Use immutable versioned object paths. Keep caption files same-origin when that avoids cross-origin restrictions. Read back the uploaded artifact and compare its checksum with the local output.

## Acceptance gates

- **Picture:** full film decodes; aspect ratio is correct; native text is readable; captured actions match narration; no blank frames, stale logos, unsupported AI visuals, or unneeded modal scrims.
- **Speech:** one consistent voice; complete sentences; pronunciation and intonation checked; no availability-label narration.
- **Avatar:** exact audio source and duration; correct frame-rate conversion; introductions and edited words visually checked for lip sync.
- **Music:** continuous and audible; comfortable under speech; encoded loudness and true peak measured; human listening completed.
- **Player:** actual final duration; every chapter/setting in range; cuts reflected in captions; desktop and narrow layouts; seek and deep-link behavior verified.
- **Publication:** correct product/library and tenant visibility; uploaded media checksum, MIME, and playback verified; production state distinguished from draft/preview; rollback path retained.

Record what was actually inspected. Automated checks do not establish human-heard quality or recipient-device delivery. If a gate remains unverified, name it in the handoff.
