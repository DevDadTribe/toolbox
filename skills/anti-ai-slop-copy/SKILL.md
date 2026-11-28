---
name: anti-ai-slop-copy
description: Keep everything you write from reading as machine-written. Covers a measured em-dash budget, the repairs that are banned because they are tells of their own, the long list of machine-writing patterns and what not to flag, and the verify-then-rewrite pattern that works where prompt instructions do not. Load before ANY writing or editing job, published or internal: landing pages, emails, help articles, ads, blog posts, product UI text, release notes, commit messages and replies to customers. Load it too before cleaning copy that is already live.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
  inspired_by: "blader/humanizer (MIT), hardikpandya/stop-slop (MIT), samber/cc-skills (MIT); ideas restated in our own words"
---

# Anti-AI-Slop Copy: The Baseline

This is the standing baseline for everything you write, not a one-off blog repair. It applies to
EVERY writing job, published or internal. It should fire any time the job is writing, not only on
customer-facing pages.

The reason internal writing counts: the tells are habits. A release record, a commit message and
a chat reply written with six em dashes per 500 words come from the same hand that writes the
landing page. Fix the habit once.

Everything here was measured on a real marketing site and its product copy: a blog, a public
changelog, about 30 prerendered pages, and the messages the product sends. No opinions, no
borrowed listicles. Where a number appears, it came from a count.

If you also have a voice or style guide for a surface (blog voice, SEO), that guide stays the
authority for voice. This skill is the authority for "does it read as if a machine wrote it,"
across every surface. For emails, pair it with `plain-email-copy`; for a voice to write in, see
`fable-voice`.

---

## 1. The one number

**Em dashes: a hard budget of 1 per 500 words of body copy.** It is the single dominant,
countable tell, and on the site we measured it was the one the copy was worst at.

| Corpus | Before | After |
|---|---:|---:|
| 65 published blog posts | 6.36 / 500w | **0.30** |
| a public changelog, 556 entries | 8.72 / 500w | **0.03** |
| the whole live site, 28 routes | 6.06 / 500w | **0.63** |

All three are measured on what a reader receives, not on the files that were edited. The site
figure came from a small script that fetches every prerendered route from production and counts
(§2 says what it must do).

A 1,500-word article gets three. A landing-page section usually gets zero.

**Fix by recasting the sentence.** A full stop, a comma, a colon, a semicolon, or two sentences.
Where the dash holds an aside, first ask whether the aside earns its place at all.

---

## 2. Five prohibitions

⛔ **Never character-swap an em dash to `" - "`.** A spaced hyphen is its own machine artifact and
a cheaper one to detect. Every automated pass must count `" - "` before and after and reject any
rise. A linter should report findings and mutate nothing, for exactly this reason.

⛔ **Never write a prohibition as one surface form.** `"it's not X, it's Y"` was banned from day
one and the near-identical `not just X, but Y` walked past it into **43 hits across 26 of 65
posts**. Enumerate every surface form the construction actually takes, then grep for each.

⛔⛔ **Never scope a sweep by FOLDER. Scope it by rendered surface.** A sweep of the landing
components folder and the pages folder was reported as "public pages clean" while the live site
served **1,612 em dashes at 6.06 per 500 words**. Page copy also lived in data files, helper
modules and component folders the sweep never opened, and one changelog data file alone held
**1,562**. That is a denominator error, the same class of mistake this whole skill exists to
catch. Measure the document a reader receives. Build a check that:

- fetches every prerendered route from production,
- strips comments, `<script>`, `<style>` and `<head>`,
- prints em dashes per 500 words for each route.

That is the acceptance test. Run it before you claim a surface is clean.

⛔ **A record has more than one text field.** A cleanup that lints a blog post's `content` and
never touches its `excerpt` leaves the dashes on every blog card and in every meta description.
On the site we measured, the excerpts still held **28** dashes across 25 of 65 posts after the
bodies were clean. Enumerate every field that reaches a reader.

