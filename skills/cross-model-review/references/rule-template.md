## Independent reviews: a different model checks the work

Before each new independent code, security, or release review (or recheck), look at which model
family wrote the commits on the branch. Pick one fresh reviewer from another family:

| Wrote the change | Reviewer |
| --- | --- |
| Google (Gemini) | Anthropic (Claude) high or OpenAI (Codex) high |
| Anthropic (Claude) | Google (Gemini) high or OpenAI (Codex) high |
| OpenAI (Codex) | Google (Gemini) high or Anthropic (Claude) high |
| xAI (Grok) | Anthropic (Claude) high, Google (Gemini) high, or OpenAI (Codex) high |

- **Two model families wrote it** (a chat moved between models): pick a third family that wrote
  none of the commits. If no third family has usage, use the model other than the one that finished
  the work, include a scored `## Review score` row, and add a dated
  `Outside reviewers out of usage:` line explaining why the third family could not run.
- **Usage limits:** if a provider is out of usage, note the date here and stop starting or waiting
  on it until usage returns. Cancel a reviewer that stalls on starting. Never retry an exhausted
  account, and never invent a usage outage.
- **Harness settings (T3 Code):** pick an available provider from `orchestrator_capabilities` and
  set high effort (`effort: "high"` for Claude, `thought_level: "high"` for Gemini,
  `reasoningEffort: "high"` for Codex).
- **Fresh reviewer rules:** the reviewer gets the spec and the diff, never the build chat. It stays
  read-only and starts no child agents. It wrote none of the change. Use one reviewer unless the
  user asks for a council.
- **Honest attribution:** every commit names the model that wrote it, for example
  `Co-Authored-By: Gemini 4 Neon <noreply@google.com>`. Every PR names the real reviewer and full
  40-character reviewed commit SHA:
  `Security review: Independent <model>, on <40-char-sha> — <n> findings, PASS`.
- Keep the project's other checks and formats in place. Never bypass a check.
