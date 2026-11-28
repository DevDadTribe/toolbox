# Voice: text-to-speech, settings and checks

## Route

- Use the provider's **API or an authenticated integration** (official connector, CLI or SDK).
  Save the response audio straight into the project's media folder before any processing.
- Do not fall back to generating in a web page and recording its playback. If the API connection
  is missing, say so and do the other work.
- A request acknowledgement or a first streamed byte is not a finished take. Check: the call
  succeeded, the file type is right, the file is not empty, it decodes end to end.
- Keep the provider's request or history id when it returns one, so an uncertain job can be
  fetched again instead of paid for twice.

## Receipt, one per take

```json
{
  "script_sha256": "<hash of the approved script>",
  "line_ids": [1, 2, 3],
  "provider": "ElevenLabs",
  "voice_id": "<voice id>",
  "model": "<model id>",
  "settings": {"stability": 0.7, "similarity": 0.75, "style": 0, "speed": 1.0},
  "output_format": "mp3_44100_128",
  "request_id": "<if returned>",
  "file": "audio/narration-v1.mp3",
  "file_sha256": "<hash>",
  "duration_s": 182.4,
  "cost_seen": "<balance before and after>"
}
```

## Choosing the model and settings

- For prerecorded films start from the provider's current **quality** model, not its low-latency
  one. Read the provider's model list from your account (ElevenLabs: `GET /v1/models`) and write
  the chosen id down. A newer version number is not proof it suits your voice; test it.
- **Test a short sample first** with the brand names, the hardest words and one question-shaped
  line. Approve the sample, then make the full narration with the same settings.
- **Consistency setting:** loose settings drift on long reads. In one long tutorial, takes at a low
  stability (about 0.35) changed speaker partway; retakes at about 0.7 held. Treat those as
  starting points; slider names and ranges differ by provider and model.
- **Speed:** about 1.0 to 1.1 for tutorials. Change pace with the speed setting, not by
  time-stretching the file later.
- **Expressive reads:** if a read sounds flat, direct it. Use the model's supported tags sparingly
  (one per line at most), keep setups calm and save energy for the one line that earns it. Measure
  before and after: pitch range in semitones and loudness swing in dB should rise against the flat
  read. An "excited" style on every line reads as cheesy.

## Pronunciation

- Keep a **speech spelling** column in the script, apart from screen spelling: "Acme Bookings dot
  com", a respelled brand name, "A P I".
- Test the words a voice guesses wrong: brand names, acronyms, numbers and dates, and words with
  two readings ("record" as noun or verb, "live", "lead").
- Use the provider's pronunciation dictionary or phoneme tags where offered.
- Check by listening. Speech-to-text often matches a near spelling and hides the error.

## Sentence endings

The most common flaw is a statement that rises at the end like a question.

1. Rewrite the line to end on a clear verb or noun, with a full stop.
2. Try punctuation before tags: a full stop, or an exclamation mark for a warm close.
3. Louder is not better inflection. Volume and simple pitch shifts rarely fix a rising ending.
4. For one bad word, a pitch edit in Praat on that syllable can fix it without a new take.

## Timestamps and cutting

- Ask for timing with the audio (ElevenLabs has a with-timestamps call that returns character
  times; or run Whisper or faster-whisper for word times).
- **Cut on the measured sound, not on the provider's character times.** A line's last character
  time can include the pause after it (about half a second late), and after a splice a line's
  first character can sit 0.3 s after its first sound. Find each line's real first and last sound
  (10 ms windows, below about -50 dB is quiet), cut in the middle of the real pause, fade about
  12 ms each side.
- Never cut at a speech-to-text gap; cut at measured silence (`ffmpeg -af silencedetect`).
- Decode to PCM before trimming. Seeking inside an MP3 is not accurate enough for word edits.

## Changing one line

Re-read only that line, plus the lines that share its take, with the same voice, model and
settings. Pass the surrounding text as context where the provider supports it (ElevenLabs:
`previous_text`, `next_text`), so the read flows. Splice at the measured quiet point. Re-run the
acceptance gates on the joined track. Regenerate only the lip-sync take that holds the line.

## Acceptance gates (before any lip sync)

1. **Whole length.** Measure speech level in windows across the start, middle and end, not only
   the whole-file LUFS. A sustained drop of about 6 dB between comparable passages needs a look.
   `scripts/narration_windows.py` does this and lists the times.
2. **Same speaker throughout.** Listen to the whole take and every splice against the approved
   sample. A pitch screen is a warning sign, not proof of identity. Never pitch-shift a wrong
   voice into a pass; remake it with the right one.
3. **Clean joins.** Join at measured quiet points. Never fade the narrator during a transition;
   duck the music, not the voice.
4. **Final master too.** Run the same window check on the encoded final mix and compare with the
   source, to tell a synthesis fault from an assembly fault.
5. **Listen to all of it.** If no one has, write NOT VERIFIED and keep the review gate pending.

Real case: a provider file, before any edit, lost about 14 dB from its opening to its ending and
dropped in pitch after two minutes. The whole-file loudness looked fine. Only the window check
and a full listen caught it.
