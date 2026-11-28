---
name: plain-email-copy
description: Write emails a busy person reads and acts on - founder notes, welcome and onboarding emails, trial check-ins, nurture and drip steps, win-backs, cancel and cart follow-ups, launch emails and other marketing email. Built from a measured close read of ClickFunnels' public new-user emails (grade 5, one small verb per email, the same first step until it is done, a spoken voice, bold lines that tell the whole email), with 30 checked patterns shown on an example product and a script that measures every draft against targets. Load it with anti-ai-slop-copy before you draft, edit or review any email to customers or leads, or any file that holds email copy; this skill says what to do, that one says what never to do.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Plain Email Copy: one email, one small verb, a voice that talks

ClickFunnels' new-user emails read at a fifth-grade level, and the reading level is only part of
it. The style and the way they are written do as much work. This skill is a close read of those
words, turned into rules, patterns and numbers you can check a draft against.

This file says what TO do. `anti-ai-slop-copy` says what never to do, and it wins any clash
(section 5 shows the clashes). Every number here came from `scripts/email_measure.py` on real
emails. The references hold the evidence:

| File | What it holds |
|---|---|
| `references/voice.md` | the close read of the words: ten counted habits, four independent lenses, the 30-pattern phrasebook shown on an example product, the rules a real send must keep |
| `references/moves.md` | 42 persuasion moves with a verdict each: 22 keep, 18 keep the move but change the words, 2 drop |
| `references/study.md` | every email measured, and what one audited SaaS sequence did on each day |
| `references/format.md` | how the emails look: type size, links, signature, pictures |
| `targets.json` | the measured bounds the checker enforces |

The examples use an invented product, **Acme Bookings**, a scheduling app: the first step is
"connect your calendar", the second is "share your booking link", and the first success is a
booking landing on the reader's own calendar. Swap in your own product, steps and numbers.

**What an audit with this method found first:** a SaaS founder welcome already read at grade 4
to 5, as plain as ClickFunnels. The gap was not the words. It was focus: ClickFunnels asks for
one click, that welcome asked for nine, and its signature card added fourteen more. So section 1
comes before the numbers.

---

## 1. One email, one small verb

1. **Pick the one thing the reader must do next, and make it a small verb.** ClickFunnels
   commands "watch" 20 times and never once commands "build" (21 uses, all in the reader's own
   tomorrow). For Acme Bookings: "connect", "copy your link", "open the guide". Never "set up
   your account" or "launch your booking page" as the order.
2. **Ask for the same first step until it is done.** Day 1 asks for the same video as day 0,
   from the other founder, with new reasons. It does not start step two while step one is undone.
   On day 2 the push turns to the help door: "stuck on something?", ask within 24 hours. So the
   pattern is the step twice, then help to finish it (whether a reader who watched gets day 2 is
   not known yet).
3. **Stop the push the moment the step is done.** A reminder for a step the reader already did
   tells them nobody is watching. Each step needs a stop rule in code (a connected-calendar row,
   a first booking), not only a delay.
4. **A second offer lives only in the P.P.S.** ClickFunnels puts its free onboarding call there.
5. **Everything else goes to one place.** Six help guides do not belong in the email. Link the one
   guide for this step, or one page that holds the rest.
6. **Say early why you will keep emailing.** One plain sentence in the first email: these emails
   exist to keep the reader from stalling, and each one points at one next step. Every later
   reminder then reads as help, not nagging. The claim must stay true: no billing or upgrade line
   inside the sequence.

---

## 2. The numbers

Run the checker on every draft. Fix each FAIL before anyone sees the email.

```
python3 scripts/email_measure.py draft.txt --check targets.json
```

