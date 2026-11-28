---
name: brief-builder
description: Turn the user's description into a working brief BEFORE building anything creative - a page, hero, UI screen, video, ad, graphic, deck, email, newsletter, blog post or marketing copy. The brief keeps the user's exact words, names the skills to load, and writes "make it great" as checks the work must pass. The agent shows five lines of it, builds straight away, then grades the result against the brief before showing anything. Use first on any design, video or writing job, and whenever someone says "write yourself a prompt", "brief", "prompt optimizer", "make this spectacular" or asks why an output missed what they described.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Brief builder: write the prompt to yourself, then build

People describe what they want in their own words, often spoken. Those words are the best record
of intent you have, and they are a poor build spec: no sizes, no checks, no list of what to avoid.
An agent that builds straight from them guesses, and the user pays for every guess in correction
rounds.

The fix is not nicer wording. It is turning the description into a brief with **checks the work
must pass**, drawn from your skills and from every correction the user already made.

## When to use it

Every job that makes something people will look at or read: pages, screens, videos, decks, ads,
graphics, emails, newsletters, blog posts, help articles, marketing copy.

Skip it for a one-line change the user spelled out exactly ("change the button to say Start
trial"), and for code, data and deploy work.

## The flow: build right away, do not wait for an OK

1. **Load the kit first.** The design, motion, video or writing skills that fit the job, and any
   checks file the project keeps (for example `checks.md` beside the design guide). The brief is
   built from these, so they come first.
2. **Write the brief** in the shape below. Save it as `brief.md` beside the work, so a later fix
   reads it.
3. **Show five lines, then build at once.** Line 1 says which skills loaded. Then: the goal, the
   one action, the look, and the two checks most likely to fail. Do not ask for an OK. The user
   corrects in the next message if the read is wrong.
4. **Build against the brief.**
5. **Grade before you show.** Walk every check against the real output: the rendered page at phone
   and desktop width, real frames, or the measured draft. Fix each miss, then grade again. In the
   reply, say what passed in one line, and name any check you could not run.
6. **When the user corrects the output,** add the fix to the project's checks file and to the
   saved brief in the same turn. The next brief inherits it. This is what makes the work better
   over time.

## The brief

Keep it short. Every line must be something a reviewer could check, not a mood.

```
# Brief: <thing>, <date>
Ask (their words, verbatim): "<the description, trimmed only of filler>"
Keep word for word: <phrases, names, numbers, offers they said that must appear unchanged>
Goal: <what this is for, one sentence>. Who sees it: <audience, where they meet it>.
One action: <the single thing the viewer or reader should do next>
Skills: <each skill, in load order>
Format: <sizes, length, aspect, platform, file type>
Look: <brand, design tokens, references by file or URL>
Facts to read from source: <every price, plan, limit or feature claim, and the file it comes from>
Great means (checks):
- <visible, testable target, e.g. "headline readable at 375 px with no wrap past 3 lines">
- <one per check in the project's checks file that applies>
- <one per past correction that applies>
Never: <the project's don'ts and past corrections that apply, one per line>
Open questions I decided myself: <each guess, with the choice made, so the user can overrule it>
```

### How to fill it well

- **Their words are the spec.** Quote them. Never "improve" a phrase they chose, a number they
  gave or an offer they named. Put those under "Keep word for word".
- **Read between the lines, then write it down.** If they say "like the homepage", the brief names
  the homepage look and its tokens. A guess left unwritten cannot be checked or overruled.
- **Every claim gets a source.** Prices, trials, plan limits and features come from the code or the
  pricing page, never from memory.
- **Checks, not adjectives.** "Make it pop" is not a check. "One accent colour, title 76 px, one
  focal point per frame" is.
- **Pull in past corrections.** Scan the checks file for anything this job touches and copy it in.
  That list is the project's memory; the brief is where it gets used.
- **Decide small open questions yourself** and list them. Only stop to ask when a wrong guess would
  waste the whole build (for example, which of two products the page sells).

### Extra lines by kind of job

| Job | Add to the brief |
|---|---|
| Page, hero, screen | design tokens; widths to check (1440, 1024, 768, 375); the one motion moment; light and dark |
| Video, ad film | runtime; aspect and sizes; frame 0 (the thumbnail); voice and music; captions; loudness target |
| Deck | slide count; one idea per slide; the takeaway slide |
| Email, newsletter | reading grade target; the one small verb; subject and preheader |
| Blog, help, marketing copy | reader and search intent; reading grade; banned phrases |

## Example

The ask: "Refresh the hero on the developers page, it feels flat, make it feel like the homepage."

```
# Brief: /developers hero refresh, 2026-11-28
Ask (their words, verbatim): "Refresh the hero on the developers page, it feels flat, make it feel like the homepage."
Keep word for word: the current h1 and button labels (they did not ask to change copy)
Goal: developers who land from ads see a hero as finished as the homepage.
One action: press "Get a test key".
Skills: brief-builder, web-design, motion-design, ambient-effects
Format: the existing React page and its stylesheet
Look: homepage light look; homepage hero sizing
Facts to read from source: plan names and API limits from the pricing file
Great means (checks):
- header bottom clears the eyebrow at 1440, 1024, 768 and 375
- one play-once motion moment, off under reduced motion
- no sideways scroll at 375; 0 console errors
Never: blurred glow orbs; a number that does not trace to a source
Open questions I decided myself: kept the copy, changed only layout, motion and background
```
