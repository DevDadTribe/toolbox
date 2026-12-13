#!/usr/bin/env bash
# Review first with --plan. After review replace --plan with --reviewed <ID>.
# Add --skills-only before either flag to skip tool setup.
# This kit ships only DevDad's own files. The nine helper skills are other people's open-source
# work, so this script downloads each one from its author's own GitHub repo at a fixed commit,
# keeps its licence, and makes three small changes listed in each NOTICE.md. Music and sound
# effects come from ghost-editor's own installer (licensed packs only), straight onto your Mac.
set -euo pipefail

SKILLS_ONLY=0
[ "${1:-}" = "--skills-only" ] && { SKILLS_ONLY=1; shift; }
K="${YOUTUBE_EDIT_SKILLS_DIR:-$HOME/.agents/skills}"
LOG="$HOME/Library/Logs/youtube-edit-install.log"
MARK=".youtube-edit-kit"
BACKUP="$HOME/.youtube-edit-kit-backups"   # outside every skills folder, so no app sees two copies
HELPERS="ghost-editor talking-head-b-roll lower-thirds chart-animation hyperframes hyperframes-cli media-use reverse-any-video style-sampling"
say() { echo "== $*"; }
die() { echo "STOPPED: $*" >&2; exit 1; }

# ---- 1. The nine helper skills, each from its author's repo at a fixed commit ----
# repo | full commit | licence
GHOST="kurbaitaev/ghost-editor|68584c7f4eb73690bb9f5b63c4039149222f16fc|MIT"
MOTION="iart-ai/motion-skills|eaa73411fc299ef205c89ada88f0d74f018378d1|MIT"
HYPER="heygen-com/hyperframes|e8b2710d909b18037c4a4a8befb8942cfb094bed|Apache-2.0"

# Bind acknowledgement to this installer, its pins, destination and selected mode.
# No downloads, directory creation, log truncation or settings writes before review.
review_id="$( { printf '%s\0' "$SKILLS_ONLY" "$HOME" "$K" "${YOUTUBE_EDIT_SETTINGS:-}"; cat "$0"; } | shasum -a 256 | cut -d " " -f 1)"
if [ "$#" = 1 ] && [ "$1" = --plan ]; then
  printf '%s\n' "Helper sources (repository | commit | licence)" "$GHOST" "$MOTION" "$HYPER"
  echo "Install $HELPERS in $K. Link into Claude when applicable. Back up older kit folders."
  echo "Set HyperFrames telemetry off. Create settings at ${YOUTUBE_EDIT_SETTINGS:-$HOME/.config/youtube-edit/settings.json}."
  if [ "$SKILLS_ONLY" = 0 ]; then
    echo "Full setup runs third-party code. Review these additional downloads and the helper scripts first."
    echo "Homebrew: ffmpeg node yt-dlp python@3.11 whisper-cpp. PyPI: numpy opencv-python pillow openai-whisper scipy."
    echo "Hugging Face: ggerganov/whisper.cpp small.en model. npm: playwright-core@1."
    echo "Ghost Editor: setup_audioqa.sh, library_restore.py (licensed sounds), doctor.sh."
    echo "Package versions and model contents can change. Use --skills-only to skip these steps."
  fi
  echo "Review ID: $review_id"
  exit 0
fi
[ "$#" = 2 ] && [ "$1" = --reviewed ] && [ "$2" = "$review_id" ] ||
  die "Review required. Run with --plan, check each source, then use --reviewed <ID> in the same mode."

[ "$(uname -s)" = "Darwin" ] || die "this kit runs on a Mac only."
[ "$(uname -m)" = "arm64" ] || die "this kit needs a Mac with Apple silicon (M1 or newer)."
command -v git >/dev/null || die "git is missing. Run: xcode-select --install"
mkdir -p "$K" "$(dirname "$LOG")"; : > "$LOG"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT

fetch() { # repo commit dir
  git init -q "$3"
  git -C "$3" fetch -q --depth 1 "https://github.com/$1.git" "$2" || die "could not download $1. Check your internet and try again."
  git -C "$3" checkout -q FETCH_HEAD
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || die "$1 did not come back at commit $2."
}

