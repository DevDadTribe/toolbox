# Script rules

The script is the spec for the voice, the captions, the shot list and the chapter map. Every
later step reads from it, so mistakes here get copied four times.

## Shape

1. **Opening, one or two sentences: the outcome.** "In three minutes you'll connect your calendar
   to Acme Bookings and take your first booking." Not "Hi, I'm Sam from Acme."
2. **Short section intros at real changes of task.** "Next, you'll share your booking link." Use
   the presenter (if there is one) for these, then go back to the product.
3. **Steps, one action per sentence.** Where it is, what to do, what happens.
   "Open Settings, then Calendars. Click Connect Google. A green Connected badge shows up."
4. **Close on the result and one next step.** "That's it: your next booking lands on your own
   calendar. Next up, the video on reminders."

## Words

- **Name each control exactly as it reads on screen**, with its capital letters. If the button
  says "Connect Google", the voice says "Connect Google", not "the Google button".
- **Use the product's own names for things.** If the app calls it "typing indicators", never say
  "typing dots".
- **Keep speech spelling apart from screen spelling.** A text-to-speech voice may need
  "Acme Bookings dot com" or a phonetic hint for a brand name. Keep two columns in the script:
  what the voice reads, what the captions and cards show. Captions use screen spelling.
- **Short sentences.** One idea each. A voice reads long sentences flat, and long caption cues
  get split mid-thought.
- **Declarative endings.** A sentence that sounds like a question at the end ("you can share
  it?") is the most common text-to-speech flaw. Write a full stop and a clear verb.
- **No hype words, no filler.** Run the script through `anti-ai-slop-copy`. Keep em dashes rare.
- **Claims must be true today.** Every number, limit and "works with" in the script needs a
  source in the product or its docs. If the person you make it for dictated a claim that no
  page backs up, keep it in the script, mark it in the brief, and let them decide. Do not drop it
  silently and do not make up a source.
- **Read the code or the live screen before narrating behaviour.** Help articles go stale. If the
  script says "this runs every morning", check whether it runs on weekdays only.

## Never in a script

- "Beta", "pilot", "coming soon", "labelled", "soon you'll be able to". Cut the feature.
- A feature that does not work today, even if it is on the roadmap.
- Real customer names, real phone numbers, real emails.
- A promise the product does not keep ("instantly", "always", "never fails") unless it is
  measured.
- A competitor's name used as the hero's prop or the punchline, unless that was approved.

## Pacing

- Plan about 130 to 160 spoken words a minute for a tutorial; ads run faster.
- Leave room for the picture. A click needs about a second to read on screen before the voice
  moves on. Write a beat (a short pause) after each result.
- For a long tutorial, also write a chapter list next to the script: chapter title, the settings
  it covers, the first spoken words. The `captions-and-chapters` skill turns it into timestamps
  after the edit.

## Script file layout

```
# Acme Bookings: connect your calendar (v1)

| # | Voice reads | Screen spelling | Shot id |
|---|-------------|-----------------|---------|
| 1 | In three minutes you'll connect your calendar and take your first booking. | (same) | S01 |
| 2 | Open Settings, then Calendars. | Settings > Calendars | S02 |
| 3 | Click Connect Google. A green Connected badge shows up. | Connect Google | S03 |
```

Hash the approved script (sha256) and write the hash into the manifest. When a paid take is made,
its receipt names the same hash. A take whose hash does not match the approved script is a take
from a draft.
