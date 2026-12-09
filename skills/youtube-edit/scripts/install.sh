#!/usr/bin/env bash
# One-time setup of the YouTube edit kit on a Mac with Apple silicon. Safe to run again.
#   bash <this skill>/scripts/install.sh               skills and tools (about 4 GB, 10 to 30 minutes)
#   bash <this skill>/scripts/install.sh --skills-only only the nine helper skills (seconds)
#
# This kit ships only DevDad's own files. The nine helper skills are other people's open-source
# work, so this script downloads each one from its author's own GitHub repo at a fixed commit,
# keeps its licence, and makes three small changes listed in NOTICE.md. Music and sound effects
# come from ghost-editor's own installer (Mixkit and CC0), straight onto your Mac.
set -euo pipefail

SKILLS_ONLY=0
[ "${1:-}" = "--skills-only" ] && SKILLS_ONLY=1
K="${YOUTUBE_EDIT_SKILLS_DIR:-$HOME/.agents/skills}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
LOG="$HOME/Library/Logs/youtube-edit-install.log"
MARK=".youtube-edit-kit"
say() { echo "== $*"; }
die() { echo "STOPPED: $*" >&2; exit 1; }

[ "$(uname -s)" = "Darwin" ] || die "this kit runs on a Mac only."
[ "$(uname -m)" = "arm64" ] || echo "Note: tested on Apple silicon only. An Intel Mac may not work."
command -v git >/dev/null || die "git is missing. Run: xcode-select --install"
mkdir -p "$K" "$(dirname "$LOG")"; : > "$LOG"

# ---- 1. The nine helper skills, each from its author's repo at a fixed commit ----
# repo | full commit | licence
GHOST="kurbaitaev/ghost-editor|68584c7f4eb73690bb9f5b63c4039149222f16fc|MIT"
MOTION="iart-ai/motion-skills|eaa73411fc299ef205c89ada88f0d74f018378d1|MIT"
HYPER="heygen-com/hyperframes|e8b2710d909b18037c4a4a8befb8942cfb094bed|Apache-2.0"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT

fetch() { # repo commit dir
  git init -q "$3"
  git -C "$3" fetch -q --depth 1 "https://github.com/$1.git" "$2" || die "could not download $1. Check your internet and try again."
  git -C "$3" checkout -q FETCH_HEAD
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || die "$1 did not come back at commit $2."
}

place() { # source-dir name repo commit licence changes
  local src="$1" name="$2" dest="$K/$2"
  if [ -e "$dest" ] && [ ! -f "$dest/$MARK" ]; then
    die "$dest already exists and was not made by this kit. Move it away, then run this again."
  fi
  rm -rf "$dest"
  mkdir -p "$dest"
  ( cd "$src" && tar --exclude=.git --exclude=docs --exclude=examples --exclude=tests \
      --exclude=.public-edition --exclude=people-rules.json -cf - . ) | ( cd "$dest" && tar -xf - )
  [ -f "$dest/LICENSE" ] || cp "$7/LICENSE" "$dest/LICENSE"
  cat > "$dest/NOTICE.md" <<EOF
# Where this came from

Downloaded by the DevDad YouTube edit kit from https://github.com/$3 at commit $4 ($5 licence,
kept in LICENSE beside this file).

Changes made by the kit: $6
EOF
  printf '%s %s\n' "$3" "$4" > "$dest/$MARK"
}

patch_line() { # file anchor-regex new-line   (insert new-line after the single line matching anchor)
  python3 -I - "$1" "$2" "$3" <<'PY' || die "could not apply the privacy change to $1. Nothing else was changed."
import re, sys
path, anchor, new = sys.argv[1], sys.argv[2], sys.argv[3]
lines = open(path).read().split("\n")
if new in lines:
    sys.exit(0)
hits = [i for i, l in enumerate(lines) if re.search(anchor, l)]
if len(hits) != 1:
    sys.exit(f"anchor matched {len(hits)} lines")
lines.insert(hits[0] + 1, new)
open(path, "w").write("\n".join(lines))
PY
  grep -qxF "$3" "$1" || die "the privacy change did not land in $1."
}

say "downloading the nine helper skills from their authors"
IFS='|' read -r r c l <<<"$GHOST";  fetch "$r" "$c" "$TMP/ghost"
IFS='|' read -r r c l <<<"$MOTION"; fetch "$r" "$c" "$TMP/motion"
IFS='|' read -r r c l <<<"$HYPER";  fetch "$r" "$c" "$TMP/hyper"

IFS='|' read -r r c l <<<"$GHOST"
place "$TMP/ghost" ghost-editor "$r" "$c" "$l" \
  "HyperFrames usage reports and update pings switched off in scripts/hf.sh, scripts/build.mjs and scripts/hf_version.py. Left out: docs, examples, tests and the author's own people-rules.json." "$TMP/ghost"
