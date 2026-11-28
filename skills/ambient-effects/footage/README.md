# Footage

Seamless 8-second loops (1280x720, 24 fps, H.264, no audio), each with a poster (`<name>.jpg`).

## Ours

Made in our own footage studio: `src/studio.html` draws each look as a shader at an exact time,
and `src/render.mjs` renders every frame in a headless browser and pipes it to ffmpeg. Motion runs
round a circle, so the last frame flows into the first. Licence: AGPL-3.0-or-later with this repo.

    node footage/src/render.mjs            # all looks
    node footage/src/render.mjs aurora     # one look

| Clip | What it is |
|---|---|
| aurora | Green, blue and violet curtains over a starry night |
| bokeh | Soft out-of-focus circles rising |
| horizon-grid | Neon sun over a moving perspective grid |
| ink-smoke | Blue ink smoke curling through black |
| light-leak | Warm film light leaks drifting |
| liquid-chrome | Blue metallic liquid flowing |
| nebula | Violet and blue space clouds with twinkling stars |
| silk | Light silk gradient in soft blues |

## Real nature (Pexels, download it yourself)

The `nature-*` mixes use fifteen real clips from Pexels. They are not in this repo. Run
`zsh footage/src/nature.sh` (or `zsh footage/src/nature.sh --tall` for phone cuts, or add a clip
name to make just one). It downloads each clip from Pexels, cuts an 8-second seamless loop with
ffmpeg, and writes `<name>.mp4`, a poster and a still into this folder.

Use of those clips is under the Pexels licence (https://www.pexels.com/license/): free for
commercial use, no credit needed, may be edited; do not sell them unaltered or redistribute them
as stock. Read it before you publish.
