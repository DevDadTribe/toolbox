import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

const GEMINI_COMMIT = "feat: add setting\n\nCo-Authored-By: Gemini 4 Neon <noreply@google.com>";
const CLAUDE_COMMIT = "feat: update ui\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>";
const CODEX_COMMIT = "fix: edge case\n\nCo-Authored-By: OpenAI Codex <codex@openai.com>";

function runSync(args) {
  return spawnSync("python3", [SYNC_SCRIPT, ...args], { encoding: "utf8" });
}

test("sync-rule.py: --plan is read-only, --apply backs up and preserves surrounding text, --verify confirms match", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-sync-"));
  try {
    const fileA = path.join(dir, "CLAUDE.md");
    const fileB = path.join(dir, "AGENTS.md");
    const missingFile = path.join(dir, "GEMINI.md");

    const beforeA = [
      "# Global rules",
      "",
      "## Style",
      "Keep replies short.",
      "",
      "```markdown",
      "## Independent reviews (inside a fenced example — must not be touched)",
      "Example text.",
      "```",
      "",
      "## Independent reviews across projects (old)",
      "Always use Model X.",
      "",
      "## Footer",
      "Stay safe.",
      "",
    ].join("\n");

    const beforeB = [
      "# Agents",
      "",
      "## Independent reviews: old title",
      "Old text.",
      "",
    ].join("\n");

    writeFileSync(fileA, beforeA, "utf8");
    writeFileSync(fileB, beforeB, "utf8");

    const plan = runSync([
      "--rule", RULE_TEMPLATE,
      "--plan",
      "--target", fileA,
      "--target", fileB,
      "--target", missingFile,
      "--json",
    ]);
    assert.equal(plan.status, 0, plan.stderr);
    const planJson = JSON.parse(plan.stdout);
    assert.equal(planJson.results[0].status, "would-update");
    assert.equal(planJson.results[1].status, "would-update");
    assert.equal(planJson.results[2].status, "missing-file");
    assert.equal(readFileSync(fileA, "utf8"), beforeA, "--plan must not modify files");

    const applied = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-test",
      "--target", fileA,
      "--target", fileB,
      "--target", missingFile,
      "--json",
    ]);
    assert.equal(applied.status, 0, applied.stderr);
    const applyJson = JSON.parse(applied.stdout);
    assert.equal(applyJson.results[0].status, "updated");
    assert.equal(applyJson.results[0].rest, "unchanged");
    assert.equal(applyJson.results[1].status, "updated");
    assert.equal(applyJson.results[2].status, "missing-file");

    assert.equal(readFileSync(`${fileA}.bak-test`, "utf8"), beforeA);
    const afterA = readFileSync(fileA, "utf8");
    assert.ok(afterA.includes("## Independent reviews (inside a fenced example — must not be touched)"));
    assert.ok(afterA.includes("## Footer\nStay safe.\n"));
    assert.ok(!afterA.includes("Always use Model X."));

    const verify = runSync([
      "--rule", RULE_TEMPLATE,
      "--verify",
      "--target", fileA,
      "--target", fileB,
      "--target", missingFile,
      "--json",
    ]);
    assert.equal(verify.status, 0, verify.stderr);
    const verifyJson = JSON.parse(verify.stdout);
    assert.equal(verifyJson.results[0].fingerprint, verifyJson.rule_fingerprint);
    assert.equal(verifyJson.results[1].fingerprint, verifyJson.rule_fingerprint);

    // Drift on one file must fail --verify.
    writeFileSync(fileB, `${readFileSync(fileB, "utf8")}\nExtra drifted line.\n`, "utf8");
    const drifted = runSync(["--rule", RULE_TEMPLATE, "--verify", "--target", fileA, "--target", fileB]);
    assert.equal(drifted.status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync-rule.py: skips missing section unless --append-missing and rejects duplicate sections", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-edge-"));
  try {
    const noSection = path.join(dir, "NO_SEC.md");
    const dupFile = path.join(dir, "DUP.md");
    writeFileSync(noSection, "# Rules\n\n## Style\nPlain words.\n", "utf8");
    writeFileSync(
      dupFile,
      "## Independent reviews A\nOne.\n\n## Independent reviews B\nTwo.\n",
      "utf8",
    );

    const skipped = runSync(["--rule", RULE_TEMPLATE, "--apply", "--target", noSection, "--json"]);
    assert.equal(skipped.status, 0);
    assert.equal(JSON.parse(skipped.stdout).results[0].status, "missing-section");

    const appended = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--append-missing",
      "--backup-suffix", ".bak-add",
      "--target", noSection,
      "--json",
    ]);
    assert.equal(appended.status, 0, appended.stderr);
    assert.equal(JSON.parse(appended.stdout).results[0].status, "appended");
    assert.ok(readFileSync(noSection, "utf8").startsWith("# Rules\n\n## Style\nPlain words.\n"));

    const dupResult = runSync(["--rule", RULE_TEMPLATE, "--apply", "--target", dupFile]);
    assert.equal(dupResult.status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-review-family.mjs: enforces cross-family reviewer and blocks same-family or harness leaks", () => {
  const sameFamily = evaluateReview({
    commits: [GEMINI_COMMIT],
    prBody: "Security review: Independent Gemini 4 Neon high, on abc1234 — 0 findings, PASS",
    config: EXAMPLE_CONFIG,
  });
  assert.equal(sameFamily.ok, false);

  const crossFamily = evaluateReview({
    commits: [GEMINI_COMMIT],
    prBody: "Security review: Independent Claude Opus 5.6 high, on abc1234 — 0 findings, PASS",
    config: EXAMPLE_CONFIG,
  });
  assert.equal(crossFamily.ok, true);

  const harnessLeak = evaluateReview({
    commits: [GEMINI_COMMIT],
    prBody: "Security review: Claude Opus 5.6 (via Antigravity), on abc1234 — 0 findings, PASS",
    config: EXAMPLE_CONFIG,
  });
  assert.equal(harnessLeak.ok, false);

  const unnamed = evaluateReview({
    commits: [CLAUDE_COMMIT],
    prBody: "Security review: Independent reviewer, on abc1234 — 0 findings, PASS",
    config: EXAMPLE_CONFIG,
  });
  assert.equal(unnamed.ok, false);
});

