import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set([".git", "node_modules"]);

export async function collectFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await collectFiles(absolute)));
    else if (entry.isFile()) out.push(absolute);
  }
  return out.sort();
}

// The deny-lists used by the private-name and identity checks live OUTSIDE this repository,
// in a gitignored file, and the checks skip when it is absent.
//
// They used to ship here as SHA-256 hashes, on the reasoning that a hash does not spell the
// value out. That reasoning is wrong for this input. The values are short, and every one of
// them is guessable from the public website: an org name, a product name, a founder's email at
// an obvious domain. Hashing an unsalted guessable string does not conceal it — it publishes a
// checker for it. Measured 2026-08-24: five of the ten hashes shipped here fell to a
// nineteen-word candidate list assembled from public pages alone.
//
// So the list moved out. Contributors and CI run every other check and skip these two; the
// maintainer's machine holds the file and gates the push. Format:
//
//   { "emails": ["<sha256>", …], "names": ["<sha256>", …], "tokens": ["<sha256>", …] }
//
// Hash a value with:
//   node -e 'console.log(require("node:crypto").createHash("sha256").update(process.argv[1].toLowerCase()).digest("hex"))' the-value
export const DENY_LIST_PATH = path.join(ROOT, "tests", "private-names.local.json");

export async function loadDenyList() {
  let raw;
  try {
    raw = await readFile(DENY_LIST_PATH, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  const parsed = JSON.parse(raw);
  return {
    emails: new Set(parsed.emails ?? []),
    names: new Set(parsed.names ?? []),
    tokens: new Set(parsed.tokens ?? []),
  };
}
