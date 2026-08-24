---
name: grilling
description: Interview the user before building — map the work as a decision tree, ask numbered question rounds each with a recommended answer, until nothing is silently assumed. Use BEFORE planning any non-trivial implementation (new feature, migration, multi-file build) with open decisions, or on any "grill"/"stress-test" request. Never for quick fixes, plain questions, or live incidents.
metadata:
  source: https://github.com/mattpocock/skills (skills/productivity/grilling)
  license: MIT
  pinned: "2026-08-22 — upstream commit 5b15a47f2d. This copy is an adaptation, not a mirror: same method, rewritten for a plain-English, 2-3-options style. Re-diff upstream before updating."
  adapted_by: "DevTribe Labs, MIT. https://github.com/DevTribeLabs/devtribe-skills"
---

# Grilling — Interview Before You Build

*(Adapted from `mattpocock/skills` `grilling`. Upstream licence and copyright: THIRD_PARTY_NOTICES.md.)*

By the end, every decision in the plan is either a **measured fact** or a **choice the user
made**. Nothing silently assumed.

## When this fires

- **On its own** — you are about to plan or build something non-trivial (new feature, schema
  change, multi-file implementation) and open decisions remain.
- **Typed** — the user says `grill` / `/grill`, on any topic, code or not.
- **Never** — quick fixes, plain questions, live incidents. Big changes are easy to tell from
  small ones; when genuinely unsure, ask one line: "Worth a grill round first?"
- **"skip the grilling"** ends the session instantly — go straight to the normal plan.

## The method

Map the work as a **design tree**: every decision branches into the decisions that hang off it.

Work in **rounds**. The **frontier** is every question whose prerequisites are already settled —
askable NOW without guessing at answers not yet given. Ask the frontier in one round, capped at
**5 questions, most load-bearing first** (the rest join the next round). Number each question
and give a recommended answer:

```
❓ **Q1** - **<short title>**: <the question, in plain words, with 2-3 choices spelled out>

➡️ <your recommended answer + why, one or two lines>
```

Then **stop and wait**. Never answer your own round. Answers reshape the tree — settled
decisions push the frontier outward. Recompute and ask the next round. A question that depends
on an answer still open in this round belongs to a LATER round.

Write every question in plain English: short words, 2-3 options, never a survey. (The ELI5
output style in this pack asks for the same thing.)

## Facts vs decisions

**Facts are your job — never the user's.** A frontier question that needs a fact (codebase,
database, vendor docs): measure it first, then ask the sharpened question. Look it up yourself
first; **one helper agent max**, and the helper runs the **same model as the session** — never
delegate down to a cheaper model. More helpers only if the user asks.

Interviewing does not parallelise. A second helper answering a question the first already
settled is how a 4-question round becomes a 60-agent sweep.

**Decisions are the user's.** Put each one to them and wait.

## Ending

The session is done when the frontier is empty. Then:

1. For real build work, write the settled decisions into the project's plan file (for example
   `docs/plans/<YYYY-MM-DD>-<slug>.md`) — decisions must survive a context reset and reach the
   next session.
2. Present the implementation plan, built FROM the answers.
3. A finished grill is shared understanding, **not permission** — do not build until the user
   approves the plan.

---

*`grilling` from [DevTribe Skills](https://github.com/DevTribeLabs/devtribe-skills), adapted from [mattpocock/skills](https://github.com/mattpocock/skills). MIT. Upstream notice in `THIRD_PARTY_NOTICES.md`.*