# Returns 0 when the folder is already this kit's copy at this commit (nothing to do).
current() { [ ! -L "$K/$1" ] && [ -f "$K/$1/$MARK" ] && [ "$(cat "$K/$1/$MARK")" = "$2 $3" ]; }

place() { # source-dir name repo commit licence changes repo-root
  local src="$1" name="$2" dest="$K/$2" stage="$K/.$2.installing"
  [ ! -L "$dest" ] || die "refusing a symlink at $dest"
  [ -z "$(find "$src" -type l -print -quit)" ] || die "unexpected symbolic link in $name"
  if [ -e "$dest" ] && [ ! -f "$dest/$MARK" ]; then
    die "$dest already exists and was not made by this kit. Move it away, then run this again."
  fi
  rm -rf "$stage"; mkdir -p "$stage"
  ( cd "$src" && tar --exclude=.git --exclude=examples --exclude=tests --exclude=.public-edition \
      --exclude=people-rules.json -cf - . ) | ( cd "$stage" && tar -xf - )
  # ghost-editor: keep only docs/THIRD_PARTY (its licence notes); the rest of docs is demo media.
  if [ -d "$stage/docs" ]; then find "$stage/docs" -mindepth 1 -maxdepth 1 ! -name THIRD_PARTY -exec rm -rf {} +; fi
  [ -f "$stage/LICENSE" ] || cp "$7/LICENSE" "$stage/LICENSE"
  cat > "$stage/NOTICE.md" <<EOF
# Where this came from

Downloaded by the DevDad YouTube edit kit from https://github.com/$3 at commit $4 ($5 licence,
kept in LICENSE beside this file).

Changes made by the kit: $6
EOF
  printf '%s %s\n' "$3" "$4" > "$stage/$MARK"
  if [ -e "$dest" ]; then  # a different pinned version: keep the old copy, never delete it
    local old="$BACKUP/$2-$(date +%Y%m%d-%H%M%S)"
    mkdir -p "$BACKUP"; mv "$dest" "$old"
    echo "Note: your earlier $2 is kept at $old. Copy anything of yours (.env, styles, taste.json) back, then delete it."
  fi
  mv "$stage" "$dest"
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

say "helper skills from their authors"
IFS='|' read -r gr gc gl <<<"$GHOST"; IFS='|' read -r mr mc ml <<<"$MOTION"; IFS='|' read -r hr hc hl <<<"$HYPER"

if current ghost-editor "$gr" "$gc"; then echo "   ghost-editor: already installed, kept as it is"; else
  fetch "$gr" "$gc" "$TMP/ghost"
  place "$TMP/ghost" ghost-editor "$gr" "$gc" "$gl" \
    "HyperFrames usage reports and update pings switched off in scripts/hf.sh, scripts/build.mjs and scripts/hf_version.py. Left out: examples, tests, demo media in docs (docs/THIRD_PARTY kept) and the empty people-rules.json." "$TMP/ghost"
fi
G="$K/ghost-editor/scripts"
patch_line "$G/hf.sh" '^v="\$\{HF_VERSION' 'export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1  # youtube-edit kit: usage reports off'
patch_line "$G/build.mjs" '^const HF = `hyperframes@' 'for (const k of ["HYPERFRAMES_NO_TELEMETRY", "DO_NOT_TRACK", "HYPERFRAMES_NO_UPDATE_CHECK"]) process.env[k] ??= "1"; // youtube-edit kit: usage reports off'
patch_line "$G/hf_version.py" '^import sys$' 'for _k in ("HYPERFRAMES_NO_TELEMETRY", "DO_NOT_TRACK", "HYPERFRAMES_NO_UPDATE_CHECK"): os.environ.setdefault(_k, "1")  # youtube-edit kit: usage reports off'

for s in talking-head-b-roll lower-thirds chart-animation; do
  if current "$s" "$mr" "$mc"; then echo "   $s: already installed, kept as it is"; continue; fi
  [ -d "$TMP/motion" ] || fetch "$mr" "$mc" "$TMP/motion"
  place "$TMP/motion/skills/$s" "$s" "$mr" "$mc" "$ml" "none." "$TMP/motion"
done

