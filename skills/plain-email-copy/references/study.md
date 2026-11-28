# The study: every email we measured

Our notes and our numbers only. The emails themselves stay in the inbox and in scratch folders:
their words are theirs, so no email body is ever committed here. Quotes stay under 15 words.

How each row was measured: `scripts/email_measure.py`, run on a `.txt` copy that keeps the
HTML's paragraph breaks and bold. Two readers made separate copies of the two ClickFunnels
emails; the numbers agreed within 1% on words and 0.3 on grade.

## ClickFunnels new-user sequence (a fresh trial sign-up)

| Day | Sent | From line | Subject | Preheader | The one step |
|---|---|---|---|---|---|
| 0 | 1 s after the receipt | Russell and Todd | Welcome to ClickFunnels! Here's your first step... | Let's get something published this week. | Watch the Quick Start video |
| 1 | 24 h later | Todd Dickerson (ClickFunnels) | {First name}, did you do it yet? | Let me explain why I'm asking… | Watch the same video |
| 2 | 24 h later | ClickFunnels (signed Russell) | Stuck on something? (please use this) | This will be super helpful for you… | Ask for help within 24 hours of getting stuck |

All three send from a noreply address. On days 0 and 1 Reply-To is the same noreply address,
although day 0's P.S. says "just reply to this email." A reply to a noreply address most likely
reaches nobody (NOT VERIFIED: no test reply was sent). Day 2 again says "reply to this message";
its Reply-To header was not read. Do not copy that: promise a reply only from an inbox a person
reads.

### Numbers

| | Day 0 | Day 1 | Day 2 |
|---|---|---|---|
| Words (body, no footer) | 644 | 766 | 779 |
| Reading grade | 5.4 | 5.2 | 5.8 (4.6 without its help list) |
| Words per sentence | 12.6 | 12.6 | 13.7 |
| Middle sentence | 10 | 11 | 14 (11 without the list) |
| Longest sentence | 38 | 32 | 33 |
| Sentences over 20 words | 20% | 13% | 25% |
| Paragraphs (with text) | 35 | 38 | 27 |
| Sentences per paragraph | 1.5 | 1.6 | 2.1 |
| Biggest paragraph | 4 sentences, 51 words | 5 sentences, 58 words | 4 sentences, 60 words |
| Long words | 6.8% | 6.9% | 8.0% |
| Acronyms per 100 words | 0.0 | 0.1 | 1.0 (every one is "AI") |
| "You" per "we/I" | 1.8 | 1.6 | 1.5 |
| Bold lines | 18 | 16 (never more than one per paragraph, about 20% of the words) | 24 |
| Links | 4 (login, video twice, call) | 1 (video) plus a clickable video picture | 6: live chat, email, help center twice, call twice |
| Em dashes | 0 | 0 | 0 |
| Ellipses | 3 | 3 (each one a pause before a reveal) | 0 in the body |

A hand count of the HTML: on day 0, 13 of 24 prose paragraphs are one sentence; on day 1, 20 of
34. Tracking tags name the campaign as a 2026 main onboarding sequence, emails 1 and 2. Both are
HTML only, with no plain-text part.

### What each email does, in order (our words)

Day 0, from both founders:
1. Welcome by name, then the login details.
2. Who they are and why they started, with one big proof number.
3. The honest warning: most people stall, because life gets busy and the product feels big.
4. Why these emails exist: to stop that stall, and to keep pointing at the one step.
5. The step: watch the Quick Start video. Three bullets say what you will learn.
6. Make it small: the video length, then the same video at double speed.
7. Two futures: people who watch go live within two days; people who skip wander for weeks.
8. The link.
9. The objection in the reader's words ("I'll watch it later"), answered in one line.
10. The reader's own reason for signing up, tied to the step.
11. Tomorrow's step, then a warm one-line close.
12. P.S.: how to get help. P.P.S.: the free onboarding call.

Day 1, from the tech co-founder:
1. The check-in: did you watch it? Praise if yes, no blame if no, but do it today.
2. Why he is pushing: he built the software and watched thousands of people use it.
3. The same two futures as day 0, in his voice.
4. The fear he is best placed to answer: "I'm not good with computers."
5. Who it was built for, and what you do NOT need to know.
6. Two lists: what happens if you watch today, and what happens if you don't.
7. The pattern: people get excited, then busy, then never start.
8. Why these emails exist (again).
9. A direct question: what is stopping you? Then one answer each for time, overwhelm and fear.
10. Help is one click away.
11. The picture of the video, then a bold line about who succeeds, then the link.
12. The moment you publish your first page. Then: watch today, build tomorrow, warm close.

Day 2, from Russell alone:
1. The uncomfortable topic: most people get stuck on something small and are too embarrassed
   to ask. They stop logging in and hope it makes sense later.
2. The founders' own start: neither of them knew everything; they asked and kept moving.
3. Who succeeds: the people who ask for help right away (written in the contrast form we drop).
4. Five numbered ways to get help: the AI coach (four bullets on what it does), live chat,
   email, the help center, a free 30-minute onboarding call.
