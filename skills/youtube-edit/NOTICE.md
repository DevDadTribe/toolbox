# Where parts of this came from

DevDad's own skill (AGPL-3.0-or-later, like the rest of the toolbox), with three files from
claude-shorts (github.com/AgriciDaniel/claude-shorts at a369fad9d8, MIT, `scripts/LICENSE-claude-shorts`):

- `scripts/snap_boundaries.py`: unchanged. Stays MIT.
- `scripts/compute_reframe.py`: the face finder moved from MediaPipe's old `solutions` API (removed
  in mediapipe 1.x) to OpenCV's built-in face finder, and it looks about once a second. Stays MIT.
- `references/clip-scoring.md`: rewritten from its scoring rubric.

Everything else here, SKILL.md included, is ours (AGPL-3.0-or-later). The nine helper skills are not in this repo: `scripts/install.sh`
downloads them from their authors (ghost-editor and motion-skills, MIT; HyperFrames, Apache 2.0)
and writes a NOTICE.md into each.
