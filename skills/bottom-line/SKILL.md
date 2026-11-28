---
name: bottom-line
description: Rewrite the last long answer as a short decision brief — where we are, what the user must decide, what happens next, what is not verified. Use when the user types /bottom-line after an audit, a plan, an inspection, or an implementation report.
disable-model-invocation: true
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Bottom Line — Turn A Wall Of Text Into A Decision

The user just read a long answer. They could not find their next move in it. Fix that.

## What to do

Take **your own last message**. Rewrite it. Do not run any tool. Do not look at any new file.
Do not find new problems. Everything you write must already be in that message.

Write in ASD-STE100 Simplified Technical English: plain words, active voice, one idea per
sentence.

## The exact shape

**Where we are** — 1 or 2 sentences. What is done. Does it work, yes or no.

**Your decision** — the one thing the user must choose. 2 options, no more. One line each.
Say which one you would pick, and why, in one line. If nothing is waiting on them, write:
`None — nothing is waiting on you.`

**Next steps** — a numbered list. One action per step. Mark each step `(you)` or `(me)`.
Put every path and every command exactly as it must be typed, in a code block.

**Not verified** — what you did not check, in plain words. Use the words NOT VERIFIED.
If you checked everything, write `Nothing.`

## Hard rules

- 15 lines or fewer, not counting code blocks.
- No new analysis. No new warnings. No new options.
- Never make a failure sound smaller than it is.
- Never add doubt to something you did verify.
- If the long answer had no decision and no next step, say that in one line and stop.

---

*`bottom-line` from [DevDad's Toolbox](https://github.com/DevDadTribe/toolbox). AGPL-3.0-or-later (c) 2026 DevTribe Labs.*