5. Asking for help is a sign you are serious (contrast form again).
6. A deal with a time number: if you get stuck, ask within 24 hours.
7. Sign-off, then a four-line "Need help right now?" recap of the same doors.

Day 2 never mentions the Quick Start video. The job changed from "watch it" to "ask when
stuck", after two days of the same step.

### The bold spine

About one paragraph in three carries a bold line, and the bold lines alone tell the whole
email: the stall, why the emails exist, the step, the proof, the link, "later never comes,"
"you've got this." A reader who only skims still gets the argument. In a plain-text email,
the same job falls to the first sentence of each paragraph.

## Older ClickFunnels trial inbox (2019, ClickFunnels 1.0, public)

Page Flows captured a ClickFunnels trial inbox opened in October 2019: about 117 emails. Only
subject lines and previews are readable. What it shows (summary):

- Day 0: a welcome with the login step, then a numbered demo series starting 4 minutes later.
- Days 1 to 3: one demo a day, each selling one feature as an outcome, each calling back to
  yesterday.
- Day 7 onward: a hero-funnel challenge with a small prize, a free book, a personal "what did
  you hope to get done?" note from a named coach on day 11, mini-courses, a three-part story
  with cliffhanger subjects, event promotions, then a dated discount on day 69.
- Sources: pageflows.com/emails/product/clickfunnels/ and the posts linked from it.

So the 2026 sequence already differs: day 1 repeats day 0's step instead of starting a demo
series. Two emails are enough for voice and shape rules. They are NOT enough for sequence rules
(how many emails, when the job changes, when the selling starts). That waits for more emails.

## Frameworks behind the voice (public, summarized)

- **Soap Opera Sequence** (DotCom Secrets, 2015; ClickFunnels blog 2023-24): five emails, one a
  day: set the stage, the backstory and the wall, the one realization, hidden benefits, then
  urgency. Each email leaves an open question for the next.
  https://www.clickfunnels.com/blog/email-marketing-guide/
- **Daily "Seinfeld" emails**: after the sequence, short stories from ordinary life, each
  bridging to one offer tied to the story.
- ClickFunnels says its best headline was the plain one, not the clever one (a recent broadcast
  archived on milled.com).

## Open questions (each says what would answer it)

1. Does day 1 go only to people who did not watch the video? Answer: watch the Quick Start
   video, then see whether the next email changes.
2. How long is the new-user sequence, and when does it start selling? Answer: keep the trial
   inbox and log each email here.
3. Do they change sender per fear (Russell, Todd, a coach)? Partly answered: day 0 both founders,
   day 1 Todd (the fear of computers), day 2 Russell (the fear of asking). Next emails confirm.
4. Does day 2 go to everyone, or only to people who did not watch? Same answer as question 1.

## A SaaS sequence measured the same way (anonymized)

The same checker ran on 40 templates a SaaS product's new or trialing customers could get in
their first 30 days, rendered from code with a test first name. None of the 40 passed every
target; 20 read above grade 6, 26 carried more than one em dash per 500 words, 30 carried more
jargon than the target, and 12 subjects opened with the founder's own name ("<Name> here" and a
dash).

Medians across the 40: grade 6.1, 7.0 em dashes per 500 words, 1.75 acronyms per 100 words.
ClickFunnels: grade 5.3, 0 dashes, 0.05 acronyms.

The fails, by kind (an email can fail several):

| Kind of fail | Emails | What it looked like |
|---|---|---|
| jargon | 30 | short product acronyms and feature names in the body |
| em dashes | 26 | system notes and milestone emails at up to 30 dashes per 500 words |
| long words | 21 | setup and feature emails over 9% three-syllable words |
| grade | 20 | long setup and feature emails at grade 7 to 9 |
| sentences per paragraph | 15 | the purchase welcomes, 2.4 to 3.4 sentences each |
| subject | 14 | the founder's name or a feature name first, or too long |
| you:we | 11 | cancel and win-back emails that talked about the company |
| sentence length | 10 | prospect, setup and feature emails with long sentences |
| actions | 7 | mostly purchase welcomes with 10 or 11 things to click |

### What the sequence did to a brand-new customer

Read from the code and the schedules, not from a guess. These are the shapes to look for in
your own sequence:

- **Day 0, three emails, three different first steps.** A buyer got the signup welcome (start
  onboarding), the set-password email (set your password) and the founder welcome (buy the
  hardware) in the same minute. ClickFunnels sends one email with one step.
- **Day 1, two emails, the same step twice**, from two different lanes. Only one lane yielded
  when the other had sent in the prior 24 hours.
- **A segment test that never matched.** The day 2 "connect your CRM" email checked a provider
  name the database stored under a different spelling, so it went to people who had already
  connected, and the CRM-only follow-ups had 0 sends ever. Check every segment query against
  real rows.
- **A paid cancellation got two emails one second apart**, both asking why they left.
- **A trial warning said "You've sent 0 messages so far, solid start."** to people who had
  sent nothing, because one send path carried no user state.
- Dead or stale templates: lanes with 0 sends ever, a feature called paid-only after it opened
  to every plan, and an email citing "yesterday's email" that most recipients never got.

Each of these is a change to a live sending path, and each needs its own tests before it ships.
