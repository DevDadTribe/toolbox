import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { lstatSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { ROOT } from "./helpers.mjs";
import { evaluateReview } from "../skills/cross-model-review/scripts/check-review-family.mjs";

const SKILL_DIR = path.join(ROOT, "skills", "cross-model-review");
const SYNC_SCRIPT = path.join(SKILL_DIR, "scripts", "sync-rule.py");
const GATE_SCRIPT = path.join(SKILL_DIR, "scripts", "check-review-family.mjs");
const RULE_TEMPLATE = path.join(SKILL_DIR, "references", "rule-template.md");
const EXAMPLE_CONFIG = JSON.parse(
  readFileSync(path.join(SKILL_DIR, "references", "families.example.json"), "utf8"),
);

const HEAD_SHA = "0123456789abcdef0123456789abcdef01234567";
const OLD_SHA = "fedcba9876543210fedcba9876543210fedcba98";
const GEMINI_COMMIT = "feat: add setting\n\nCo-Authored-By: Gemini 4 Neon <noreply@google.com>";
const CLAUDE_COMMIT = "feat: update ui\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>";
const CODEX_COMMIT = "fix: edge case\n\nCo-Authored-By: OpenAI Codex <codex@openai.com>";

function runSync(args) {
  return spawnSync("python3", ["-I", SYNC_SCRIPT, ...args], { encoding: "utf8" });
}

test("sync-rule.py R1: handles list-item fences, inline triple backticks, Setext headings, and refuses unclosed fences", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-r1-"));
  try {
    // List-item code fence inside old section must not swallow later sections.
    const listFenceFile = path.join(dir, "LIST_FENCE.md");
    writeFileSync(
      listFenceFile,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "- ```bash",
        "  echo test",
        "  ```",
        "",
        "## Deploy safety",
        "NEVER delete prod.",
        "",
      ].join("\n"),
      "utf8",
    );

    // Inline triple backticks at start of a line must not open a fence.
    const inlineBtFile = path.join(dir, "INLINE_BT.md");
    writeFileSync(
      inlineBtFile,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "```inline``` text on one line.",
        "",
        "## Keep me",
        "Important rule.",
        "",
      ].join("\n"),
      "utf8",
    );

    // Setext heading (=====) following the section must end the section and survive intact.
    const setextFile = path.join(dir, "SETEXT.md");
    writeFileSync(
      setextFile,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "Old body.",
        "",
        "Deploy safety",
        "=============",
        "NEVER delete prod.",
        "",
      ].join("\n"),
      "utf8",
    );

    const res = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-r1",
      "--target", listFenceFile,
      "--target", inlineBtFile,
      "--target", setextFile,
    ]);
    assert.equal(res.status, 0, res.stderr + res.stdout);
    assert.ok(readFileSync(listFenceFile, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(inlineBtFile, "utf8").includes("## Keep me\nImportant rule.\n"));
    assert.ok(readFileSync(setextFile, "utf8").includes("Deploy safety\n=============\nNEVER delete prod.\n"));

    // Unclosed code fence must be refused without touching the file.
    const unclosedFile = path.join(dir, "UNCLOSED.md");
    const unclosedBefore = "## Independent reviews\n```bash\necho broken\n## Deploy safety\nKeep.\n";
    writeFileSync(unclosedFile, unclosedBefore, "utf8");
    const unclosedRes = runSync(["--rule", RULE_TEMPLATE, "--apply", "--target", unclosedFile]);
    assert.equal(unclosedRes.status, 1);
    assert.equal(readFileSync(unclosedFile, "utf8"), unclosedBefore);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync-rule.py R7/R8/R9/R10/R13/R17: resolves symlinks, keeps CRLF byte-exact, previews diff, blocks backup overwrite, preflights all targets, rejects invalid rule", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-sync-full-"));
  try {
    // R7: symlink stays a symlink and updates the real shared file.
    const realFile = path.join(dir, "SHARED.md");
    const linkFile = path.join(dir, "AGENTS.md");
    const crlfFile = path.join(dir, "WINDOWS.md");

    writeFileSync(realFile, "# Shared\n\n## Independent reviews of code\nOld text.\n\n## Tail\nStay.\n", "utf8");
    symlinkSync(realFile, linkFile);

    // R8: CRLF line endings and blank lines outside the section must stay byte-for-byte identical.
    const crlfBefore = "# Win\r\n\r\n## Independent reviews (old)\r\nOld.\r\n\r\n\r\n## Footer\r\nKeep CRLF.\r\n";
    writeFileSync(crlfFile, Buffer.from(crlfBefore, "utf8"));

    // R9: --plan prints matched heading and unified diff without modifying files.
    const plan = runSync(["--rule", RULE_TEMPLATE, "--plan", "--target", linkFile, "--target", crlfFile]);
    assert.equal(plan.status, 0, plan.stderr);
    assert.match(plan.stdout, /matched heading: ## Independent reviews of code/);
    assert.match(plan.stdout, /-Old text\./);
    assert.equal(readFileSync(crlfFile).toString("utf8"), crlfBefore);

    // Apply once.
    const applied = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-fixed",
      "--target", linkFile,
      "--target", crlfFile,
    ]);
    assert.equal(applied.status, 0, applied.stderr + applied.stdout);
    assert.ok(lstatSync(linkFile).isSymbolicLink(), "symlink must remain a symlink");
    assert.ok(readFileSync(realFile, "utf8").includes("## Independent reviews: a different model checks the work"));

    const crlfAfter = readFileSync(crlfFile).toString("utf8");
    assert.ok(crlfAfter.startsWith("# Win\r\n\r\n"));
    assert.ok(crlfAfter.endsWith("\r\n\r\n\r\n## Footer\r\nKeep CRLF.\r\n"));
    assert.equal(crlfAfter.replace(/\r\n/g, "").includes("\n"), false, "must keep CRLF line endings");

    // R10: second apply with the same backup suffix must refuse to overwrite existing backup.
    writeFileSync(realFile, "# Shared\n\n## Independent reviews (changed)\nDifferent.\n", "utf8");
    const overwriteAttempt = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-fixed",
      "--target", linkFile,
    ]);
    assert.equal(overwriteAttempt.status, 1);
    assert.ok(readFileSync(`${realFile}.bak-fixed`, "utf8").includes("Old text."), "original backup must survive");

    // R13: one non-UTF-8 target aborts the whole apply before modifying valid files.
    const goodFile = path.join(dir, "GOOD.md");
    const badUtf8 = path.join(dir, "BINARY.md");
    const goodBefore = "# Good\n\n## Independent reviews\nOriginal.\n";
    writeFileSync(goodFile, goodBefore, "utf8");
    writeFileSync(badUtf8, Buffer.from([0xff, 0xfe, 0x00, 0x80]));
    const atomicAbort = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-r13",
      "--target", goodFile,
      "--target", badUtf8,
    ]);
    assert.equal(atomicAbort.status, 1);
    assert.equal(readFileSync(goodFile, "utf8"), goodBefore, "good file must not change when another target fails preflight");

    // R17: rule file containing a second H2 heading must be rejected during --plan.
    const badRule = path.join(dir, "BAD_RULE.md");
    writeFileSync(badRule, "## Independent reviews\nOne.\n\n## Second heading\nTwo.\n", "utf8");
    const badPlan = runSync(["--rule", badRule, "--plan", "--target", goodFile]);
    assert.equal(badPlan.status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-review-family.mjs R2: rejects failed, pending, negative, multiline, 0/10, and date-as-score reviews", () => {
  const mustReject = [
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 4 findings, FAIL`,
    "Security review: Claude Opus 5.6 — pending",
    "Security review: none; Claude was unavailable",
    "Security review: not reviewed by Claude yet",
    "Security review:\n\nBuilt with Claude Code",
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 0/10 | 0/10 |",
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 5/10 | 5/10 |",
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | due 2027-01-02 | due 2027-01-02 |",
    `> Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
  ];

  for (const body of mustReject) {
    assert.equal(
      evaluateReview({ commits: [GEMINI_COMMIT], prBody: body, config: EXAMPLE_CONFIG }).ok,
      false,
      `should reject: ${body}`,
    );
  }

  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    true,
  );
});

