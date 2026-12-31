import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
  return spawnSync("python3", ["-I", "-B", SYNC_SCRIPT, ...args], { encoding: "utf8" });
}

test("sync-rule.py R1, Finding 4 & N4: list-contained unclosed fences, closed list fence with # comment, list+blank+---, and direct parse_top_headings tests", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cmr-r1-"));
  try {
    // 1. Valid complex shapes that must succeed cleanly and keep Deploy safety intact.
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

    // Closed list fence containing a `# install` shell comment (Round 3 finding 4) + list followed by top-level fence.
    const closedListWithComment = path.join(dir, "CLOSED_LIST_COMMENT.md");
    writeFileSync(
      closedListWithComment,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "- ```bash",
        "  # install helper",
        "  echo ok",
        "  ```",
        "- plain item",
        "```bash",
        "echo top-level block right after list",
        "```",
        "",
        "## Deploy safety",
        "NEVER delete prod.",
        "",
      ].join("\n"),
      "utf8",
    );

    const indentedHeadingFile = path.join(dir, "INDENTED_H2.md");
    writeFileSync(
      indentedHeadingFile,
      "# Rules\n\n## Independent reviews (old)\nOld.\n\n  ## Deploy safety\nNEVER delete prod.\n",
      "utf8",
    );

    const twoLineSetextFile = path.join(dir, "SETEXT_2LINE.md");
    writeFileSync(
      twoLineSetextFile,
      "# Rules\n\n## Independent reviews (old)\nOld.\n\nDeploy\nsafety\n======\nNEVER delete prod.\n",
      "utf8",
    );

    const emptyHeadingFile = path.join(dir, "EMPTY_H1.md");
    writeFileSync(
      emptyHeadingFile,
      "# Rules\n\n## Independent reviews (old)\nOld.\n\n#\nNEVER delete prod.\n",
      "utf8",
    );

    // N4: list item with blank line + indented continuation + `---` must NOT stay behind as a heading.
    const listBlankDashFile = path.join(dir, "LIST_BLANK_DASH.md");
    writeFileSync(
      listBlankDashFile,
      [
        "# Rules",
        "",
        "## Independent reviews (old)",
        "- old first line",
        "",
        "  old second line",
        "---",
        "",
        "## Deploy safety",
        "NEVER delete prod.",
        "",
      ].join("\n"),
      "utf8",
    );

    const okRes = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-r1",
      "--target", nestedFenceFile,
      "--target", closedListWithComment,
      "--target", indentedHeadingFile,
      "--target", twoLineSetextFile,
      "--target", emptyHeadingFile,
      "--target", listBlankDashFile,
    ]);
    assert.equal(okRes.status, 0, okRes.stderr + okRes.stdout);
    assert.ok(readFileSync(nestedFenceFile, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(closedListWithComment, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(indentedHeadingFile, "utf8").includes("  ## Deploy safety\nNEVER delete prod.\n"));
    assert.ok(readFileSync(twoLineSetextFile, "utf8").includes("Deploy\nsafety\n======\nNEVER delete prod.\n"));
    assert.ok(readFileSync(emptyHeadingFile, "utf8").includes("#\nNEVER delete prod.\n"));
    assert.ok(!readFileSync(listBlankDashFile, "utf8").includes("old second line"));
    assert.ok(readFileSync(listBlankDashFile, "utf8").includes("## Deploy safety\nNEVER delete prod.\n"));

    // 2. Forgotten unclosed fences inside lists, blank-line lists, ordered lists, quotes, and top-level
    //    must ALL be refused without touching the file.
    const dangerousShapes = [
      [
        "list-indented-fence",
        "## Independent reviews (old)\n- Step one:\n  ```bash\n  echo forgot\n\n## Deploy safety\nNEVER delete prod.\n\n```bash\necho later\n```\n",
      ],
      [
        "list-blank-line-fence",
        "## Independent reviews (old)\n- Step one:\n\n  ```bash\n  echo forgot\n\n## Deploy safety\nNEVER delete prod.\n\n```bash\necho later\n```\n",
      ],
      [
        "ordered-list-fence",
        "## Independent reviews (old)\n1. Step one:\n   ```bash\n   echo forgot\n\n## Deploy safety\nNEVER delete prod.\n\n```bash\necho later\n```\n",
      ],
      [
        "quote-fence",
        "## Independent reviews (old)\n> ```bash\n> echo forgot\n\n## Deploy safety\nNEVER delete prod.\n\n```bash\necho later\n```\n",
      ],
      [
        "top-level-unclosed-before-lang-fence",
        "## Independent reviews (old)\n```\necho forgot\n\n## Deploy safety\nNEVER delete prod.\n\n```bash\necho later\n```\n",
      ],
    ];

    for (const [label, body] of dangerousShapes) {
      const target = path.join(dir, `${label}.md`);
      writeFileSync(target, body, "utf8");
      const failRes = runSync(["--rule", RULE_TEMPLATE, "--apply", "--target", target]);
      assert.equal(failRes.status, 1, `should refuse dangerous shape: ${label}`);
      assert.equal(readFileSync(target, "utf8"), body, `${label}: file must remain untouched`);
    }

    // 3. Direct unit check of parse_top_headings on the three list shapes (proves parser itself rejects them).
    const pyCheck = spawnSync(
      "python3",
      [
        "-I",
        "-B",
        "-c",
        `
import importlib.util, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sync_rule", sys.argv[1])
mod = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = mod
spec.loader.exec_module(mod)
shapes = [
  b"## Independent reviews\\n- Step one:\\n  \`\`\`bash\\n  echo forgot\\n\\n## Deploy\\nNEVER.\\n\\n\`\`\`bash\\necho x\\n\`\`\`\\n",
  b"## Independent reviews\\n- Step one:\\n\\n  \`\`\`bash\\n  echo forgot\\n\\n## Deploy\\nNEVER.\\n\\n\`\`\`bash\\necho x\\n\`\`\`\\n",
  b"## Independent reviews\\n1. Step one:\\n   \`\`\`bash\\n   echo forgot\\n\\n## Deploy\\nNEVER.\\n\\n\`\`\`bash\\necho x\\n\`\`\`\\n",
]
for i, s in enumerate(shapes):
  try:
    mod.parse_top_headings(s)
    raise AssertionError(f"shape {i} should have raised ValueError")
  except ValueError:
    pass
# R4 #6: list followed directly by a ### heading then a top-level fence must reset list state and parse cleanly.
_, _, heads, _ = mod.parse_top_headings(b"## Independent reviews\\n- item\\n### Sub\\n\`\`\`bash\\necho ok\\n\`\`\`\\n## Next\\nKeep.\\n")
assert len(heads) == 2, f"expected 2 headings, got {heads}"
print("PARSE_TOP_HEADINGS_OK")
`,
        SYNC_SCRIPT,
      ],
      { encoding: "utf8" },
    );
    assert.equal(pyCheck.status, 0, pyCheck.stderr + pyCheck.stdout);
    assert.match(pyCheck.stdout, /PARSE_TOP_HEADINGS_OK/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync-rule.py R7/R8/R9/R10/R13/R17/N1: symlinks, CRLF, diff preview, backup collision, rollback & rollback-failure reporting", () => {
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

    const plan = runSync(["--rule", RULE_TEMPLATE, "--plan", "--target", linkFile, "--target", crlfFile]);
    assert.equal(plan.status, 0, plan.stderr);
    assert.match(plan.stdout, /matched heading: ## Independent reviews of code/);
    assert.match(plan.stdout, /-Old text\./);
    assert.equal(readFileSync(crlfFile).toString("utf8"), crlfBefore);

    const applied = runSync([
      "--rule", RULE_TEMPLATE,
      "--apply",
      "--backup-suffix", ".bak-fixed",
      "--target", linkFile,
      "--target", crlfFile,
    ]);
    assert.equal(applied.status, 0, applied.stderr + applied.stdout);
    assert.ok(lstatSync(linkFile).isSymbolicLink());
    assert.ok(readFileSync(realFile, "utf8").includes("## Independent reviews: a different model checks the work"));

    const crlfAfter = readFileSync(crlfFile).toString("utf8");
    assert.ok(crlfAfter.startsWith("# Win\r\n\r\n"));
    assert.ok(crlfAfter.endsWith("\r\n\r\n\r\n## Footer\r\nKeep CRLF.\r\n"));
    assert.equal(crlfAfter.replace(/\r\n/g, "").includes("\n"), false);

    // R10: backup overwrite refused.
    writeFileSync(realFile, "# Shared\n\n## Independent reviews (changed)\nDifferent.\n", "utf8");
    assert.equal(
      runSync(["--rule", RULE_TEMPLATE, "--apply", "--backup-suffix", ".bak-fixed", "--target", linkFile]).status,
      1,
    );
    assert.ok(readFileSync(`${realFile}.bak-fixed`, "utf8").includes("Old text."));

    // N1: read-only directory aborts before modifying first file.
    mkdirSync(roDir);
    const writableFirst = path.join(dir, "FIRST.md");
    const readonlySecond = path.join(roDir, "SECOND.md");
    const firstBefore = "# First\n\n## Independent reviews\nOriginal first.\n";
    writeFileSync(writableFirst, firstBefore, "utf8");
    writeFileSync(readonlySecond, "# Second\n\n## Independent reviews\nOriginal second.\n", "utf8");
    chmodSync(roDir, 0o555);
    assert.equal(
      runSync([
        "--rule", RULE_TEMPLATE,
        "--apply",
        "--backup-suffix", ".bak-n1",
        "--target", writableFirst,
        "--target", readonlySecond,
      ]).status,
      1,
    );
    assert.equal(readFileSync(writableFirst, "utf8"), firstBefore);
    chmodSync(roDir, 0o755);

    // N1: mid-batch rollback test (real restore + accurate JSON fields + rollback-failed reporting).
    const rbA = path.join(dir, "RB_A.md");
    const rbB = path.join(dir, "RB_B.md");
    const rbABefore = "# A\n\n## Independent reviews\nOriginal A.\n";
    const rbBBefore = "# B\n\n## Independent reviews\nOriginal B.\n";
    writeFileSync(rbA, rbABefore, "utf8");
    writeFileSync(rbB, rbBBefore, "utf8");

    const rollbackProbe = spawnSync(
      "python3",
      [
        "-I",
        "-B",
        "-c",
        `
import importlib.util, io, json, sys
from contextlib import redirect_stdout
from pathlib import Path
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sync_rule", sys.argv[1])
mod = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = mod
spec.loader.exec_module(mod)
orig_write = mod.atomic_write_bytes
calls = [0]
def flaky_write(target, content):
  calls[0] += 1
  if calls[0] == 2:
    raise OSError("simulated disk full on file 2")
  return orig_write(target, content)
mod.atomic_write_bytes = flaky_write
buf = io.StringIO()
with redirect_stdout(buf):
  rc = mod.main(["--rule", sys.argv[2], "--apply", "--backup-suffix", ".bak-rb", "--target", sys.argv[3], "--target", sys.argv[4], "--json"])
assert rc == 1
out = json.loads(buf.getvalue())
row0 = out["results"][0]
assert row0["status"] == "rolled-back", row0
assert row0["after"] == row0["before"], row0
assert "backup" not in row0 and "rest" not in row0, row0

# Also test rollback-failed reporting when restore raises OSError.
calls[0] = 0
orig_copy2 = mod.shutil.copy2
def fail_restore(src, dst):
  if str(src).endswith(".bak-rb2"):
    raise OSError("simulated restore failure")
  return orig_copy2(src, dst)
mod.shutil.copy2 = fail_restore
buf2 = io.StringIO()
with redirect_stdout(buf2):
  rc2 = mod.main(["--rule", sys.argv[2], "--apply", "--backup-suffix", ".bak-rb2", "--target", sys.argv[3], "--target", sys.argv[4], "--json"])
assert rc2 == 1
out2 = json.loads(buf2.getvalue())
row0_fail = out2["results"][0]
assert row0_fail["status"].startswith("rollback-failed:"), row0_fail
assert row0_fail["backup"].endswith(".bak-rb2"), row0_fail

# Also test current-file (row1) restore failure reporting when file 2 fails post-write and its own restore raises OSError.
Path(sys.argv[3]).write_text("# A\\n\\n## Independent reviews\\nOriginal A.\\n", encoding="utf-8")
calls[0] = 0
def fail_file2_restore(src, dst):
  if str(src).endswith(".bak-rb3"):
    raise OSError("simulated current-file restore failure")
  return orig_copy2(src, dst)
mod.shutil.copy2 = fail_file2_restore
buf3 = io.StringIO()
with redirect_stdout(buf3):
  rc3 = mod.main(["--rule", sys.argv[2], "--apply", "--backup-suffix", ".bak-rb3", "--target", sys.argv[3], "--target", sys.argv[4], "--json"])
assert rc3 == 1
out3 = json.loads(buf3.getvalue())
row1_fail = out3["results"][1]
assert row1_fail["status"].startswith("rollback-failed:"), row1_fail
assert row1_fail["after"] == "", row1_fail
assert row1_fail["backup"].endswith(".bak-rb3"), row1_fail
print("ROLLBACK_OK")
`,
        SYNC_SCRIPT,
        RULE_TEMPLATE,
        rbA,
        rbB,
      ],
      { encoding: "utf8" },
    );
    assert.equal(rollbackProbe.status, 0, rollbackProbe.stderr + rollbackProbe.stdout);
    assert.match(rollbackProbe.stdout, /ROLLBACK_OK/);
    assert.equal(existsSync(`${rbA}.bak-rb`), false, "deleted backup after clean rollback");
    assert.equal(existsSync(`${rbA}.bak-rb2`), true, "backup kept when rollback fails");

    // R13 & R17: non-UTF-8 aborts before writes, invalid rule rejected on --plan.
    const badUtf8 = path.join(dir, "BINARY.md");
    writeFileSync(badUtf8, Buffer.from([0xff, 0xfe, 0x00, 0x80]));
    assert.equal(
      runSync(["--rule", RULE_TEMPLATE, "--apply", "--backup-suffix", ".bak-r13", "--target", writableFirst, "--target", badUtf8]).status,
      1,
    );
    assert.equal(readFileSync(writableFirst, "utf8"), firstBefore);

    const badRule = path.join(dir, "BAD_RULE.md");
    writeFileSync(badRule, "## Independent reviews\nOne.\n\n## Second heading\nTwo.\n", "utf8");
    assert.equal(runSync(["--rule", badRule, "--plan", "--target", writableFirst]).status, 2);
  } finally {
    try {
      chmodSync(roDir, 0o755);
    } catch {
      // ignore
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-review-family.mjs R2 & N3: exact PASS, unreadable/low score shapes, Review scores, Model col, unknown headers, malformed FAIL lines", () => {
  const passHeader = `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`;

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
    `> ${passHeader}`,
    // Round 3 Finding 2: unreadable / low / alternate-column / alternate-heading score tables with PASS line.
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 2/10 | 2/10 |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 4/10 — not ready |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 4 / 10 |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4 | 4 |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4.25/10 | 4.25/10 |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | n/a |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | pending |`,
    `${passHeader}\n## Review score\n| Model | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 4/10 |`,
    `${passHeader}\n## Review scores\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 4/10 |`,
    `${passHeader}\n## Review score\n| Foo | Bar |\n| --- | --- |\n| Claude Opus 5.6 | 4/10 |`,
    // Round 3 Finding 3 + Round 4 Finding 5 + Round 5: malformed FAIL / needs work / multi-count 0-findings lines block PASS.
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — FAIL\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — 3 must-fix findings, FAIL\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — failing\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — not passing\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — changes requested\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — needs work\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — 0 security findings, 2 must-fix findings open, PASS\n${passHeader}`,
    `Security review: Claude Opus 5.6 on ${HEAD_SHA} — 0 low findings, cannot PASS\n${passHeader}`,
    // Round 4 Finding 3 + Round 5: subheading table, second Review score section, Verdict=FAIL, Status=not run, and pipe table without leading |.
    `${passHeader}\n## Review score\n### Round 2\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 4/10 |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final | Verdict |\n| --- | --- | --- | --- |\n| Claude Opus 5.6 | 9/10 | 9/10 | FAIL |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final | Status |\n| --- | --- | --- | --- |\n| Claude Opus 5.6 | 9/10 | 9/10 | not run |`,
    `${passHeader}\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 9/10 | 9/10 |\n\n## Review score\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 4/10 | 4/10 |`,
    `${passHeader}\n## Review score\nReviewer | First | Final\n--- | --- | ---\nClaude Opus 5.6 | 4/10 | 4/10`,
    // List-indented code blocks hiding a review line must be ignored.
    `- Example:\n  \`\`\`md\n  ${passHeader}\n  \`\`\``,
    `- \`\`\`md\n  ${passHeader}\n  \`\`\``,
    `1. Example:\n\n   \`\`\`md\n   ${passHeader}\n   \`\`\``,
  ];

  for (const body of mustReject) {
    assert.equal(
      evaluateReview({ commits: [GEMINI_COMMIT], prBody: body, config: EXAMPLE_CONFIG, headSha: HEAD_SHA }).ok,
      false,
      `should reject: ${body}`,
    );
  }

  // Round 5: ### Plan review subheading under ## Review score must NOT count as code (table-only or fallback),
  // AND an early 4/10 under ### Plan review must NOT block a 9/10 code review.
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: "## Review score\n### Plan review\n| Reviewer | First | Final |\n| --- | --- | --- |\n| Claude Opus 5.6 | 9/10 | 9/10 |",
      config: EXAMPLE_CONFIG,
    }).ok,
    false,
    "### Plan review 9/10 must not pass as code review",
  );
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: [
        passHeader,
        "## Review score",
        "### Plan review",
        "| Reviewer | First | Final |",
        "| --- | --- | --- |",
        "| Claude Opus 5.6 | 4/10 | 4/10 |",
        "### Code review",
        "| Reviewer | First | Final |",
        "| --- | --- | --- |",
        "| Claude Opus 5.6 | 9/10 | 9/10 |",
      ].join("\n"),
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    true,
    "### Plan review 4/10 must not block a 9/10 code review",
  );

  // Round 5: without --head-sha, `3 must-fix findings open` blocks PASS, and indented score table after list + ### is hidden.
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: `Security review: Claude Opus 5.6 — 3 must-fix findings open\n${passHeader}`,
      config: EXAMPLE_CONFIG,
    }).ok,
    false,
  );
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: [
        "- item",
        "### Heading",
        "## Review score",
        "    | Reviewer | First | Final |",
        "    | --- | --- | --- |",
        "    | Claude Opus 5.6 | 9/10 | 9/10 |",
      ].join("\n"),
      config: EXAMPLE_CONFIG,
    }).ok,
    false,
    "indented score table after list + ### must be hidden",
  );

  // Positive controls: PASS with Review scores + Model column + Notes "none" (R4 #4) + "0 must-fix findings, PASS" beside PASS (R4 #5).
  assert.equal(
    evaluateReview({
      commits: [GEMINI_COMMIT],
      prBody: [
        `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 must-fix findings, PASS`,
        `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS.`,
        "## Review scores",
        "| Model | Final | First | Notes |",
        "| --- | --- | --- | --- |",
        "| Claude Opus 5.6 | 9/10 | 8/10 | none |",
      ].join("\n"),
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    true,
  );
});

