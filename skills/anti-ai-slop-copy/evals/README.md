# Evals for the `anti-ai-slop-copy` skill

These cases test one question: does this skill make the answer better? Each case runs with the
skill loaded and again with no skill, and the report gives both scores and the gap.

Run them after ANY edit to `../SKILL.md`. Needs Claude Code 2.1.269 or later. If the installed
one is older, `npx` runs a new copy without touching the install:

```bash
cd skills/anti-ai-slop-copy
npx -y @anthropic-ai/claude-code@latest plugin eval . --no-publish --trust-plugin --max-cost-usd 8 -j 3 --threshold 0
```

- `--no-publish` keeps the report on your machine. Without it the report is published to claude.ai.
- Every run is a real model call on your own login. A full run of the suite cost about $2.40 when we measured it.
- Results land in `evals/results/`, which is ignored by git.
- A case is a folder: `prompt.md` plus `graders/*.md`. Format: https://code.claude.com/docs/en/plugin-evals
- A regex grader should read only the final copy, never the chat around it. A reply that QUOTES
  a banned word while refusing to use it is correct behavior.
- The product in the prompts (Acme CRM, Acme Text) is invented. Swap in your own facts if you
  want the cases to look like your copy.
