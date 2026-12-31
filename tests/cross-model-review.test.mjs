import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

test("sync-rule.py R1 & N4: handles nested indented fences, list/quote unclosed fences, indented/empty headings, multi-line Setext, and list+---", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-r1-"));
  try {
    // 1. Code block holding an indented inner code block must not close early and swallow Deploy safety.
    const nestedFenceFile = path.join(dir, "NESTED_FENCE.md");
    writeFileSync(
      nestedFenceFile,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "```markdown",
        "    ```bash",
        "    echo inner",
        "    ```",
        "```",
        "",
        "## Deploy safety",
        "NEVER delete prod.",
        "",
      ].join("\n"),
      "utf8",
    );

    // 2. Indented heading (1-3 spaces) must end the section.
    const indentedHeadingFile = path.join(dir, "INDENTED_H2.md");
    writeFileSync(
      indentedHeadingFile,
      "# Rules\n\n## Independent reviews (old)\nOld.\n\n  ## Deploy safety\nNEVER delete prod.\n",
      "utf8",
    );

    // 3. Two-line Setext title above ===== must preserve BOTH title lines.
    const twoLineSetextFile = path.join(dir, "SETEXT_2LINE.md");
    writeFileSync(
      twoLineSetextFile,
      "# Rules\n\n## Independent reviews (old)\nOld.\n\nDeploy\nsafety\n======\nNEVER delete prod.\n",
      "utf8",
    );

    // 4. Empty `#` heading must end the section.
    const emptyHeadingFile = path.join(dir, "EMPTY_H1.md");
    writeFileSync(
      emptyHeadingFile,
      "# Rules\n\n## Independent reviews (old)\nOld.\n\n#\nNEVER delete prod.\n",
      "utf8",
    );

    // 5. List item with a continuation line followed by `---` must NOT be treated as a Setext heading (N4).
    const listDashFile = path.join(dir, "LIST_DASH.md");
    writeFileSync(
      listDashFile,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "- old first line",
        "  old second line",
        "---",
        "",
        "## Deploy safety",
        "NEVER delete prod.",
        "",
      ].join("\n"),
      "utf8",
    );

    // 6. List-item fence and inline triple backticks.
    const listFenceFile = path.join(dir, "LIST_FENCE.md");
    writeFileSync(
      listFenceFile,
      "# Rules\n\n## Independent reviews (old)\n- ```bash\n  echo test\n  ```\n```inline``` text.\n\n## Deploy safety\nNEVER delete prod.\n",
      "utf8",
    );

    const res = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-r1",
      "--target", nestedFenceFile,
      "--target", indentedHeadingFile,
      "--target", twoLineSetextFile,
      "--target", emptyHeadingFile,
      "--target", listDashFile,
      "--target", listFenceFile,
    ]);
    assert.equal(res.status, 0, res.stderr + res.stdout);
    assert.ok(readFileSync(nestedFenceFile, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(indentedHeadingFile, "utf8").includes("  ## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(twoLineSetextFile, "utf8").includes("Deploy\nsafety\n======\nNEVER delete prod.\n"));
    assert.ok(readFileSync(emptyHeadingFile, "utf8").includes("#\nNEVER delete prod.\n"));
    assert.ok(!readFileSync(listDashFile, "utf8").includes("old second line"), "N4: old list text must be removed");
    assert.ok(readFileSync(listDashFile, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(listFenceFile, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));

    // 7. Unclosed fence inside a list or blockquote followed by a later top-level fence must be refused!
    const unclosedList = path.join(dir, "UNCLOSED_LIST.md");
    const unclosedListBefore = [
      "## Independent reviews (old)",
      "- ```bash",
      "  echo forgot to close",
      "",
      "## Deploy safety",
      "NEVER delete prod.",
      "",
      "```bash",
      "echo later block",
      "```",
      "",
    ].join("\n");
    writeFileSync(unclosedList, unclosedListBefore, "utf8");
    const listFail = runSync(["--rule", RULE_TEMPLATE, "--apply", "--target", unclosedList]);
    assert.equal(listFail.status, 1);
    assert.equal(readFileSync(unclosedList, "utf8"), unclosedListBefore);

    const unclosedQuote = path.join(dir, "UNCLOSED_QUOTE.md");
    const unclosedQuoteBefore = [
      "## Independent reviews (old)",
      "> ```bash",
      "> echo forgot to close",
      "",
      "## Deploy safety",
      "NEVER delete prod.",
      "",
      "```bash",
      "echo later block",
      "```",
      "",
    ].join("\n");
    writeFileSync(unclosedQuote, unclosedQuoteBefore, "utf8");
    const quoteFail = runSync(["--rule", RULE_TEMPLATE, "--apply", "--target", unclosedQuote]);
    assert.equal(quoteFail.status, 1);
    assert.equal(readFileSync(unclosedQuote, "utf8"), unclosedQuoteBefore);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync-rule.py R7/R8/R9/R10/R13/R17/N1: symlinks, CRLF byte-exact, diff preview, backup collision, read-only dir atomicity, invalid rule", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-sync-full-"));
  const roDir = path.join(dir, "readonly");
  try {
    const realFile = path.join(dir, "SHARED.md");
    const linkFile = path.join(dir, "AGENTS.md");
    const crlfFile = path.join(dir, "WINDOWS.md");

    writeFileSync(realFile, "# Shared\n\n## Independent reviews of code\nOld text.\n\n## Tail\nStay.\n", "utf8");
    symlinkSync(realFile, linkFile);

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
    assert.ok(readFileSync(`${realFile}.bak-fixed`, "utf8").includes("Old text."));

    // N1: read-only directory on second target aborts before changing the first file.
    mkdirSync(roDir);
    const writableFirst = path.join(dir, "FIRST.md");
    const readonlySecond = path.join(roDir, "SECOND.md");
    const firstBefore = "# First\n\n## Independent reviews\nOriginal first.\n";
    writeFileSync(writableFirst, firstBefore, "utf8");
    writeFileSync(readonlySecond, "# Second\n\n## Independent reviews\nOriginal second.\n", "utf8");
    chmodSync(roDir, 0o555);
    const roAbort = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-n1",
      "--target", writableFirst,
      "--target", readonlySecond,
    ]);
    assert.equal(roAbort.status, 1);
    assert.equal(readFileSync(writableFirst, "utf8"), firstBefore, "N1: first file must stay untouched when second dir is read-only");
    chmodSync(roDir, 0o755);

    // R13: non-UTF-8 target aborts before changing valid target.
    const badUtf8 = path.join(dir, "BINARY.md");
    writeFileSync(badUtf8, Buffer.from([0xff, 0xfe, 0x00, 0x80]));
    const utf8Abort = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-r13",
      "--target", writableFirst,
      "--target", badUtf8,
    ]);
    assert.equal(utf8Abort.status, 1);
    assert.equal(readFileSync(writableFirst, "utf8"), firstBefore);

    // R17: invalid rule file with a second H2 heading rejected during --plan.
    const badRule = path.join(dir, "BAD_RULE.md");
    writeFileSync(badRule, "## Independent reviews\nOne.\n\n## Second heading\nTwo.\n", "utf8");
    assert.equal(runSync(["--rule", badRule, "--plan", "--target", writableFirst]).status, 2);
  } finally {
    try {
      chmodSync(roDir, 0o755);
    } catch {
      // ignore if not created
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-review-family.mjs R2 & N3: exact PASS verdict, low-score rejection with headSha, mixed verdicts, Final column, list code blocks", () => {
  const mustReject = [
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 4 findings, FAIL`,
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 4 findings, NOT PASS`,
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 4 findings, did not pass`,
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 3 findings, no PASS`,
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 5 findings, FAILS, PASS withheld`,
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 5 findings, rejected; needs changes to pass`,
    `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS 2/10`,
    "Security review: Claude Opus 5.6 — pending",
    "Security review: none; Claude was unavailable",
    "Security review: not reviewed by Claude yet",
    "Security review:\n\nBuilt with Claude Code",
    `> Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
    // R2 part 2: PASS line + low score row must be refused even with headSha.
    [
      `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 | 2/10 | 2/10 |",
    ].join("\n"),
    // N3 mixed verdicts: FAIL line + PASS line on the same commit must be refused.
    [
      `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 3 findings, FAIL`,
      `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
    ].join("\n"),
    // N3 list-indented code block hiding a review line must be ignored.
    [
      "- Example:",
      "  ```md",
      `  Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      "  ```",
    ].join("\n"),
    [
      "- ```md",
      `  Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      "  ```",
    ].join("\n"),
  ];

  for (const body of mustReject) {
    assert.equal(
      evaluateReview({ commits: [GEMINI_COMMIT], prBody: body, config: EXAMPLE_CONFIG, headSha: HEAD_SHA }).ok,
      false,
      `should reject: ${body}`,
    );
  }

  // N3 Final column enforcement in table-only mode (including reversed column order Final | First).
  for (const badTable of [
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 8/10 | n/a |",
    "## Review score\n| Reviewer | Final | First |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 9/10 |",
    "## Review score\n| Reviewer | Final | First |\n| --- | --- | --- |\n| Claude Opus 5.6 | n/a | 9/10 |",
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 0/10 | 0/10 |",
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | due 2027-01-02 | due 2027-01-02 |",
  ]) {
    assert.equal(
      evaluateReview({ commits: [GEMINI_COMMIT], prBody: badTable, config: EXAMPLE_CONFIG }).ok,
      false,
      `should reject table: ${badTable}`,
    );
  }

  // Positive control: exact PASS with optional period and passing score row.
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: [
        `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS.`,
        "## Review score",
        "| Reviewer | Final | First |",
        "| --- | --- | --- |",
        "| Claude Opus 5.6 | 9/10 | 8/10 |",
      ].join("\n"),
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    true,
  );
});

