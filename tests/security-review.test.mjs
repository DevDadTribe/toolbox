import test from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "../scripts/security-review.mjs";

const sha = "a".repeat(40);
const file = { filename: "skills/demo/SKILL.md" };
const review = { user: { login: "maintainer" }, body: "Security review: " + sha + " — 0 open findings | tools: reviewed exact source and permissions" };
const check = (files, comments = [], count = files.length) => evaluate(
  { head: { sha }, changed_files: count }, files, async () => comments, async login => login === "maintainer"
);

test("only ordinary docs are exempt, including both sides of a rename", async () => {
  assert.equal(await check([{ filename: "README.md" }, { filename: "docs/guide.md" }]), "docs");
  for (const filename of ["AGENTS.md", "SKILL.md", "output-styles/tone.md", ".agents/a.md", "skills/demo/guide.md",
    "tests/demo.mjs", "scripts/demo.sh", ".github/workflows/test.yml", "docs/example.mdx", "unknown"]) {
    assert.equal(await check([{ filename }]), "missing", filename);
  }
  assert.equal(await check([{ filename: "docs/a.md", previous_filename: file.filename }]), "missing");
  await assert.rejects(check([file], [review], 2));
  await assert.rejects(check([]));
});

test("only a maintainer's current review with tool disposition counts", async () => {
  assert.equal(await check([file], [review]), "reviewed");
  for (const comment of [
    { ...review, user: { login: "visitor" } },
    { ...review, body: review.body.replace(sha, "b".repeat(40)) },
    { ...review, body: review.body.split(" |")[0] },
    { ...review, body: review.body.replace("0 open", "1 open") },
    { ...review, body: review.body.replace("reviewed exact source and permissions", "pending") }
  ]) assert.equal(await check([file], [comment]), "missing");
  assert.equal(await check([file], [review, { ...review, body: "Security review: revoked" }]), "missing");
  assert.equal(await check([file], [review, { ...review, user: {login: "visitor"} }]), "reviewed");
});
