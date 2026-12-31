# T3 Code setup for dynamic cross-model reviews

This reference keeps T3 Code settings separate from the core review rule so other harnesses can
plug in beside it without changing your rule text or PR gate.

## 1. Read live capabilities before delegating

Once per thread, call `orchestrator_capabilities` before your first `delegate_task`. It returns
the exact `providerInstanceId`, `driverKind`, `model` IDs, and `options` active on that machine.

Do not hardcode personal provider instance IDs or account emails into shared skills or repo docs.
Look them up from `orchestrator_capabilities` at runtime and select an enabled provider whose
family differs from the commit authors.

## 2. Example reviewer settings by family

Model IDs and option names come from `orchestrator_capabilities`. Common high-effort settings:

| Family | Example driverKind | Example model ID | High-effort option |
| --- | --- | --- | --- |
| Anthropic | `claudeAgent` | `claude-opus-5-6` | `{ "effort": "high" }` |
| Google | `antigravity` | `gemini-4-neon` | `{ "thought_level": "high" }` |
| OpenAI | `codex` | `gpt-6.3-astra` | `{ "reasoningEffort": "high" }` |

Use `high` effort rather than `max` or `xhigh` for standard reviews so review rounds stay focused
and converge within your round limit.

## 3. Launch one fresh read-only review task

Start the reviewer with `delegate_task`:

```json
{
  "role": "review",
  "mode": "async",
  "isolation": "shared",
  "title": "Independent code review: <short change name>",
  "target": {
    "providerInstanceId": "<chosen-other-family-provider>",
    "model": "<chosen-other-family-model>",
    "options": {
      "effort": "high"
    }
  },
  "task": "Read-only independent code and security review. Do not edit files or start subagents. Review commit <full-sha> against <base-ref> using the spec below, report findings with path:line and severity (must-fix, should-fix, low), and end with Score: N/10."
}
```

Key boundaries:

- **No build-chat history:** `delegate_task` starts a clean context with only `task`. Pass the
  spec, acceptance criteria, and reachable commit SHA (or paste `git diff --binary` for unpushed
  or remote review).
- **Read-only, zero descendants:** tell the reviewer explicitly not to modify files or spawn
  subagents.
- **One reviewer by default:** launch one cross-family reviewer unless the user asks for a
  three-family `council`.
- **Rechecks:** start a fresh `delegate_task` for round 2 with the original brief, prior findings,
  and the commits changed since round 1.

## 4. Handling stalled or exhausted providers

- If a delegated reviewer sits on starting for more than 15 minutes, cancel it with `task_cancel`
  before starting a replacement.
- Never silently switch to a model from the author's own family.
- Never retry an account that already returned a usage or quota limit error.
- If a provider family is out of usage, update your rule file, sync it with `scripts/sync-rule.py`,
  and note the change in running chats.

## 5. Multi-device T3 environments

When you link multiple computers in T3 Code (for example a desktop host and a laptop):

1. Sync the same rule section to `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`,
   `~/.gemini/GEMINI.md`, and `~/.grok/AGENTS.md` on every linked machine with
   `scripts/sync-rule.py`.
2. Confirm every machine prints the exact same section fingerprint with `--verify`.
3. Send a short update to already-running threads that still hold the previous rule in memory.