test("check-review-family.mjs R3/R4/R5/R6/R14/N2 & CLI", () => {
  const now = new Date("2026-12-31T12:00:00Z");

  // R3, R5, R6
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
    );
  }

  // R4: strict outage phrases + 2+ families + non-finishing reviewer
  for (const fakeOutage of [
    "Codex quota is fine; Grok no active subscription",
    "Codex still has quota; Grok no active subscription",
    "Codex not down; Grok no active subscription",
    "Codex no limit reached; Grok no active subscription",
    "Codex not exhausted; Grok no active subscription",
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
    );
  }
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

  // N2 & R14: fast on padded trailers & 64k blank lines
  const paddedLine = `Co-Authored-By: Gemini 4 Neon${" ".repeat(3500)}<noreply@google.com>`;
  const paddedCommits = Array.from({ length: 20 }, (_, idx) =>
    `feat: c${idx}\n\n${Array.from({ length: 15 }, () => paddedLine).join("\n")}`,
  );
  const t0 = Date.now();
  assert.equal(
    evaluateReview({
      commits: paddedCommits,
      prBody: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS`,
      config: EXAMPLE_CONFIG,
      headSha: HEAD_SHA,
    }).ok,
    true,
  );
  assert.ok(Date.now() - t0 < 250);

  // Merge commit + bot beside AI + CLI exit codes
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

  const input = `${JSON.stringify({ message: GEMINI_COMMIT, parents: 1 })}\n`;
  assert.equal(
    spawnSync("node", [GATE_SCRIPT, "--head-sha", HEAD_SHA, "--expected-commits", "1"], {
      input,
      encoding: "utf8",
      env: { ...process.env, PR_BODY: `Security review: Independent Claude Opus 5.6 high, on ${HEAD_SHA} — 0 findings, PASS` },
    }).status,
    0,
  );
  assert.equal(
    spawnSync("node", [GATE_SCRIPT, "--head-sha", HEAD_SHA, "--expected-commits", "1"], {
      input,
      encoding: "utf8",
      env: { ...process.env, PR_BODY: `Security review: Independent Gemini 4 Neon high, on ${HEAD_SHA} — 0 findings, PASS` },
    }).status,
    1,
  );
  assert.equal(
    spawnSync("node", [GATE_SCRIPT], { input: "{bad", encoding: "utf8", env: { ...process.env, PR_BODY: "" } }).status,
    2,
  );
});
