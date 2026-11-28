#!/bin/zsh
# Real nature loops from Pexels (Pexels licence: free for commercial use, no credit needed).
# Each clip: an 8 s cut at 1280x720, 24 fps, H.264, no audio, made seamless with a 1.5 s
# cross-fade of its own tail into its head. Also writes a poster (<name>.jpg, 1280) and a
# still (<name>-still.jpg, 1920) for the photo layer.
# --tall makes the phone cut instead: <name>-tall.mp4 at 720x1280, a poster <name>-tall.jpg
# and a still <name>-still-tall.jpg (1080x1920), cropped at the row's x (0 left, 0.5 middle, 1 right).
#   zsh footage/src/nature.sh                    # all clips, wide
#   zsh footage/src/nature.sh nature-rain        # one clip, wide
#   zsh footage/src/nature.sh --tall             # all clips, tall
#   zsh footage/src/nature.sh --tall nature-rain # one clip, tall
set -e
cd "${0:A:h}/.."
F=1.5
# name | Pexels video id | start second | loop seconds | tall crop x | what it is
CLIPS=(
  "nature-deep-sea|5668613|0|6.5|0.5|Dark surface of deep water, slow swell"
  "nature-ocean-air|1918465|1|8|0.5|Ocean waves from straight above"
  "nature-mist-pines|28903381|2|8|0.5|Mist drifting through tall pines"
  "nature-fog-forest|17428163|2|8|0.5|Fog hanging in a still forest"
  "nature-clouds|2865145|1|8|0.5|Clouds forming in a blue sky, time-lapse"
  "nature-rain|26621652|1|8|0.5|Slow rain ripples in a dark puddle"
  "nature-aurora|28889010|0|6.9|0.5|Real northern lights over the night sky, time-lapse"
  "nature-snow|19468012|2|8|0.5|Real snow falling against a black night"
  "nature-stars|25621510|1|8|0.5|The Milky Way turning above a forest, time-lapse"
  "nature-dunes|16905150|1|8|0.5|Wind lifting sand off dunes at sunrise"
  "nature-sun-rays|32790667|1|8|0.5|Sun rays reaching down through the sea"
  "nature-lava|17675069|2|8|0.5|A lava river from an Iceland eruption"
  "nature-wheat|30178060|1|8|0.5|Golden wheat swaying in the wind"
  "nature-waterfall|13636615|1|8|0.5|A waterfall in slow motion"
  "nature-misty-peaks|35573592|1|8|0.5|Mist rolling over mountain ridges"
)
TALL=0; [[ "$1" == "--tall" ]] && { TALL=1; shift; }
want="$1"
for row in "${CLIPS[@]}"; do
  name="${row%%|*}"; rest="${row#*|}"; id="${rest%%|*}"; rest="${rest#*|}"; ss="${rest%%|*}"; rest="${rest#*|}"; L="${rest%%|*}"; rest="${rest#*|}"; X="${rest%%|*}"
  [[ -n "$want" && "$want" != "$name" ]] && continue
  url=$(curl -sI -A "Mozilla/5.0" "https://www.pexels.com/download/video/$id/" | awk 'tolower($1)=="location:"{print $2}' | tr -d '\r')
  [[ -z "$url" ]] && { echo "no link for $name ($id)"; continue; }
  if (( TALL )); then
    W=720; H=1280; out="$name-tall"; crop="crop=720:1280:(iw-720)*${X}:0"
  else
    W=1280; H=720; out="$name"; crop="crop=1280:720"
  fi
  echo "== $out <- $url"
  ffmpeg -v error -y -ss "$ss" -t $((L+F)) -i "$url" -an \
    -filter_complex "[0:v]fps=24,scale=${W}:${H}:force_original_aspect_ratio=increase,${crop},setsar=1,format=yuv420p,split=3[a][b][c];\
[a]trim=start=${L}:end=$((L+F)),setpts=PTS-STARTPTS[tail];\
[b]trim=start=0:end=${F},setpts=PTS-STARTPTS[head];\
[c]trim=start=${F}:end=${L},setpts=PTS-STARTPTS[body];\
[tail][head]xfade=transition=fade:duration=${F}:offset=0[join];\
[join][body]concat=n=2:v=1[out]" \
    -map "[out]" -c:v libx264 -preset slow -crf 30 -maxrate 1800k -bufsize 3600k -profile:v high -pix_fmt yuv420p -movflags +faststart "$out.mp4"
  ffmpeg -v error -y -ss 0.5 -i "$out.mp4" -frames:v 1 -q:v 4 "$out.jpg"
  if (( TALL )); then
    ffmpeg -v error -y -ss $((ss+2)) -i "$url" -frames:v 1 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)*${X}:0" -q:v 5 "$name-still-tall.jpg"
  else
    ffmpeg -v error -y -ss $((ss+2)) -i "$url" -frames:v 1 -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080" -q:v 5 "$name-still.jpg"
  fi
  echo "   $(stat -f%z "$out.mp4") bytes, $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out.mp4") s"
done