⛔ **Never trust prompt text alone to enforce a style rule.** `seamless`, `leverage` and
`streamline` were banned by name in a generator's system prompt from the first day and still
reached **19 posts**. This matches the arXiv:2603.27006 result, and we reproduced it on our own
corpus. A rule you do not MEASURE is a rule you do not have.

---

## 3. The pattern that works: verify, then buy one rewrite

Three layers, in order. Only the second is reliable.

1. **Instruct.** The prompt says what not to do. Free, and it leaks.
2. **Measure the finished draft.** A linter counts what the draft actually contains and returns
   findings. This is the load-bearing layer.
3. **Buy one corrective rewrite.** Hand the findings back as a corrective instruction and
   regenerate once. Never loop; a second pass starts degrading the argument.

A shape that works for the linter module:

```
lintLongFormCopy(html)        → CopyFinding[]  (kind, count, examples)
summariseCopyFindings(f)      → "em-dash×7, not just×2"   (for a human approval card)
buildCopyRetryInstruction(f)  → the corrective prompt
stripHtmlForLint / countWordsForLint
EM_DASH_BUDGET_PER_500_WORDS = 1.0
```

⛔ Keep the long-form copy linter separate from any linter that already runs on live chat or bot
replies. A change made for articles should never reach a live customer conversation by accident.

**Wire it into every generator, not one.** On the codebase this came from, 19 of 22 functions
that wrote customer-visible copy (email drafts, message enhancers, reply suggestions and the
rest) had no anti-slop layer after the blog generator got one. Write the linter so any generator
can import it unchanged.

---

## 4. Not every em dash is prose

Measured, then deliberately preserved. Do not let a sweep eat these:

- **Table cells and loading placeholders where the bare `—` IS the value.** In a pricing
  comparison it means "not included"; deleting it empties the cell.
- **Verbatim customer testimonials.** Rewriting a quote puts words in a real person's mouth.
- **Attribution dashes.** `— Jane Doe, Founder` is correct typography.
- **`term — definition` reference rows.** On an API reference page these normalise to a uniform
  colon. Variety is a PROSE rule; a table wants uniformity.
- **Headings.** Only 5 of 963 dashes lived in 570 headings, so headings were locked
  byte-identical in every automated pass. The measurement is what justified the lock.

**Scope by who can SEE it, not by page name.** Read the real route guards. On the site we
measured, 117 dashes sat behind a signed-in client route and 363 in JSX comments; both were
correctly left alone, because no crawler and no visitor reaches them.

---

## 5. Cleaning copy that is already published

Use a COPY-EDIT pass on the live text, never a regenerate.

⛔ **Do not regenerate from the brief to clean a published page.** That produces a different
article, which is wrong for an indexed page with backlinks.

Four gates, any one of which keeps the live copy untouched:

| Gate | Rejects when |
|---|---|
| structural drift | a heading, link, image or table row changed |
| instance drop | em-dash INSTANCES did not fall |
| length band | outside −10% / +15% of the original |
| hyphen swap | `" - "` count rose |

Snapshot every original to a backup table (one row per post, readable only by the server) before
the first write, and keep the restore query next to it.

★★ **Rank and gate by INSTANCES, never by finding count.** Every em dash in an article collapses
into ONE density finding. Ranking by number of findings put a 434-word post with 8 stray words
above one carrying 40 dashes, and a gate of "fewer findings after than before" would have
REJECTED a 40 → 5 edit as "no improvement" and kept the live copy. Caught on the first dry run.

---

## 6. The receipts

★★ **Our own rule caused this, not the model.** The blog style guide used to read *"Occasional
spaced em-dashes are fine"* and the generator prompt banned only *"unspaced clusters."* The
spaced form is the tell. Result: **979 em dashes in 76,839 words.**

