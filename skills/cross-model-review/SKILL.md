---
name: cross-model-review
description: Set up and run dynamic cross-model code reviews so the model that checks a change is never from the family that wrote it. Covers the dynamic builder-to-reviewer table, syncing one rule across agent start-up files and multiple computers over SSH, configuring T3 Code review tasks, and enforcing the rule with a PR gate. Use when setting up independent AI reviews, switching primary models, syncing agent rules across machines, or adding a cross-family review check to a repo. Use council instead when you want a three-model panel on one change or risky plan.
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Cross-Model Review: a different model checks the work

A hardcoded rule like "always review with Model X" breaks the week Model X runs out of usage or
becomes the model you build with. As soon as your builder and reviewer come from the same family,
the review misses the same blind spots and fails any independent review gate.

The fix is dynamic: look at which model family wrote the commits, then pick one fresh reviewer from
a different family. Keep one rule text across every tool and computer you use, and back the prose
with a script that refuses same-family merges.

Use this skill for everyday single-reviewer setup, multi-device rule sync, and PR gating. Use
`council` when you want three families to review one risky plan or change at once.

| File | What it holds |
|---|---|
| `references/rule-template.md` | ready-to-edit rule section you sync into every tool start-up file |
| `references/t3-code.md` | T3 Code provider, model, and effort setup for read-only review tasks |
| `references/families.example.json` | example family registry for the PR gate |
| `references/github-action-example.yml` | example GitHub Actions workflow for the PR gate |
| `scripts/sync-rule.py` | safe section updater and fingerprint checker for local files and SSH hosts |
| `scripts/check-review-family.mjs` | dependency-free gate that checks commit trailers against PR reviewers |

---

## 1. The dynamic rule

Before each new code, security, or release review (or recheck), inspect which model family wrote
the commits on the branch. Pick one fresh reviewer from another family:

| Wrote the change | Pick as reviewer |
|---|---|
| Google (Gemini) | Anthropic (Claude) or OpenAI (Codex) |
| Anthropic (Claude) | Google (Gemini) or OpenAI (Codex) |
| OpenAI (Codex) | Google (Gemini) or Anthropic (Claude) |
| xAI (Grok) | Anthropic (Claude), Google (Gemini), or OpenAI (Codex) |

Swap in the exact models your team uses (for example Claude Opus, Gemini Neon, or Codex Astra, each
at high effort). What matters is that the reviewer belongs to a different family than every author.

### Edge cases the rule must cover

- **Two model families wrote one change.** This happens whenever you move a chat from one model to
  another mid-task. Pick a third family that wrote none of the commits. If no third family has
  usage, use the model other than the one that finished the work, include a scored `## Review score`
  row, and add a dated `Outside reviewers out of usage:` line explaining why the third family could
  not run.
- **Usage limits.** Mark an exhausted provider plainly in the rule and stop starting or waiting on
  it until usage returns. Never retry an exhausted account in a loop, and never invent an outage to
  bypass a cross-family review.
- **Fresh reviewer contract.** The reviewer runs in a fresh, read-only session with no child agents
  or subagents. Give it only the spec (or PR description) and the diff, never the build chat
  transcript. One reviewer is the default unless the user asks for a council.
- **Honest commit trailers.** Every commit names the model that actually wrote it:

  ```text
  Co-Authored-By: Gemini 4 Neon <noreply@google.com>
  ```

  Without accurate commit trailers, an automated gate is blind.
- **Explicit PR record.** Name the real reviewer model and full reviewed commit SHA in the PR
  description:

  ```markdown
  Security review: Independent Claude Opus 5.6 high, on <40-char-sha> — 0 findings, PASS

  ## Review score

  | Reviewer | First | Final |
  | --- | --- | --- |
  | Independent Claude Opus 5.6 high | 9/10 | 9/10 |
  ```

Start from `references/rule-template.md` and customize the model names and any tool-specific limits
your team uses.

---

## 2. One rule text across every tool

Different coding agents load different start-up files:

- `~/.claude/CLAUDE.md` (Claude Code)
- `~/.codex/AGENTS.md` (Codex)
- `~/.gemini/GEMINI.md` (Gemini / Antigravity)
- `~/.grok/AGENTS.md` (Grok)

If you edit those files by hand, they drift within a week. Keep one canonical copy of the review
section and apply it everywhere with `scripts/sync-rule.py`.

