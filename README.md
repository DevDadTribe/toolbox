# DevTribe Skills

Six small Markdown skills and two output styles for Claude Code and Codex. They change how the
agent works with you, not what it can reach: no accounts, no keys, no network calls.

| Skill | What it does | Type |
|---|---|---|
| `grilling` | Interviews you before building. Maps the work as a decision tree, asks numbered rounds with a recommended answer on every question, and stops when nothing is silently assumed. | fires on its own before non-trivial work |
| `grill` | Typed entry for `grilling`, on any topic — code or not. | `/devtribe-skills:grill should we split this service?` |
| `quick` | Fast answers, zero padding. Bare = summarise your last message. With a number = exactly that many one-line bullets. | `/devtribe-skills:quick`, `… how do I …`, `… 3 …` |
| `bottom-line` | Turns the last wall of text into a 15-line decision brief: where we are, your decision (2 options, a pick), next steps, not verified. | `/devtribe-skills:bottom-line` |
| `writing-fragments` | Writing, explore phase: interviews you and mines raw fragments into a pile file. No structure yet. | `/devtribe-skills:writing-fragments notes.md` |
| `writing-shape` | Writing, exploit phase: shapes the pile into an article, paragraph by paragraph, with grounding discipline and pushback. | `/devtribe-skills:writing-shape notes.md` |

| Output style (Claude Code) | What it does |
|---|---|
| `ELI5` | Plain words, short sentences, one idea per sentence. Says NOT VERIFIED instead of guessing, then goes and checks. Ends every change with a "safe to compact" block so you know when you can clear the chat. |
| `answer-first` | Outcome in sentence one. One recommendation, receipts for "done", no narration between tool calls. |

Installed through a marketplace, the skills live under the plugin namespace
(`/devtribe-skills:quick`). Copy the folders in by hand if you want the bare `/quick` form.

## Install

### Claude Code

```text
/plugin marketplace add DevTribeLabs/devtribe-skills
/plugin install devtribe-skills@devtribe-labs
```

Same thing from a terminal: `claude plugin marketplace add DevTribeLabs/devtribe-skills` then
`claude plugin install devtribe-skills@devtribe-labs`. Skills load in the next session. To use
an output style, restart Claude Code and pick `ELI5` or `answer-first` in `/output-style`.

### Codex

```bash
git clone https://github.com/DevTribeLabs/devtribe-skills
codex plugin marketplace add "$PWD/devtribe-skills"
codex plugin add devtribe-skills@devtribe-labs
codex plugin list
```

`codex plugin list` should show `devtribe-skills@devtribe-labs  installed, enabled  0.1.0`. Start a
new task so the skills load. Codex gets the six skills; output styles are a Claude Code feature.

### No plugin system? Copy the files.

- Skills: copy `skills/<name>/` into `~/.claude/skills/` (Claude Code) or `.agents/skills/` in
  your repo (Codex).
- Output styles: copy `output-styles/*.md` into `~/.claude/output-styles/`.

## Check the pack

```bash
npm test                                  # secret scan, structure, notices — no dependencies
claude plugin validate . --strict         # marketplace
claude plugin validate .claude-plugin/plugin.json --strict
```

Two of the checks compare against a deny-list of private names that is deliberately not in this
repository, so they skip for you and report the skip. Everything else runs anywhere.

Maintainer note: the OpenAI plugin-directory validator wants `disable-model-invocation` off. The
five typed skills keep it on so Claude Code treats them as commands you type, not skills the
model picks on its own. Flip it to `false` only if this pack is ever submitted to that directory.

## Credits and licences

MIT — see `LICENSE`. Four files are adapted from other people's MIT-licensed work and carry
their notices:

- `grilling`, `writing-fragments`, `writing-shape` — from Matt Pocock's
  [mattpocock/skills](https://github.com/mattpocock/skills)
- `quick` (the Mode 1 rules) — from Ayoub Ghriss's
  [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd)

Full licence texts are in `THIRD_PARTY_NOTICES.md`. Every derived file names its upstream,
licence, and pinned commit in its own frontmatter, and `npm test` fails if one is missing.

---

Made by [DevTribe Labs](https://devtribe.ai). These are the same house rules we run
[iBluSend](https://iblusend.com) with, day to day.