test("check-review-family.mjs: two-family PR requires third family or valid dated out-of-usage fallback", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  const twoFamilyCommits = [GEMINI_COMMIT, CLAUDE_COMMIT];

  const byAuthorFamily = evaluateReview({
    commits: twoFamilyCommits,
    prBody: "Security review: Claude Opus 5.6 high, on abc1234 — 0 findings, PASS",
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(byAuthorFamily.ok, false);

  const byThirdFamily = evaluateReview({
    commits: twoFamilyCommits,
    prBody: "Security review: Codex Astra high, on abc1234 — 0 findings, PASS",
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(byThirdFamily.ok, true);

  const validFallback = evaluateReview({
    commits: twoFamilyCommits,
    prBody: [
      "Outside reviewers out of usage: 2026-12-31: Codex quota reached; Grok no active subscription",
      "",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(validFallback.ok, true);

  const expiredFallback = evaluateReview({
    commits: twoFamilyCommits,
    prBody: [
      "Outside reviewers out of usage: 2026-12-20: Codex quota reached; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(expiredFallback.ok, false);

  const invalidCalendarDate = evaluateReview({
    commits: twoFamilyCommits,
    prBody: [
      "Outside reviewers out of usage: 2026-02-30: Codex quota reached; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(invalidCalendarDate.ok, false);

  const quotedFallback = evaluateReview({
    commits: twoFamilyCommits,
    prBody: [
      "> Outside reviewers out of usage: 2026-12-31: Codex quota reached; Grok no active subscription",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(quotedFallback.ok, false);

  const missingFamilyReason = evaluateReview({
    commits: twoFamilyCommits,
    prBody: [
      "Outside reviewers out of usage: 2026-12-31: Codex quota reached",
      "## Review score",
      "| Reviewer | First | Final |",
      "| --- | --- | --- |",
      "| Claude Opus 5.6 high | 8/10 | 9/10 |",
    ].join("\n"),
    config: EXAMPLE_CONFIG,
    now,
  });
  assert.equal(missingFamilyReason.ok, false);
});

test("check-review-family.mjs: blocks missing trailers, hidden markdown, plan-only reviews, and pending rows", () => {
  assert.equal(
    evaluateReview({ commits: ["fix: no trailer"], prBody: "Security review: Claude Opus, on abc1234 — 0 findings", config: EXAMPLE_CONFIG }).ok,
    false,
  );
  assert.equal(
    evaluateReview({
      commits: ["fix: bad\n\nCo-Authored-By: Claude Opus"],
      prBody: "Security review: Gemini Neon, on abc1234 — 0 findings",
      config: EXAMPLE_CONFIG,
    }).ok,
    false,
  );
  assert.equal(
    evaluateReview({
      commits: ["chore: deps\n\nCo-Authored-By: dependabot[bot] <bot@example.com>"],
      prBody: "Security review: Claude Opus, on abc1234 — 0 findings",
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
      prBody: "Security review: Claude Opus 5.6, on abc1234 — 0 findings",
      config: EXAMPLE_CONFIG,
    }).ok,
    true,
  );

  // Hidden markdown must never count.
  for (const hiddenBody of [
    "```md\nSecurity review: Claude Opus 5.6, on abc1234 — 0 findings\n```",
    "<!--\nSecurity review: Claude Opus 5.6, on abc1234 — 0 findings\n-->",
    "Example:\n\n    Security review: Claude Opus 5.6, on abc1234 — 0 findings",
  ]) {
    assert.equal(evaluateReview({ commits: [GEMINI_COMMIT], prBody: hiddenBody, config: EXAMPLE_CONFIG }).ok, false);
  }

  // Plan-only and pending/unscored reviews must not count.
  for (const nonCodeBody of [
    "Security review: Claude Opus 5.6 (plan only), on abc1234 — 0 findings",
    "## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | pending | pending |",
    "## Review score\n| Reviewer | Scope | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | plan | 9/10 |",
    "## Review score\n| Reviewer | First | Final | Notes |\n| --- | --- | --- | --- |\n| Independent reviewer | 8/10 | 9/10 | Checked Claude rules |",
  ]) {
    assert.equal(evaluateReview({ commits: [GEMINI_COMMIT], prBody: nonCodeBody, config: EXAMPLE_CONFIG }).ok, false, nonCodeBody);
  }
});

test("check-review-family.mjs CLI exits 0 on pass, 1 on refusal, and 2 on invalid input", () => {
  const input = `${JSON.stringify({ message: GEMINI_COMMIT, parents: 1 })}\n`;
  const passRun = spawnSync("node", [GATE_SCRIPT, "--json"], {
    input,
    encoding: "utf8",
    env: { ...process.env, PR_BODY: "Security review: Claude Opus 5.6, on abc1234 — 0 findings" },
  });
  assert.equal(passRun.status, 0, passRun.stderr);
  assert.equal(JSON.parse(passRun.stdout).ok, true);

  const failRun = spawnSync("node", [GATE_SCRIPT], {
    input,
    encoding: "utf8",
    env: { ...process.env, PR_BODY: "Security review: Gemini 4 Neon, on abc1234 — 0 findings" },
  });
  assert.equal(failRun.status, 1);

  const badRun = spawnSync("node", [GATE_SCRIPT], {
    input: "{not json",
    encoding: "utf8",
    env: { ...process.env, PR_BODY: "" },
  });
  assert.equal(badRun.status, 2);
});