test("check-review-family.mjs R3/R5/R6: enforces head SHA match, expected commit count, and all harness forms", () => {
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${OLD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    false,
  );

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

test("check-review-family.mjs R4: strict outage phrase allow-list, 2+ families, and non-finishing reviewer", () => {
  const now = new Date("2026-12-31T12:00:00Z");

  // Single-family PR cannot self-approve via fallback.
  assert.equal(
    evaluateReview({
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
    }).ok,
    false,
  );

  // Finishing family (Gemini) refused on [Claude, Gemini].
  assert.equal(
    evaluateReview({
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
    }).ok,
    false,
  );

  // Negated or non-approved phrases must ALL be refused.
  for (const fakeOutage of [
    "Codex quota is fine; Grok no active subscription",
    "Codex still has quota; Grok no active subscription",
    "Codex not down; Grok no active subscription",
    "Codex no limit reached; Grok no active subscription",
    "Codex not exhausted; Grok no active subscription",
    "Codex has usage; Grok no active subscription",
  ]) {
    assert.equal(
      evaluateReview({
        commits: [CLAUDE_COMMIT, GEMINI_COMMIT],
        prBody: [
          `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
          `Outside reviewers out of usage: 2026-12-31: ${fakeOutage}`,
          "## Review score",
          "| Reviewer | First | Final |",
          "| --- | --- | --- |",
          "| Claude Opus 5.6 high | 8/10 | 9/10 |",
        ].join("\n"),
        config: EXAMPLE_CONFIG,
        headSha: HEAD_SHA,
        now,
      }).ok,
      false,
      `should reject non-outage wording: ${fakeOutage}`,
    );
  }

  // Approved exact outage phrases + non-finishing family passes.
  assert.equal(
    evaluateReview({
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
    }).ok,
    true,
  );
});

test("check-review-family.mjs R14/N2 & CLI: linear-time on 64k blank lines and padded trailers, plus CLI exit codes", () => {
  const paddedLine = `Co-Authored-By: Gemini 4 Neon${" ".repeat(3500)}<noreply@google.com>`;
  const paddedCommits = Array.from({ length: 20 }, (_, idx) =>
    `feat: c${idx}\n\n${Array.from({ length: 15 }, () => paddedLine).join("\n")}`,
  );
  const startPadded = Date.now();
  const paddedResult = evaluateReview({
    commits: paddedCommits,
    prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
    config: EXAMPLE_CONFIG,
    headSha: HEAD_SHA,
  });
  const paddedMs = Date.now() - startPadded;
  assert.equal(paddedResult.ok, true);
  assert.ok(paddedMs < 250, `N2: padded trailers should parse in <250ms, took ${paddedMs}ms`);

  const hugeBlankCommit = `feat: big\n${"\n".repeat(64000)}Co-Authored-By: Gemini 4 Neon <noreply@google.com>`;
  const startBlank = Date.now();
  assert.equal(
    evaluateReview({
      commits: [hugeBlankCommit],
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    true,
  );
  assert.ok(Date.now() - startBlank < 500);

  // Merge commit + bot beside AI allowed; missing trailer refused.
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