1. Preview what will change first (read-only):

   ```bash
   python3 scripts/sync-rule.py \
     --rule references/rule-template.md \
     --plan
   ```

2. Ask the user to confirm the target files, then apply:

   ```bash
   python3 scripts/sync-rule.py \
     --rule references/rule-template.md \
     --apply
   ```

   For each existing file that contains the `## Independent reviews` heading, the script first
   validates every target before writing anything. It resolves symlinks so linked rule files stay
   linked, refuses to overwrite an existing backup, saves a timestamped `.bak-*` backup first,
   preserves the file's original line endings, replaces only that section, and proves byte-for-byte
   that every byte outside the section stayed identical. `--plan` prints the matched heading and a
   unified diff so you can inspect everything being removed before agreeing.

   Files that do not exist yet are skipped so the script never creates folders for tools you do not
   use. Pass `--append-missing` only if you want to add the section to an existing file that does
   not have one yet, and pass `--target <path>` (repeatable) to include extra shared instruction
   files.

3. Verify that every tool holds the exact same section:

   ```bash
   python3 scripts/sync-rule.py \
     --rule references/rule-template.md \
     --verify
   ```

   Every file prints the same 12-character SHA-256 section fingerprint.

---

## 3. Sync across multiple machines

If you build on more than one computer (for example a desktop build host and a laptop), run the
same script on each machine over SSH and compare the fingerprints:

```bash
# 1. Create a private temporary folder on the remote machine (example host: dev-laptop)
REMOTE_TMP="$(ssh dev-laptop 'mktemp -d')"
scp ./independent-reviews.md scripts/sync-rule.py "dev-laptop:${REMOTE_TMP}/"

# 2. Preview matched headings and diffs on the remote machine before writing (-I isolates Python imports)
ssh dev-laptop "python3 -I '${REMOTE_TMP}/sync-rule.py' --rule '${REMOTE_TMP}/independent-reviews.md' --plan"

# 3. Apply after reviewing the diff, then verify
ssh dev-laptop "python3 -I '${REMOTE_TMP}/sync-rule.py' --rule '${REMOTE_TMP}/independent-reviews.md' --apply"
ssh dev-laptop "python3 -I '${REMOTE_TMP}/sync-rule.py' --rule '${REMOTE_TMP}/independent-reviews.md' --verify"

# 4. Clean up the private temporary folder
ssh dev-laptop "rm -rf '${REMOTE_TMP}'"
```

Compare the fingerprint printed on each machine. Every machine and every tool file must show the
exact same hash.

**Notify running chats.** An agent session that started before the sync still holds the old rule in
its context window. Send active chats a short note with the updated reviewer rule (or start fresh
turns) so they do not keep launching the old reviewer.

---

## 4. Harness setup

Keep harness-specific settings isolated from the core review rule so you can swap or add
orchestrators later without rewriting the rule or the gate.

### T3 Code

T3 Code lets one primary chat delegate a read-only review task to a different provider and model.
Read `references/t3-code.md` for the full setup. The essentials:

1. Call `orchestrator_capabilities` once per thread to read the live provider instance IDs, model
   IDs, and reasoning option names available on that machine.
2. Start one fresh review child with `delegate_task` (`role: "review"`), targeting a provider from
   a different family than the commit authors, with reasoning effort set to `high`:
   - Anthropic (Claude): `effort: "high"`
   - Google (Gemini): `thought_level: "high"`
   - OpenAI (Codex): `reasoningEffort: "high"`
3. Pass only the spec (or PR body) and a reachable commit SHA or unified diff in `task`. Never pass
   the build chat history, and instruct the reviewer to stay read-only and spawn no subagents.
4. Respect any provider limits in your setup (for example, if one tool is barred from starting
   another, note that constraint in the table).

### Other orchestrators

Any multi-model harness works with the same contract: inspect commit author families, pick a
different provider family at high effort, pass only the spec and diff to a fresh read-only task,
and record the real reviewer model on the PR. Add a new reference file under `references/` when you
wire another harness.

---

## 5. Enforce it with a real gate

Prose rules fail quietly under deadline pressure. Add a lightweight check that reads commit
`Co-Authored-By:` trailers and the PR body, then fails any PR that lacks an independent cross-family
code review.

