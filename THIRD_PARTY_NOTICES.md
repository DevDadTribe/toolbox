# Third-party notices

Parts of this pack are derived from other people's open-source work. Each upstream is MIT
licensed, and MIT lets us redistribute only if the original copyright notice and licence text
travel with the copy. They do, below. Every derived file also names its upstream, licence, and
pinned commit in its own frontmatter (`metadata.source` / `metadata.license` / `metadata.pinned`).

| Upstream | Files in this pack | Relationship |
|---|---|---|
| [mattpocock/skills](https://github.com/mattpocock/skills) @ `5b15a47f2d` (2026-08-21) — `skills/productivity/grilling` | `skills/grilling/SKILL.md` | adapted and expanded |
| [mattpocock/skills](https://github.com/mattpocock/skills) @ `5b15a47f2d` (2026-08-21) — `skills/in-progress/writing-fragments` | `skills/writing-fragments/SKILL.md` | copied with minimal edits |
| [mattpocock/skills](https://github.com/mattpocock/skills) @ `5b15a47f2d` (2026-08-21) — `skills/in-progress/writing-shape` | `skills/writing-shape/SKILL.md` | copied with minimal edits |
| [mattpocock/skills](https://github.com/mattpocock/skills) (2026-11-28) — `skills/code-review` smell list | `skills/code-smells/SKILL.md` | list adapted, wording ours |
| [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) @ `b42a45a068` (2026-08-21) — `skills/i-have-adhd` | `skills/quick/SKILL.md` (Mode 1 rules) | principles adapted |
| [AgriciDaniel/claude-shorts](https://github.com/AgriciDaniel/claude-shorts) @ `a369fad9d8` (2026-04-10) — `scripts/snap_boundaries.py`, `scripts/compute_reframe.py`, scoring rubric | `skills/youtube-edit/scripts/snap_boundaries.py` (copied), `skills/youtube-edit/scripts/compute_reframe.py` (face finder changed), `skills/youtube-edit/references/clip-scoring.md` (rubric rewritten) | the two scripts stay MIT; `skills/youtube-edit/SKILL.md` and the rest of that folder are ours, AGPL |

The derived files above stay under their upstream MIT licence. The design pack (ambient-effects, plate-effects, web-design, motion-design, brief-builder, app-structure,
blender, product-studio-lighting) is original DevTribe Labs work, including the footage in
`skills/ambient-effects/footage/`. No third-party code, footage or photos are in it. The optional
`nature-*` clips are downloaded by the user from Pexels under the Pexels licence and are not part
of this repository.

The video pack (video-brief-script-shots, long-tutorial-pipeline, narration-and-presenter,
captions-and-chapters, stock-music-thumbnails, video-ads, ad-film-director, review-and-publish)
is original DevTribe Labs work, scripts included. It ships no music, footage, images or sound
effects. Public ads and vendor guides it names are cited as research, not copied.

The `youtube-edit` skill does not contain its nine helper skills. Its installer downloads them on the
user's Mac from their authors' own repos at fixed commits: ghost-editor (kurbaitaev, MIT),
talking-head-b-roll, lower-thirds and chart-animation (iart-ai/motion-skills, MIT), and five
HyperFrames skills (heygen-com/hyperframes, Apache 2.0), keeping each licence. Their music and
sound effects come from those repos and ghost-editor's own installer, not from this repository.

Everything else in this repository
(our own skills, both output styles, scripts, tests, manifests) is original work by DevTribe Labs,
released under the GNU Affero General Public License v3.0 or later in `LICENSE`. Files released
by DevTribe Labs under MIT before 2026-11-28 stay MIT for anyone who took them then.

---

## mattpocock/skills

Source: https://github.com/mattpocock/skills

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## ayghri/i-have-adhd

Source: https://github.com/ayghri/i-have-adhd

```
MIT License

Copyright (c) 2026 Ayoub Ghriss

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## AgriciDaniel/claude-shorts

Source: https://github.com/AgriciDaniel/claude-shorts

```
MIT License

Copyright (c) 2026 Daniel Agrici

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