★★ **The control inverted the obvious answer.** A second population of the same product, the
messages it SENDS, ran **1.38** per 500 words when AI-written and **2.06** when human-written.
Same models. So "AI writes em dashes" is false. Always measure a second population before
blaming the model.

★ **Detectors are noise; do not write to beat them.** They have flagged the U.S. Constitution at
96% AI. Google does not penalise AI-assisted content; it penalises unhelpful, unoriginal,
scaled-for-ranking content. Write well because readers and search engines reward it; reading
human is the side effect.

---

## 7. The author of a rule is not exempt from it

The first draft of the private version of THIS file measured **5.29 em dashes per 500 words**,
five times the budget it was written to enforce. Recast, it came to 1.23, and the dashes that
remained were the literal glyph under discussion. The same thing happened to the written record
of the cleanup.

Writing the rule does not install the habit. Before you commit any prose, run the count on your
own draft:

```
f=<file>; w=$(wc -w <"$f"); d=$(grep -o '—' "$f" | wc -l)
python3 -c "print(f'{$d/($w/500):.2f} per 500w')"
```

Then read every remaining dash and justify it against §4. If you cannot, recast the sentence.

---

## 8. The pieces to build

| Piece | What it does |
|---|---|
| The linter | counts dashes, spaced hyphens, banned words and contrast forms in a finished draft; returns findings, changes nothing |
| Its tests | one case per finding kind, plus a draft that must pass clean |
| The copy-edit action | runs the §5 gates on published copy and writes only if all four pass |
| A backup table | the original of every edited record, with its restore query |
| A separate bot-reply linter | for live chat replies, never merged with the long-form one |
| The live-site check | the §2 acceptance test, run against production |
| Email copy: what TO do | the `plain-email-copy` skill, with its own checker |
| A voice to write in | the `fable-voice` skill |

Briefing the job before you write it is `brief-builder`; page and UI copy in context is
`web-design`.

---

## 9. A transform on published copy needs a gate that proves what it did NOT change

Counting the thing you removed says nothing about the strings you rewrote around it. A sweep of
a public changelog changed 1,529 live strings; reading all of them was not practical, and a wrong
edit to a historical release note is worse than the em dash it replaced.

The gate that made it safe, in one line: **strip every punctuation mark and all case from every
text field, and assert the remaining letters and digits are identical.** If that holds, no word
was added, removed or reordered, and the edit cannot have changed meaning. It is cheap, it is
total, and it turns an unreviewable edit into a reviewable one.

Its companions, all worth keeping:

- word count must fall by **exactly** the number of dashes removed, and by nothing else
- `" - "` count must not rise
- no new punctuation artifacts (`,,`, `::`, ` ,`, double spaces)
- no new lower-case sentence starts, brands and abbreviations excepted

**This is why a punctuation recast beats an LLM rewrite for a factual record.** An LLM pass over
1,529 strings cannot be gated this way, so nothing stops it quietly restating what a past release
did. Reserve the rewrite for copy whose job is persuasion, and use the recast for copy whose job
is to be true.

### Two traps that sweep hit

⛔⛔ **A dash inside a quoted label is a name.** The engine turned a CRM card named
`“Acme CRM — Messages”` into `"Acme CRM: Messages"`, pointing the reader at a card that does not
exist. Freeze any dash inside a nested quoted span before you transform anything. Same class as
rewriting a testimonial.

⛔⛔ **A character can be written as an escape.** Five dashes in the source were `—`,
invisible to a literal-character search. They were caught only because the arithmetic did not
close, and because an earlier check for the escape had errored in the shell and the error was
read as "none". Make the counts add up before you trust any of them.

---

## 10. A page can be over budget for a reason you must not fix

One reviews-heavy landing page measured **1.94 per 500 words** and could not go lower. All 16 of
its em dashes sat inside customer reviews from named people on Trustpilot, G2 and Facebook.
Across that page, the home page and the blog index, quoted reviews held **44 of the 52 dashes
the whole site had left**.