1. Copy `references/families.example.json` into your repo (for example `.github/review-families.json`)
   and adjust the family patterns, harness mappings, and ignored bot names for your team.
2. Copy `scripts/check-review-family.mjs` into your repo (for example `scripts/check-review-family.mjs`).
3. Run it locally against a PR's commits, head commit SHA, and body:

   ```bash
   PR_META="$(gh api repos/OWNER/REPO/pulls/123)"
   HEAD_SHA="$(jq -r '.head.sha' <<< "${PR_META}")"
   EXPECTED_COMMITS="$(jq -r '.commits' <<< "${PR_META}")"
   PR_BODY="$(jq -r '.body // ""' <<< "${PR_META}")"
   COMMITS_NDJSON="$(
     gh api repos/OWNER/REPO/pulls/123/commits --paginate \
       --jq '.[] | {message: .commit.message, parents: (.parents | length)} | @json'
   )"
   PR_BODY="${PR_BODY}" node scripts/check-review-family.mjs \
     --config .github/review-families.json \
     --head-sha "${HEAD_SHA}" \
     --expected-commits "${EXPECTED_COMMITS}" <<< "${COMMITS_NDJSON}"
   ```

4. Wire it into GitHub Actions using `references/github-action-example.yml`. Always load the family
   config from the trusted base branch (`main`), never from the PR head, so a branch cannot widen
   the family list to approve itself.

What the gate blocks by default:

- Missing or malformed `Co-Authored-By: Name <email>` trailers on any non-merge commit.
- Partial commit lists (when the received commit count does not match the PR's commit count).
- Unknown AI authors not listed in your family config.
- Automation-only commits where no AI author is named.
- Stale reviews whose 40-character commit SHA does not match `--head-sha`.
- Failed, pending, or missing `PASS` outcomes, scores below the minimum (default `7/10`), and
  malformed review lines.
- Same-family reviews (including when another model runs inside the author's harness, such as
  `on Antigravity`, `via Antigravity`, or `(via Antigravity)`).
- Plan-only reviews masquerading as code reviews, or rows marked `pending`, `skipped`, or unscored.
- Fake reviewer lines hidden inside Markdown code fences or HTML comments.
- Self-approval through the out-of-usage fallback (only valid when two or more families wrote
  commits, refuses the family that finished the work, requires an approved outage phrase such as
  `quota reached`, `out of usage`, `no active subscription`, or `offline` dated within 7 days for
  every non-author family, and still requires a passing scored row).

**Know the trust boundary.** Because the PR author writes both the commit trailers and the PR
description, this gate checks an explicit attestation rather than proving that an external reviewer
actually ran. For public or high-trust repositories, pair it with a maintainer review comment (as
described in `SECURITY.md`) and required branch protection checks.

---

## 6. Lessons from running this in production

1. **"Always use Reviewer X" breaks twice.** It breaks when X runs out of usage, and it breaks the
   day you switch your primary chats to build with X. Same-family reviews then fail at the gate
   until every machine switches to a dynamic table.
2. **Chats move between models.** When two families author commits in one PR, neither of them is an
   independent reviewer. Pick a third family; if none has usage, use the family other than the one
   that finished the work and document the dated out-of-usage reason.
3. **Commit trailers make or break the gate.** If an agent commits without naming the model that
   actually wrote the code (or stamps the wrong model), the check cannot tell which family authored
   the branch.
4. **Live chats remember the old rule.** Syncing start-up files updates future turns and new chats,
   not an already-running session. Notify active chats right after syncing a rule change.

---

## 7. Quick check before you trust the setup

Run these checks before relying on the workflow:

1. **Sync check:** `sync-rule.py --rule <your-rule.md> --verify` exits `0` and prints the same
   12-character fingerprint across every tool file on every machine.
2. **Negative gate check:** feed `check-review-family.mjs` a commit authored by Gemini with a Gemini
   reviewer in the PR body and confirm it exits `1` (refused).
3. **Positive gate check:** feed the same commit with a Claude reviewer in the PR body and confirm
   it exits `0` (passed).
4. **Dry-run review check:** delegate one real read-only review task in T3 Code and confirm the
   child runs on the expected different family without editing files.

---

*`cross-model-review` from [DevDad's Toolbox](https://github.com/DevDadTribe/toolbox). AGPL-3.0-or-later (c) 2026 DevTribe Labs.*