test("check-review-family.mjs R3/R5/R6: enforces head SHA match, expected commit count, and all harness forms", () => {
  // R3: stale commit SHA is refused when headSha is checked.
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${OLD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    false,
  );

  // R3: table-only review without headSha Security review line is refused when headSha is set.
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 8/10 | 9/10 |",
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    false,
  );

  // R5: partial commit list is refused when expectedCommits does not match received commits.
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
      expectedCommits: 2,
    }).ok,
    false,
  );

  // R6: harness words anywhere before `on <sha>` (not just in parens) count as the harness family.
  for (const harnessBody of [
    `Security review: Claude Opus 5.6 (via Antigravity), on ${HEAD_SHA} — 0 findings, PASS`,
    `Security review: Claude Opus 5.6 on Antigravity, on ${HEAD_SHA} — 0 findings, PASS`,
    `Security review: Claude Opus 5.6 — via Antigravity, on ${HEAD_SHA} — 0 findings, PASS`,
  ]) {
    assert.equal(
      evaluateReview({ commits: [GEMINI_COMMIT], prBody: harnessBody, config: EXAMPLE_CONFIG, headSha: HEAD_SHA }).ok,
      false,
      `should block harness leak: ${harnessBody}`,
    );
  }
});

test("check-review-family.mjs R4: out-of-usage fallback requires 2+ families, refuses finishing family, and requires outage wording", () => {
  const now = new Date("2026-12-31T12:00:00Z");

  // Single-family PR cannot self-approve via out-of-usage fallback.
  const singleFamilyFallback = evaluateReview({
    commits: [GEMINI_COMMIT],
    prBody: [
      `Security review: Independent Gemini 4 Neon high, on ${HEAD_SHA} — 0 findings, PASS`,
      "Outside reviewers out of usage: 2026-12-31: Claude quota reached; Codex quota reached; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Gemini 4 Neon high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    headSha: HEAD_SHA,
    now,
  });
  assert.equal(singleFamilyFallback.ok, false);

  // Two-family PR (Claude then Gemini): Gemini finished, so Gemini must be refused.
  const finishingFamilyRefused = evaluateReview({
    commits: [CLAUDE_COMMIT, GEMINI_COMMIT],
    prBody: [
      `Security review: Independent Gemini 4 Neon high, on ${HEAD_SHA} — 0 findings, PASS`,
      "Outside reviewers out of usage: 2026-12-31: Codex quota reached; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Gemini 4 Neon high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    headSha: HEAD_SHA,
    now,
  });
  assert.equal(finishingFamilyRefused.ok, false);

  // Positive wording ("has usage") must not count as an outage.
  const nonOutageWording = evaluateReview({
    commits: [CLAUDE_COMMIT, GEMINI_COMMIT],
    prBody: [
      `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      "Outside reviewers out of usage: 2026-12-31: Codex has usage; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    headSha: HEAD_SHA,
    now,
  });
  assert.equal(nonOutageWording.ok, false);

  // Two-family PR (Claude then Gemini) reviewed by non-finishing family (Claude) with real outage wording passes.
  const validNonFinishing = evaluateReview({
    commits: [CLAUDE_COMMIT, GEMINI_COMMIT],
    prBody: [
      `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      "Outside reviewers out of usage: 2026-12-31: Codex quota reached; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    headSha: HEAD_SHA,
    now,
  });
  assert.equal(validNonFinishing.ok, true);

  // Third family still passes cleanly without any fallback.
  assert.equal(
    evaluateReview({
      commits: [CLAUDE_COMMIT, GEMINI_COMMIT],
      prBody: `Security review: Independent Codex Astra high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
      now,
    }).ok,
    true,
  );
});

test("check-review-family.mjs R14 and basics: stays fast on 64k blank lines, checks trailers, hidden markdown, and CLI exit codes", () => {
  const hugeBlankCommit = `feat: big\n${"\n".repeat(64000)}Co-Authored-By: Gemini 4 Neon <noreply@google.com>`;
  const startMs = Date.now();
  const fastResult = evaluateReview({
    commits: [hugeBlankCommit],
    prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
    config: EXAMPLE_CONFIG,
    headSha: HEAD_SHA,
  });
  const elapsedMs = Date.now() - startMs;
  assert.equal(fastResult.ok, true);
  assert.ok(elapsedMs < 1000, `expected linear-time parse (<1000ms), took ${elapsedMs}ms`);

  // Missing trailer, malformed trailer, bot-only commit refused; merge commit + bot beside AI allowed.
  assert.equal(
    evaluateReview({
      commits: ["fix: no trailer"],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
    }).ok,
    false,
  );
  assert.equal(
    evaluateReview({
      commits: [
        { message: "Merge branch main", parents: 2 },
        { message: `${CODEX_COMMIT}\nCo-Authored-By: dependabot[bot] <bot@example.com>`, parents: 1 },
      ],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
      expectedCommits: 2,
    }).ok,
    true,
  );

  // Hidden markdown and plan-only reviews refused.
  for (const hidden of [
    `\`\`\`md\nSecurity review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS\n\`\`\``,
    `<!--\nSecurity review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS\n-->`,
    `Security review: Claude Opus 5.6 (plan only), on ${HEAD_SHA} — 0 findings, PASS`,
  ]) {
    assert.equal(
      evaluateReview({ commits: [GEMINI_COMMIT], prBody: hidden, config: EXAMPLE_CONFIG, headSha: HEAD_SHA }).ok,
      false,
    );
  }

  // CLI exit codes: 0 pass, 1 refused, 2 invalid input.
  const input = `${JSON.stringify({ message: GEMINI_COMMIT, parents: 1 })}\n`;
  const passRun = spawnSync("node", [GATE_SCRIPT, "--head-sha", HEAD_SHA, "--expected-commits", "1", "--json"], {
    input,
    encoding: "utf8",
    env: { ...process.env, PR_BODY: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS` },
  });
  assert.equal(passRun.status, 0, passRun.stderr);
  assert.equal(JSON.parse(passRun.stdout).ok, true);

  const failRun = spawnSync("node", [GATE_SCRIPT, "--head-sha", HEAD_SHA, "--expected-commits", "1"], {
    input,
    encoding: "utf8",
    env: { ...process.env, PR_BODY: `Security review: Independent Gemini 4 Neon high, on ${HEAD_SHA} — 0 findings, PASS` },
  });
  assert.equal(failRun.status, 1);

  const badRun = spawnSync("node", [GATE_SCRIPT], {
    input: "{not json",
    encoding: "utf8",
    env: { ...process.env, PR_BODY: "" },
  });
  assert.equal(badRun.status, 2);
});