for s in hyperframes hyperframes-cli media-use reverse-any-video style-sampling; do
  if current "$s" "$hr" "$hc"; then echo "   $s: already installed, kept as it is"; continue; fi
  [ -d "$TMP/hyper" ] || fetch "$hr" "$hc" "$TMP/hyper"
  place "$TMP/hyper/skills/$s" "$s" "$hr" "$hc" "$hl" "none. Usage reports are off through ~/.hyperframes/config.json, written by the kit." "$TMP/hyper"
done

# HyperFrames reads ~/.hyperframes/config.json for every run, whoever starts it. Switch reports off
# there, keep any other settings, and check that it landed. Runs in both modes.
python3 -I - "$HOME/.hyperframes/config.json" <<'PY' || die "could not switch HyperFrames usage reports off."
import json, os, sys
p = sys.argv[1]; os.makedirs(os.path.dirname(p), exist_ok=True)
cfg = {}
if os.path.exists(p):
    try: cfg = json.load(open(p))
    except ValueError: cfg = {}
cfg["telemetryEnabled"] = False
json.dump(cfg, open(p, "w"), indent=2)
assert json.load(open(p))["telemetryEnabled"] is False
PY
say "HyperFrames usage reports: off (~/.hyperframes/config.json)"

# Claude Code reads ~/.claude/skills; Codex reads ~/.agents/skills. Link, and never replace
# anything that is not already this kit's own link.
if [ -d "$HOME/.claude" ] && [ "$K" = "$HOME/.agents/skills" ]; then
  mkdir -p "$HOME/.claude/skills"
  for s in $HELPERS; do
    t="$HOME/.claude/skills/$s"
    if [ ! -e "$t" ] && [ ! -L "$t" ]; then ln -s "$K/$s" "$t"
    elif [ -L "$t" ] && [ "$(readlink "$t")" = "$K/$s" ]; then :
    else echo "Note: $t already exists and is not the kit's link, left as it is."; fi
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

# ---- 2. Tools on this Mac (about 4.5 GB) ----
command -v brew >/dev/null || die "Homebrew is missing. Install it from https://brew.sh, then run this again."
say "Homebrew tools: ffmpeg, node, python 3.11, whisper.cpp, yt-dlp"
for f in ffmpeg node yt-dlp python@3.11 whisper-cpp; do brew list --formula "$f" >/dev/null 2>&1 || brew install "$f" >>"$LOG" 2>&1; done
PY311="$(brew --prefix)/bin/python3.11"
say "Python for video (~/.venvs/media)"
[ -x "$HOME/.venvs/media/bin/python" ] || "$PY311" -m venv "$HOME/.venvs/media"
"$HOME/.venvs/media/bin/pip" install -q numpy opencv-python pillow openai-whisper scipy >>"$LOG" 2>&1
say "speech model (~/.cache/whisper/ggml-small.en.bin, runs on your Mac)"
M="$HOME/.cache/whisper/ggml-small.en.bin"; mkdir -p "$(dirname "$M")"
if [ ! -s "$M" ]; then
  curl -sSfL -o "$M.part" https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin \
    || die "could not download the speech model. Check your internet and run this again."
  mv "$M.part" "$M"
fi
say "ghost-editor pause finder"
[ -x "$HOME/.venvs/ghost-audioqa/bin/python" ] || bash "$K/ghost-editor/scripts/setup_audioqa.sh" >>"$LOG" 2>&1
say "ghost-editor sound pack (licensed music and sound effects only, no meme rips)"
"$HOME/.venvs/media/bin/python" -I "$K/ghost-editor/scripts/library_restore.py" --licensed-only >>"$LOG" 2>&1
say "page renderer for graphics and name straps"
for s in talking-head-b-roll lower-thirds; do (cd "$K/$s" && npm i --ignore-scripts --no-audit --no-fund --silent playwright-core@1 >>"$LOG" 2>&1); done
say "check"
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1
(cd "$TMP" && WHISPER="$HOME/.venvs/media/bin/whisper" bash "$K/ghost-editor/scripts/doctor.sh" 2>&1 | grep -E "MISS|ok +whisper|ok +hyperframes" || true)
echo "Done. Expected MISS lines: ffmpeg libass, google-genai and GEMINI_API_KEY (Gemini stays off unless you add your own key), memes (licensed sounds only)."
echo "Full log: $LOG"