**Density is a diagnostic, not a target.** The instrument cannot tell copy you wrote from copy
you are quoting, so a human decides, and where the words are someone else's the number simply
stops being actionable. Forcing it is the worse outcome: an edited testimonial is a
misattribution, and that costs more than any style score.

Same shape, different owners: a competitor's published claim you are rebutting, a bare `—`
standing for "not applicable" in a table cell, the attribution dash in a signature, and a
product's literal UI name. Before reporting a page as failing, split its count into **ours** and
**theirs**, and report the two separately.

## 11. Scan every encoding, and never create a new one

A literal-character search of 30 files found **247** dashes and missed **23 written as escapes
(`—`, `&#8212;`) and 3 as `&mdash;` in the same files**. Search for the literal glyph, the
escape and the HTML entities every time.

⛔⛔ And do not add one. A first draft "fixed" a blog signature by turning `— Jane` into
`&mdash; Jane`: the identical glyph on screen, gone from every literal grep, score improved,
nothing changed for the reader. Caught on review. **An edit that only moves the character out of
your instrument's reach is not a fix, it is a lie to your own measurement.**

---

## 12. Tells harvested from two open-source skills

A research pass over 26 candidate writing skills found two with big adoption and real content:
blader/humanizer (MIT, built on Wikipedia's maintained "Signs of AI writing" list) and
hardikpandya/stop-slop (MIT). Their best ideas are restated below in our own words. Where an
idea conflicts with a measured rule above, the measured rule stands (§14 names what was refused).

### 12a. New tells to catch

**Drafting residue.** Sentences that record an earlier edit instead of informing the reader:

- *Rejected fake alternatives:* "A tempting approach would be X, but..." where no reader would
  try X. Cut the fake option and state the real constraint. One rejected option can be
  legitimate; several short unrelated rejections are the tell.
- *Objections nobody raised:* "This isn't mainly about...", "I'm not arguing that..." with no
  source for the objection anywhere in the text. Remove the unsupported defense. Keep an
  objection when the text names who raised it.

**Fake-candid openers.** "Honestly?", "Look,", "Here's the thing", "Real talk" as a staged pause
before an ordinary point. State the point. A mid-sentence "honestly" in casual copy is normal;
the tell is the standalone theatrical opener.

**Announcing survives a casual rewrite.** "One thing that bit me, so pay attention:" is still
"let's dive in" in a hoodie. Remove the announcement itself, not merely its formal tone. This is
the tell a humanizing rewrite tends to INTRODUCE, so check for it after any cleanup pass too.

**Fragment-row punchlines.** "No aesthetic prior. No nostalgia. The old rules were gone." One
short sentence lands. A row of them is manufactured drama. Same family: "[Noun]. That's it.
That's the [thing]."

★ **This binds HEADLINES too, and the headline is where it survives.** A headline split in two
for drama ("Talk to them. In the blue bubble.") is the same tell. Write the headline as one
plain claim a reader could repeat. *(In an eval run with this skill loaded, body copy came back
clean and 2 of 3 landing-page drafts still opened on a fragment headline. Re-run:
`evals/README.md`.)*

**Negative listing.** "Not a X. Not a Y. A Z." State Z. The reader does not need the runway.

**Formulaic sayings.** "X is the language of Y", "the currency of", "the architecture of", "X
becomes a trap". Replace the saying with the specific claim it gestures at.

**False agency.** Inanimate things doing people-verbs: "the data tells us" (someone read it and
concluded), "the decision emerged" (someone decided), "the market rewards" (buyers pay), "the
culture shifts" (people change behavior). Name the human. When no specific person fits, "you"
puts the reader in the seat.

**Narrator from a distance.** "People tend to...", "Nobody designed this." Put the reader in the
room: "you" beats "people". Sibling crutch: a Wh-opener ("What makes this hard is...") recast to
the named thing ("The constraint is...").

**Vague declaratives.** "The implications are significant", "the stakes are high", "the reasons
are structural". Importance announced without the thing. Replace with the specific implication,
or cut.

**Pull-quote check.** A line that sounds written to be screenshotted gets rewritten, and when
every paragraph ends on a punchy one-liner, vary the endings.

**Speculative gap-fill.** "Details are scarce, suggesting she keeps a low profile. She likely
grew up..." A missing fact gets a plausible guess dressed as inference. State what the source
does not show, or cut the sentence.

**The widened contrast family.** Banning two surface forms ("it's not X, it's Y", "not just X
but Y") is not enough, as §2 warns. The family runs to eleven or more: "The answer isn't X. It's
Y." / "It feels like X. It's actually Y." / "The question isn't X. It's Y." / "stops being X and
starts being Y" / "doesn't mean X, but actually Y" / "It wasn't X. It wasn't Y. It was Z." Grep
each. Default repair: state Y and drop the negation.

**Merged word list.** A marketing ban list skews to sales slop (seamless, leverage, streamline,
game-changer, supercharge, unlock, elevate). The Wikipedia AI-frequency set is largely disjoint:
delve, tapestry, testament, landscape (abstract), underscore (verb), interplay, pivotal, crucial,
fostering, showcase, garner, intricate, enduring, vibrant, quietly, "serves as / stands as"
(write "is"). Use both. Groups convict; one word alone does not (§13).

## 13. Calibration: what NOT to flag, and what to KEEP

The missing half of a ban list. Over-correction produces its own uncanny voice, and a sweep with
no keep list sterilizes the writer out of the copy. This section is what makes §12 safe to
apply.

Not proof by itself: polished grammar, formal words outside the lists, one "however", one em
dash (the tell is a dash inside salesy rhythm), one short sentence for emphasis, a deliberate
repeated opening ("She came. She saw. She conquered."), curly quotes (most editors auto-curl),
an unsourced claim (most of the web is unsourced). When unsure, require several patterns stacked
in the same passage before flagging.

Keep these; they carry the writer's voice:

- Specific odd details ("the lawyer who used to work upstairs from my dentist")
- Mixed feelings left unresolved ("mostly good, still bothers me, can't fully say why")
- Genuine asides, parentheticals, and self-corrections. Models rarely interrupt themselves.
- Era-bound slang and references
- Alternating sentence length. The AI cadence failure is even, mid-length sentences. A sweep
  that normalizes rhythm makes text MORE machine-like, not less.
- A deliberate first-person choice the writer can defend

⛔ Never rewrite a watched phrase inside a quotation, a title, a proper name, or an example that
discusses the phrase itself. Same class as §4's testimonial rule.

## 14. Verify-pass upgrades, and the imports we refused

Two additions to the §3 pattern:

- **Bidirectional factual diff.** After any rewrite, ask: did the edit ADD or DROP a fact, name,
  number, date, quote, citation, or ranking? Both directions are errors. The §9 gate catches
  removal on gated sweeps; silent ADDITION goes unchecked everywhere else unless you check it.
- **Engineered-copy carve-out.** A subject line, hook, or CTA that was deliberately engineered
  for open rate or curiosity is exempt from the naturalness rewrite. Cleaning up a designed
  subject line destroys the mechanism that makes it work. Mark it, keep it, lint the body around
  it. (Idea from samber/cc-skills substack-ghostwriting, MIT.)

Refused on purpose, so nobody re-imports them later:

- **humanizer's hard em-dash ban.** The §1 measured budget stands. A zero-dash text is its own
  signature, and human-written messages measured MORE dashes than AI-written ones (§6).
- **stop-slop's kill-ALL-adverbs and no-Wh-openers absolutes.** Same over-correction failure;
  its own example copy breaks its own rules.
- **stop-slop's 35/50 five-question scoring rubric.** Vibes with a threshold. §3's measured lint
  is the stronger instrument; keep it.
