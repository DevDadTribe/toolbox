# Picking Shorts from a long video

Adapted from claude-shorts (Daniel Agrici, MIT, `scripts/LICENSE-claude-shorts`). Rewritten in plain words.

Score every candidate stretch of the transcript on five things, each 0 to 100. Then:

`score = hook*0.30 + stands_alone*0.25 + feeling*0.20 + value*0.15 + ending*0.10`

Skip anything under 60.

## 1. Hook, the first 3 seconds (30%)

| Opening | Score |
|---|---|
| Bold or against the grain ("You don't need a studio to make this") | 80-100 |
| Open question the viewer needs answered | 75-95 |
| A promise of a method ("Here's the exact setup I use") | 70-90 |
| Something odd on screen or said | 70-90 |
| Starts in the middle of action, with energy | 60-80 |
| "So today I want to talk about..." | 10-40 |

Add 5 to 10 each for a specific number, a name people know (a big brand, a competitor), or "I tested / I built".

## 2. Stands alone (25%)

A stranger must follow it with no context. A full little story scores 85+. "As I said earlier", a "he" or "it" with no name, or an ending cut mid-sentence scores under 40.

## 3. Feeling (20%)

A strong opinion, a surprise, a real laugh or an honest failure scores 70+. A flat list of facts scores under 30.

## 4. Value per second (15%)

Exact steps or a real number score 80+. "Be consistent" scores under 30. Take points off when more than a third of it is filler or repeats.

## 5. Ending (10%)

A punchline, a reveal or a clear next step scores 75+. Fading into the next topic scores about 50. Cut off mid-thought scores under 30.

## How many and how long

- 8 to 12 candidates from a 30 to 60 minute video; show the person the top ones with their scores, never render all.
- 20 to 55 seconds each (Shorts allow up to 3 minutes; keep them short unless the story needs it).
- Spread them out: different topics, at least 2 minutes apart in the source.
- Snap every start and end to word and sentence edges: `scripts/snap_boundaries.py`.
- Vertical crop that follows the face (or the mouse on a screen recording): `scripts/compute_reframe.py`.

## On-screen hook line

Two short lines over the first seconds: 4 to 8 words, then 3 to 6 words. They add to what is said; they never repeat the first spoken words. Run them through `anti-ai-slop-copy` first.
