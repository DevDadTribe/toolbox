# Encode checks

## The checker

`scripts/check_media.py` runs ffprobe and one full ffmpeg decode, then prints PASS, FAIL or
INFO per check. Exit 0 all pass, 1 a check failed, 2 the file or tools could not be read.

```bash
python3 -I scripts/check_media.py master.mp4 --help
python3 -I scripts/check_media.py master.mp4 \
  --expect-size 1920x1080 --expect-fps 30 --expect-vcodec h264 --expect-acodec aac \
  --max-mb 2000 --lufs -16 --lufs-tol 1 --max-tp -1.5 --max-silence 4 \
  --json versions/v3/encode-receipt.json
```

It reads: size, sha256, duration, codec, profile, pixel format, frame size, frame rate, frame
count, HDR transfer tag, audio codec and channels, decode errors, integrated loudness,
loudness range, true peak, black stretches and silent stretches. Black that touches the first
or last second is reported as INFO (fades). Black in the middle fails.

Tested on generated clips: a clean clip passes; a clip with 2 seconds of black in the middle
and 4.5 seconds of silence fails both; a corrupted transport stream fails the decode check; a
served copy with a different hash fails the read-back.

## Targets to start from

| Check | Web master | Notes |
|---|---|---|
| Video codec | H.264 (High), yuv420p | plays almost everywhere; check the host's list |
| Frame rate | constant, the timeline's rate | variable rate screen captures should be converted earlier |
| Audio | AAC, 48 kHz, stereo | |
| Speech loudness | -14 to -16 LUFS integrated | tutorials about -16; short web videos about -14 |
| True peak | under -1 dBTP | about -1.5 dBTP leaves room for lossy re-encoding |
| Black frames | none in the middle | a black gap often means a missing clip or a render cut |
| Silence | no gap longer than a few seconds | a long gap often means a lost audio segment |
| File size | under the destination's limit | check the destination's own limit page |

Then the checks no script can do:

- Loudness per chapter, so no section jumps. Run the checker on chapter cuts, or use
  `ffmpeg -af ebur128` and read the momentary trace.
- The same voice from start to end, with no slow drop in level. An integrated number can pass
  while one stretch fades; compare the start, middle and end.
- HDR: if the file is tagged HDR, check it on a normal screen too. If it should not be HDR,
  the transfer should be unset or `bt709`.
- Look at a 100% crop of a fast-motion frame. Blocking means the bitrate is too low or the
  source was small.
- Listen to the whole film once on speakers and once on headphones.

## Manual commands, if you want them

```bash
ffprobe -v error -show_format -show_streams -print_format json master.mp4
ffmpeg -v error -i master.mp4 -f null -                  # decode errors only
ffmpeg -i master.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -12
ffmpeg -i master.mp4 -vf blackdetect=d=0.5:pix_th=0.10 -an -f null - 2>&1 | grep black_
ffmpeg -i master.mp4 -af silencedetect=n=-50dB:d=2 -vn -f null - 2>&1 | grep silence_
shasum -a 256 master.mp4
```
