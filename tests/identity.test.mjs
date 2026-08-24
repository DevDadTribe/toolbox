import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import test from "node:test";

import { DENY_LIST_PATH, ROOT, loadDenyList } from "./helpers.mjs";

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function gitLog(format) {
  return execFileSync("git", ["-C", ROOT, "log", "--all", `--pretty=${format}`], {
    encoding: "utf8",
  })
    .split("\n")
    .map((line) => line.trim().toLowerCase())
    .filter(Boolean);
}

test("git history contains no private commit identity", async (t) => {
  try {
    execFileSync("git", ["-C", ROOT, "rev-parse", "--git-dir"], { stdio: "ignore" });
  } catch {
    t.skip("not a git checkout (e.g. tarball install); nothing to scan");
    return;
  }
  const deny = await loadDenyList();
  if (!deny) {
    t.skip(`no deny-list at ${DENY_LIST_PATH}; this check runs on the maintainer's machine`);
    return;
  }
  const findings = [];
  for (const email of new Set(gitLog("%ae%n%ce"))) {
    if (deny.emails.has(sha256(email))) findings.push("a denied commit email is in the history");
  }
  for (const name of new Set(gitLog("%an%n%cn"))) {
    if (deny.names.has(sha256(name))) findings.push("a denied commit name is in the history");
  }
  assert.deepEqual(findings, [], "a private identity is in the git history; rewrite before pushing");
});