| What we count | Target | ClickFunnels day 0 / day 1 / day 2 |
|---|---|---|
| Reading grade (Flesch-Kincaid) | 6 or lower | 5.4 / 5.2 / 5.8 |
| Words per sentence, average | 14 or fewer | 12.6 / 12.6 / 13.7 |
| Middle sentence length | 12 words or fewer | 10 / 11 / 14 |
| Sentences over 20 words | 1 in 5 or fewer | 20% / 13% / 25% |
| Longest sentence | 40 words (a list of short steps) | 38 / 32 / 33 |
| Sentences per paragraph, average | 2 or fewer | 1.5 / 1.6 / 2.1 |
| Biggest paragraph | 5 sentences and 60 words | 4 and 51 / 5 and 58 / 4 and 60 |
| Long words (3+ syllables) | 9% or fewer | 6.8% / 6.9% / 8.0% |
| Acronyms (DNS, CRM, API) per 100 words | 0.5 or fewer | 0.0 / 0.1 / 1.0 |
| "You" words for each "we/I" word | 1.3 or more | 1.8 / 1.6 / 1.5 |
| Different things to click | 3 or fewer | 3 / 1 / 6 |
| Em dashes per 500 words (a "— Sam" sign-off is free) | 1 or fewer | 0 / 0 / 0 |
| Exclamation marks | 2 or fewer | 1 / 0 / 8 |
| Subject length | 50 characters or fewer | 50 / 24 / 37 |
| Subject opens with the sender's own name | never | never |

**Day 2 fails 8 targets, and the targets stay.** It is a help email: five numbered ways to get
help plus a four-line recap. With the list taken out, its prose reads grade 4.6 with a middle
sentence of 11, the same voice as days 0 and 1. So the list explains the sentence and click
counts: a help email may name more than 3 doors, as long as one door comes first and a person
answers it. The other fails are their tells, not new limits: 8 exclamation marks, "AI" as the
only acronym, and the spaced hyphens in its bullets. Paragraphs did get fuller (2.1 sentences);
two of three emails meet 2.0, so the target holds.

**Short words, not short emails.** ClickFunnels' emails run 644 and 766 words and still read at
grade 5. Length is fine when every paragraph pushes the same one step.

**The grade is blind to short jargon.** Internal notes full of ids, numbers and acronyms score
grade 8 because those are short words. That is why acronyms have their own line. In the 40-email
audit in `references/study.md`, the median email carried 1.75 acronyms per 100 words (AI, CRM,
ID); ClickFunnels carries 0.05.

**What a real audit looked like:** 40 emails a SaaS product sent new and trialing customers in
their first 30 days. 0 of 40 passed everything. 20 read above grade 6, 26 carried more than one
em dash per 500 words (median 7), 30 carried too much jargon, 12 subjects opened with the
founder's own name. Expect your first run to look like that.

---

## 3. The voice: how to word it

Each habit was counted in both emails (`references/voice.md` has the counts). Each comes with
the shape of an example sentence; the full checked examples are in voice.md section C.

**3a. Write talk, not text.** One in four sentences opens on So, But, And or Because, and 28 of 66
paragraphs open on a glue word that only means something next to the paragraph before. Every
line pulls the reader to the next. Contractions: 5 or 6 per 100 words.

**3b. One-sentence paragraphs, and a short line after every long one.** The longest sentences
(38, 37, 32 words) are each followed by a line of three to five words. The close halves itself:
22, 37, 17, 8, 3 words, then the name.

**3c. Quote the reader's own excuse, then answer it in one line.** "You might be thinking, 'I'll
hand this to someone next week.' Fair. Hand it to them today instead." Take the excuses from real
tickets, chats and cancel reasons, never from imagination. One or two per email.

**3d. Pardon first, then But.** "If this week got away from you, that is fine. But connecting your
calendar takes <your measured number> minutes, so do it today." Permission granted and withdrawn
in one breath: no shame, no release. One pair per email; two reads as a script.

**3e. Say "I want you to", never "you must".** Six times on day 1. The push is grammatically a
wish the writer holds for the reader. The sender's own verbs are escort verbs: walk you through,
point you back, help. Never sell, teach, show, offer.

**3f. Name the stall before it happens, in small soft verbs.** The bad outcome is never fail,
quit or lose. It is: the week gets busy, the calendar never gets connected, the booking link
never gets shared, the trial ends with nothing booked. Attach these to other accounts or to the
branch not taken, never to the reader's present.

