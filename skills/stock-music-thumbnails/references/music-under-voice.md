# Music under voice

## Targets to start from

| Delivery | Speech (integrated) | True peak | Bed under speech |
|---|---|---|---|
| Long tutorial | about -16 LUFS | under -1.5 dBTP | about 11 to 13 LU lower, steady |
| Short web video, setup video | about -14 LUFS | under -1 dBTP | about 10 to 12 LU lower |
| Social ad | about -14 to -18 LUFS (check the platform) | under -1 to -2 dBTP | louder bed is fine between lines |

Many streaming platforms turn loud uploads down toward a set level (YouTube's is widely
measured near -14 LUFS) and do not turn quiet ones up. So mixing very loud gains nothing and
mixing very quiet sounds weak. These are starting points; listen, then adjust.

## Steady level, measured

The bed's job is to be there and stay out of the way. A gain set by ear in one pass has come
out "nearly inaudible", then "too loud", on the same film. Measure instead:

```bash
# 1. measure the speech track
ffmpeg -i speech.wav -af ebur128=peak=true -f null - 2>&1 | tail -12

# 2. bring the bed to a fixed level, e.g. 12 LU under -16 = -28 LUFS
ffmpeg -i bed.wav -af loudnorm=I=-28:TP=-3:LRA=7 -ar 48000 bed-28.wav
```

`loudnorm` in one pass is approximate. For a precise level run it twice: first with
`print_format=json` to read `measured_I`, `measured_TP`, `measured_LRA`, `measured_thresh`,
then again passing those values with `linear=true`. `loudnorm` outputs 192 kHz unless you set
`-ar 48000`.

## Gentle ducking

Duck the bed only a few dB under speech, with slow release so it does not pump:

```bash
ffmpeg -i speech.wav -i bed-28.wav -filter_complex \
 "[1:a][0:a]sidechaincompress=threshold=0.03:ratio=3:attack=20:release=600[duck];\
  [0:a][duck]amix=inputs=2:normalize=0:duration=first[mix]" \
 -map "[mix]" -c:a pcm_s24le mix.wav
```

Then measure `mix.wav` and the final encode. If speech lost clarity, lower the bed; do not push
the ratio until it pumps.

## Loops and seams

- Build one continuous bed for the whole timeline. Restarting a compressed track at every
  chapter cut leaves gaps and jumps.
- Loop on a bar line where you can. Join loop copies with a short equal-power crossfade
  (`acrossfade=d=1.5:c1=qsin:c2=qsin`).
- Fade the bed in and out at the start and end (about 1 second). No dead air at transitions.

## Order of work

1. Assemble decoded speech (WAV) on the final timeline.
2. Build the bed to length, level it by measurement.
3. Duck, mix, encode audio once (AAC 192 to 320 kbps for the web master).
4. Measure the encoded file: integrated loudness, true peak, and loudness per chapter.
5. Listen to the whole film on speakers and on headphones.

`review-and-publish/scripts/check_media.py` reads loudness, peak and silence gaps from the
encoded file.
