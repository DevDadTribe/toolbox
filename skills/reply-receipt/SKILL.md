---
name: reply-receipt
description: End every substantive work reply with a short recap (where we are, your decision, next steps, not verified) and a receipt that says whether it is safe to compact or clear the chat. Use on every reply that reports work, a decision, a cost or a next step, without waiting to be asked for a recap.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Reply receipt

The user should see the result without reading your working notes. They should also know, at a
glance, whether they can compact or clear the chat without losing anything.

Fifteen lines or fewer, then the receipt. Plain words. One idea per sentence.

## The recap

**Where we are**: one or two sentences. What is done. Does it work, yes or no.

**Your decision**: the one choice waiting on the user, two options at most, and which one you
would pick. If nothing is waiting, write `None. Nothing is waiting on you.`

**Next steps**: a numbered list. One action per step. Mark each step `(you)` or `(me)`.

**Not verified**: what was not checked. Use the words NOT VERIFIED. If everything was checked,
write `Nothing.`

## The receipt

End with this block and nothing after it:

```text
Safe to compact: YES / NO
- Saved: <what is on disk, committed or pushed, or exactly what is not saved>
- Record: <path to the notes or plan file, or none needed>
- Next: <one resume step, or nothing pending>
```

- Use `NO` when a file is unsaved, a commit is not pushed, a deploy is half done, or a job is
  still running. Add a line `- NOT saved: <what>` only on a NO.
- Use `YES` only when the durable record is written and nothing required is still open.
- "Durable" means it survives the chat: files on disk, commits, pull requests, a notes file.
  Something that lives only in this conversation is not saved.

## When to skip it

Skip the recap and receipt for a one-line answer to a plain question, or for small talk. Use it
whenever the reply reports work done, a decision, money spent or a next step.

---

*`reply-receipt` from [DevDad's Toolbox](https://github.com/DevDadTribe/toolbox). AGPL-3.0-or-later (c) 2026 DevTribe Labs.*