**3g. Two futures, two numbers, both about the reader's calendar.** A hopeful 48 hours and a
feared two weeks, the same both days; no countdown, no expiring offer. Yours needs measured
numbers: how fast accounts that connect in two days get their first booking, and how the rest
drift. The good path is five crisp sentences; the bad path is one tumbling sentence.

**3h. Use exact numbers for success and soft round time for drift.** 20 minutes, 1.5x, 48 hours
on the good side; "two weeks", "later", "eventually" on the bad side. Big numbers only as proof,
credited to the customers, then set aside in the next line.

**3i. A real person writes, and the right one.** ClickFunnels picks the founder whose job
answers the fear: the tech co-founder writes the "I'm not good with computers" email. Credential
in plain verbs: built it, watched it. Use only real people who wrote or approved the email. Never
let a bot sign as a founder.

**3j. The product barely appears.** 70-plus words every software welcome carries appear 0 times
in 1,424 words: feature, plan, pricing, trial, upgrade, billing, password, dashboard, template,
integration, workflow, app. Name one thing in the product at most (ClickFunnels names the Help
button), spelled as the reader sees it on screen. Jargon is named only to be waved off, with its
plain tail in the same sentence.

**3k. Bold the spine.** About one line in three, at most one per paragraph: the stall, the step,
the proof, the link, the close. Read the bold alone and the email must still make its case. Never
bold a feeling line, a feature or a price. In plain text, the first sentence of each paragraph does
this job.

**3l. Make the step feel small with a true number.** Say how long it takes, once, and use the
same number in every email of the sequence. ClickFunnels drifts from 20 minutes to 10 to "one
hour" to "under 30 minutes" across two days; a careful reader catches it.

**3m. Set up tomorrow, then close short.** "Connect your calendar today and share your link
tomorrow. I will check in tomorrow either way." Then the name. "Talk tomorrow, Sam." No title,
no card.

**3n. The P.S. is the help door; the P.P.S. is the one gift.** "If the guide does not match what is
on your screen, reply to this email with a screenshot. I read these myself. Deal?" Only when a
person reads that inbox. The P.P.S. holds the one offer that costs you something (a free setup
call with a person on a screen share), placed last.

**3o. The sequence has a vocabulary.** The same goal phrase, the same two numbers, the same close
every day. "First" is the unit of every ask (first booking, first link shared, first reminder
sent). Success is presupposed with "when" and "once", never "if".

---

## 4. How it looks

From the HTML of both ClickFunnels emails (`references/format.md`):

- Plain white, one column, about 600 px. No banners, cards or colored panels.
- Big body text: 18 px. Short paragraphs with clear gaps.
- The call to action is a bold, underlined text link on its own line. No button pictures.
- Signed with the name only. No picture card, no social icons, no review badges.
- At most one picture besides the logo, and its alt text says what clicking it does.

A common SaaS founder shell does the opposite: 15 px text, pill buttons, and a signature card
with a dozen pictures and links on every email. Changing a shared shell changes every email at
once, so make that call on its own, never as a side effect of writing one email.

---

## 5. Keep their moves, drop their tells

ClickFunnels is human-written, and it still uses forms that read as machine-made to readers in
2026. `anti-ai-slop-copy` wins. Keep the move, change the words:

| They write | The problem | We write |
|---|---|---|
| "Look, we get it." / "Look, I know..." | fake-candid opener | start on the reader's quoted thought: "You might be thinking..." |
| "But here's the thing: later usually means never." | staged pause | "Later usually means never." |
| "Now, we need to be honest with you about something." | announcing instead of saying | say the hard thing: "Most people stall in the first week." |
| "So let me ask you directly: what's stopping you?" | the "let me be direct" family | "What is in the way of connecting your calendar this week?" |
| "Oh, and here's another secret…" | a drumroll before an ordinary fact | state the fact |
| "isn't just the number. It's the ripple effect." / "aren't the ones who... They're the ones who..." | the "isn't X. It's Y." contrast | state the positive half only |
| "everything will change for you" / "everything clicks" | a promise nobody can check | the measured result |
| "You've got this." in bold, every email | a bolded pep fragment, the shape of a pull-quote | one warm plain sentence, un-bolded, varied |
| "You don't need X. You need Y." | negation then replacement | lead with the requirement, then say what is absent |

