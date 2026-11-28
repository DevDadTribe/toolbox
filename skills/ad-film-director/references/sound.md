# Sound: voice, foley, music, master

Order matters. Voice first, then foley, then music, then one master.

## 1. Voice

- Make the narrator from the APPROVED script text at send time, with word timestamps (for
  example through the ElevenLabs API). One voice per film. Ask for the read in plain words and
  sparse tags ("confident, playful on the setups, one dry line at the end"). A flat "dry,
  unhurried" direction reads as monotone; measure pitch range and loudness swing against a read
  you liked.
- Hard names go in `say_as`, written the way they sound.
- Finish the voice alone before music: 80 Hz low cut, about 3:1 compression, limiter at -1.5 dB.
  No noise gate on a cloned voice.
- A video model's own voices sound thin. If you use one: low shelf +3 dB at 120 Hz and gentle
  compression.
- Read every spoken take with a local speech-to-text model (faster-whisper is free) in the FULL
  mix, not dry. A soft "f" can read as "p" under music, and a voice changer keeps the wrong
  sound. To fix a word, swap the word and its neighbour as one piece.
- Cut phrases only at the measured quietest point between them (refuse any cut louder than about
  -55 dB). Word-alignment end times end before the sound does, so a cut there clips the word.

## 2. Foley and effects

- Buy spectacle clips silent and build the sound: one sound per visible hit, splash, door,
  engine. Use effects you have the right to use, and keep their licence notes with the project.
- Pin each sound to the frame of the picture event, relative to the shot start. Land it 2 to 3
  frames before the picture.
- Room tone under every shot so cuts do not drop to digital silence.
- No long tone under a voice. Measure each effect first (`ffmpeg -i fx.wav -af volumedetect -f
  null -`), trim it short, keep supporting effects quiet, and duck every effect under the voice.

## 3. Music

- Never a stock bed nobody chose. Under comedy the default is room tone, foley and one end sting,
  or a track the person picks.
- For a custom track, write a brief from the cut: tempo, feel, where the hit lands, the button
  sting. Make it with a music model you have rights to use (state the cost, get a yes) or use a
  licensed track.
- Find the beats and put cuts on them. Whole-frame hits at most three in the ad.
- Duck music under the narrator: sidechain, about 8 dB, attack 5 ms, release 300 ms.
- Deliver two versions: with music and without.

## 4. Mix and master

- Levels before the master: voice peaks about -6 dB, foley -12 to -8, music bed -20 to -16 under
  speech and up to -10 in gaps.
- Master with two passes, never one. A one-pass loudnorm can miss the target by more than 1 LU.

```bash
python3 -I scripts/master_audio.py mix.wav master.wav --lufs -14 --tp -1.0
```

  It reads the result back and fails outside 0.5 LU. Pick the target from the platform's current
  spec: -14 LUFS / -1 dBTP is a common web and YouTube master; -18 LUFS / -2 dBTP is a safer
  master for a paid social ad the platform may process again.
- Mux with `-c:v copy` so the picture is not encoded again. Then run `qa.md`.
- Measure the render's audio offset once with a flash-and-click test clip. Some render chains put
  the audio a few tens of milliseconds late; trim it in the master and measure again after any
  upgrade.