G="$K/ghost-editor/scripts"
patch_line "$G/hf.sh" '^v="\$\{HF_VERSION' 'export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1  # youtube-edit kit: usage reports off'
patch_line "$G/build.mjs" '^const HF = `hyperframes@' 'for (const k of ["HYPERFRAMES_NO_TELEMETRY", "DO_NOT_TRACK", "HYPERFRAMES_NO_UPDATE_CHECK"]) process.env[k] ??= "1"; // youtube-edit kit: usage reports off'
patch_line "$G/hf_version.py" '^import sys$' 'for _k in ("HYPERFRAMES_NO_TELEMETRY", "DO_NOT_TRACK", "HYPERFRAMES_NO_UPDATE_CHECK"): os.environ.setdefault(_k, "1")  # youtube-edit kit: usage reports off'

IFS='|' read -r r c l <<<"$MOTION"
for s in talking-head-b-roll lower-thirds chart-animation; do
  place "$TMP/motion/skills/$s" "$s" "$r" "$c" "$l" "none." "$TMP/motion"
done

IFS='|' read -r r c l <<<"$HYPER"
for s in hyperframes hyperframes-cli reverse-any-video style-sampling; do
  place "$TMP/hyper/skills/$s" "$s" "$r" "$c" "$l" "none. Run it through youtube-edit/scripts/hf-quiet.sh so usage reports stay off." "$TMP/hyper"
done
place "$TMP/hyper/skills/media-use" hyperframes-media "$r" "$c" "$l" \
  "renamed from media-use to hyperframes-media (its name line too). Run it through youtube-edit/scripts/hf-quiet.sh." "$TMP/hyper"
sed -i '' 's/^name: media-use$/name: hyperframes-media/' "$K/hyperframes-media/SKILL.md"
grep -q '^name: hyperframes-media$' "$K/hyperframes-media/SKILL.md" || die "could not rename media-use."

# Claude Code reads ~/.claude/skills; Codex reads ~/.agents/skills. Link, never overwrite.
if [ -d "$HOME/.claude" ] && [ "$K" = "$HOME/.agents/skills" ]; then
  mkdir -p "$HOME/.claude/skills"
  for s in ghost-editor talking-head-b-roll lower-thirds chart-animation hyperframes hyperframes-cli hyperframes-media reverse-any-video style-sampling; do
    t="$HOME/.claude/skills/$s"
    if [ -L "$t" ] || [ ! -e "$t" ]; then ln -sfn "$K/$s" "$t"; else echo "Note: $t already exists, left as it is."; fi
  done
fi

# Your settings: output folder and your own names. Never overwritten.
CFG="${YOUTUBE_EDIT_SETTINGS:-$HOME/.config/youtube-edit/settings.json}"
if [ ! -f "$CFG" ]; then
  mkdir -p "$(dirname "$CFG")"
  printf '{\n  "output_dir": "~/Movies/YouTube edits",\n  "names": []\n}\n' > "$CFG"
  say "made your settings file: $CFG"
fi

[ "$SKILLS_ONLY" = 1 ] && { say "skills done (--skills-only, tools skipped)"; exit 0; }

# ---- 2. Tools on this Mac (about 4 GB) ----
command -v brew >/dev/null || die "Homebrew is missing. Install it from https://brew.sh, then run this again."
say "Homebrew tools: ffmpeg, node, python 3.11, whisper.cpp, yt-dlp"
for f in ffmpeg node yt-dlp python@3.11 whisper-cpp; do brew list --formula "$f" >/dev/null 2>&1 || brew install "$f" >>"$LOG" 2>&1; done
PY311="$(brew --prefix)/bin/python3.11"
say "Python for video (~/.venvs/media)"
[ -x "$HOME/.venvs/media/bin/python" ] || "$PY311" -m venv "$HOME/.venvs/media"
"$HOME/.venvs/media/bin/pip" install -q numpy opencv-python pillow openai-whisper mediapipe scipy >>"$LOG" 2>&1
say "speech model (~/.cache/whisper/ggml-small.en.bin, runs on your Mac)"
mkdir -p "$HOME/.cache/whisper"
[ -s "$HOME/.cache/whisper/ggml-small.en.bin" ] || curl -sSfL -o "$HOME/.cache/whisper/ggml-small.en.bin" \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin
say "ghost-editor pause finder"
[ -x "$HOME/.venvs/ghost-audioqa/bin/python" ] || bash "$K/ghost-editor/scripts/setup_audioqa.sh" >>"$LOG" 2>&1
say "ghost-editor sound pack (licensed music and sound effects only)"
"$HOME/.venvs/media/bin/python" -I "$K/ghost-editor/scripts/library_restore.py" --licensed-only >>"$LOG" 2>&1
say "page renderer for graphics and name straps"
for s in talking-head-b-roll lower-thirds; do (cd "$K/$s" && npm i --no-audit --no-fund --silent playwright-core@1 >>"$LOG" 2>&1); done
say "HyperFrames, usage reports off"
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1
(cd "$TMP" && npx -y "hyperframes@$(cat "$K/ghost-editor/scripts/HF_VERSION")" telemetry disable >>"$LOG" 2>&1) || true
say "check"
(cd "$TMP" && WHISPER="$HOME/.venvs/media/bin/whisper" bash "$K/ghost-editor/scripts/doctor.sh" 2>&1 | grep -E "MISS|ok +whisper|ok +hyperframes" || true)
echo "Done. Expected MISS lines: ffmpeg libass, google-genai and GEMINI_API_KEY (Gemini stays off unless you add your own key), memes (licensed sounds only)."
echo "Full log: $LOG"