Keep as is: the quoted self-talk, the feelings named in order, pardon-then-But, "I want you to",
the small time numbers, the anaphora runs, the ellipsis before a reveal (at most two per email),
the bold skim path, the returning vocabulary, the P.S. help door.

---

## 6. When your readers run businesses

ClickFunnels writes to first-time coaches and authors. If your readers are operators, write
operator to operator, never marketer to lead. Keep its grade, its one-step push and its warmth.
Drop the cheerleading, the guilt lines, "not good with computers" and the big promises. Business
readers want the next step and the proof, and the bad path is what happens to their customers
and their team's week, not to them alone at a keyboard.

A newsletter or a support reply has its own conventions (a newsletter can run nearer grade 8
with one button; a support reply answers the question first). Section 1 still applies to both.

---

## 7. Rules every real send must keep

These come from the voice check (full list in voice.md). They bind the system that sends, not
only the words:

- Send every email through one guarded function that dedups, caps and honors unsubscribes. A
  daily sequence gives each day its own template key, so the guard can allow a few sends of one
  template per person per week and block the same template twice in 24 hours.
- If you send for other businesses under their brand, their customers get none of your own
  platform email.
- A promise to reply binds the Reply-To to an inbox a person reads. A promise to check in
  tomorrow binds the schedule. A "yet" question binds the data: ask only accounts whose records
  say the step is not done.
- Every `<your measured number>` ships only after its query has run.
- Never assume which other tools the reader uses; segment by them or write "your CRM", "your
  calendar".
- If emails are rendered when they are queued, editing the copy does not change rows already
  waiting. Know which your system does.
- Test-send to your own inbox first.

---

## 8. How to check a draft

1. Save the draft as a `.txt`: header lines (`SUBJECT:`, `PREHEADER:`, `FROM:`, one more), a
   line with `---`, then paragraphs with one blank line between them. Mark links
   `[[LINK: words]]`, buttons `[[BUTTON: words]]` (`[[btn:Label|url]]` works too), pictures
   `[[IMAGE: what it shows]]`, bold `**like this**`. Bare web addresses count as links.
2. Run `python3 scripts/email_measure.py draft.txt --check targets.json`. Fix every FAIL. Pass
   `--sender Sam` so the subject check knows the sender's name, and `--reader Alex` (or use a
   `{first name}` merge tag) so it can tell a reader-name subject apart.
3. Run the `anti-ai-slop-copy` checks: em dashes, the contrast family, fake-candid openers.
4. Read the bold lines alone (or the first sentence of each paragraph). They must tell the email.
5. Read it out loud once. Cut or split anything you stumble on.

`python3 scripts/email_measure.py --selftest` proves the counter still works: the held-out word
list must score 85% exact or better, and the grade math and the sentence splitter have controls.
The script uses the Python standard library only.

---

## 9. Which skills to load with it

For any email, sequence, subject line or marketing copy, load `anti-ai-slop-copy` and this skill
first. Add `brief-builder` when the ask is loose ("write our onboarding emails") and needs a
brief before drafting, and `fable-voice` when the email should carry a narrative voice. A code
task that only mentions email ("write a test for the email guard") needs none of them.

---

## 10. Growing the study

When you add an email to the study:

1. Save it as a `.txt` in a scratch folder, never in git. Their words are theirs; commit only
   your notes and your numbers, and keep quotes under 15 words.
2. Run the checker and add one row to `references/study.md`: day, sender, subject, preheader,
   the one step, the moves, the numbers.
3. If a new email breaks a target, decide on purpose: widen the target in `targets.json` and in
   section 2, or write down why that email is the exception.
4. If a new email changes a habit in `references/voice.md` (a new verb commanded, a second
   destination, the voice firming or softening), write the change there with its count.

**Not known yet** (each needs more emails): how long the sequence runs, when it starts selling,
and whether days 1 and 2 go only to people who did not do step 1. Day 2 moved from "watch the
video" to "ask for help", so the job changes after two days. A public 2019 trial inbox shows the
sequence then started a demo series on day 1, so the shape has changed once already.
