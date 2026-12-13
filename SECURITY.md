# Reviewing Toolbox changes

Treat every skill, reference, output style, agent instruction and script as code.
Read the whole diff, including renamed files and deleted safeguards. Check what an
agent may run, which files it can change, what leaves the device and whether it
can act without the user's knowledge. Never post a secret in a report or PR.

Before installing an outside tool or adding one to a skill, identify its publisher,
source, license, exact revision and dependencies. Read the install steps and hooks.
Check network destinations, credentials, telemetry, writes, update behavior and
removal. Prefer an already installed tool. Stop if the source or access is unclear.

## Pull requests

A maintainer with write access records the completed review in a new PR comment.
Replace the placeholder with the full 40-character PR head SHA. Use one line.

```text
Security review: <sha> — 0 open findings | tools: none
Security review: <sha> — 0 open findings | tools: reviewed <source, pin and access checked>
```

Use the first form only when no outside tool is involved. Keep findings and their
resolution in the review discussion. A new commit needs a fresh review. To withdraw
approval post `Security review: revoked`. Only the last review comment by a writer
counts. Changing the PR description cannot approve it.

The GitHub-hosted workflow reads the policy from main and checks the two names
of each changed path using GitHub metadata. It never runs the proposed files.
Ordinary prose in docs and the named top-level documents passes automatically.
Require the **DevDad / Security review** commit status and **validate** on main
before relying on GitHub to block merging. A workflow alone does not set branch rules.

## YouTube setup

Run the installer with `--plan` or `--skills-only --plan` first. The review ID
identifies that installer, mode and destination. It records acknowledgement only.
It cannot authenticate a reviewer or guarantee the contents of future package
downloads. Inspect the pinned sources and current packages before agreeing.
If the additional tools cannot be verified, skip full setup. No existing install
is upgraded by this policy.
