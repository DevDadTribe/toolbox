#!/usr/bin/env bash
# HyperFrames with its usage reports and update pings switched off.
#   bash <this skill>/scripts/hf-quiet.sh render -o out.mp4
# Pinned to the same HyperFrames version ghost-editor uses, so both render the same bytes.
set -euo pipefail
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1
K="${YOUTUBE_EDIT_SKILLS_DIR:-$HOME/.agents/skills}"
v="${HF_VERSION:-$(cat "$K/ghost-editor/scripts/HF_VERSION")}"
exec npx -y "hyperframes@$v" "$@"
