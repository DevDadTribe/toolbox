import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { DENY_LIST_PATH, ROOT, collectFiles, loadDenyList } from "./helpers.mjs";

const SELF = "tests/no-secrets.test.mjs";
const BINARY = /\.(png|jpe?g|gif|ico|webp|pdf|woff2?)$/i;

function relative(absolute) {
  return path.relative(ROOT, absolute).split(path.sep).join("/");
}

test("repository contains no likely secret, token, or private machine path", async () => {
  const patterns = [
    ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
    ["API key or token", /\b(?:sk|ghp|gho|ghu|pat|xoxb|xoxp)[-_][A-Za-z0-9_-]{12,}/],
    ["Supabase key", /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{8,}/],
    ["AWS key", /\bAKIA[0-9A-Z]{16}\b/],
    ["JWT", /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
    ["inline bearer", /\bBearer\s+[A-Za-z0-9._~-]{12,}\b/i],
    ["macOS home path", /\/Users\/[A-Za-z0-9._-]+\//],
    ["Windows home path", /[A-Z]:\\Users\\/i],
    ["phone number", /(?:^|[^0-9A-Fa-f])\+?1[ .-]?\(?[2-9][0-9]{2}\)?[ .-]?[0-9]{3}[ .-]?[0-9]{4}(?:[^0-9A-Fa-f]|$)/],
  ];
  const findings = [];
  for (const absolute of await collectFiles(ROOT)) {
    const rel = relative(absolute);
    if (rel === SELF || BINARY.test(rel)) continue;
    const contents = await readFile(absolute, "utf8");
    for (const [label, pattern] of patterns) {
      if (pattern.test(contents)) findings.push(`${rel}: ${label}`);
    }
  }
  assert.deepEqual(findings, []);
});

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

// Split on whitespace, quotes, brackets and separators; keep hyphens, underscores and dots inside
// a token; trim leading/trailing punctuation; also try each token without a file extension.
function tokens(text) {
  const out = new Set();
  for (const raw of text.split(/[\s"'`()[\]{}<>,;:/\\|=]+/)) {
    const token = raw.replace(/^[.*_~#-]+|[.*_~#!?:-]+$/g, "").toLowerCase();
    if (!token) continue;
    out.add(token);
    out.add(token.replace(/\.[a-z0-9]+$/, ""));
  }
  return out;
}

test("repository contains no references to the private repos it was extracted from", async (t) => {
  const deny = await loadDenyList();
  const patterns = [
    ["project rules path", /\.claude\/rules\//],
    ["Vercel project id", /\bprj_[A-Za-z0-9]{12,}\b/],
    ["Vercel team id", /\bteam_[A-Za-z0-9]{12,}\b/],
  ];
  const findings = [];
  for (const absolute of await collectFiles(ROOT)) {
    const rel = relative(absolute);
    if (rel === SELF || BINARY.test(rel)) continue;
    const contents = await readFile(absolute, "utf8");
    for (const [label, pattern] of patterns) {
      if (pattern.test(contents)) findings.push(`${rel}: ${label}`);
    }
    if (!deny) continue;
    for (const token of tokens(contents)) {
      if (deny.tokens.has(sha256(token))) findings.push(`${rel}: private name`);
    }
  }
  assert.deepEqual(findings, []);
  if (!deny) {
    t.diagnostic(`no deny-list at ${DENY_LIST_PATH}; ran the pattern checks only`);
  }
});
