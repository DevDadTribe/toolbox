#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-or-later
// Writes the "Made by the people behind these tools" section of README.md from
// https://devtribe.ai/products.json. The section is never typed by hand: edit the
// product list on devtribe.ai, then run `npm run made-by`.
//
//   node scripts/made-by.mjs            fetch the list, rewrite README.md and the test copy
//   node scripts/made-by.mjs --check    exit 1 if README.md is out of date
//   node scripts/made-by.mjs --from <file>   read the list from a file (tests, offline)
//
// Exit codes: 0 done or up to date, 1 README is out of date (--check),
// 2 the list could not be read or failed its shape check (README untouched).

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SOURCE_URL = "https://devtribe.ai/products.json";
export const START = "<!-- made-by:start (written by scripts/made-by.mjs from devtribe.ai/products.json; do not edit by hand) -->";
export const END = "<!-- made-by:end -->";
export const UTM_MEDIUM = "toolbox_readme";

// Only our own sites may appear in the README. Anything else in the list is refused.
const ALLOWED_HOSTS = new Set([
  "devtribe.ai",
  "iblusend.com",
  "ibludev.com",
  "bluscriber.com",
  "blucaster.com",
]);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

class ListError extends Error {}

function text(value, label, max = 240) {
  if (typeof value !== "string") throw new ListError(`${label} is not text`);
  const clean = value.replace(/\s+/g, " ").trim();
  if (!clean) throw new ListError(`${label} is empty`);
  if (clean.length > max) throw new ListError(`${label} is longer than ${max} characters`);
  if (/[\u0000-\u001f\u007f]/.test(clean)) throw new ListError(`${label} holds a control character`);
  return clean;
}

function ourUrl(value, label) {
  const raw = text(value, label, 400);
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ListError(`${label} is not a web address`);
  }
  if (url.protocol !== "https:") throw new ListError(`${label} is not https`);
  const host = url.hostname.replace(/^www\./, "");
  if (!ALLOWED_HOSTS.has(host)) throw new ListError(`${label} points at ${url.hostname}, not one of our sites`);
  if (url.username || url.password) throw new ListError(`${label} carries a sign-in`);
  return url;
}

// Markdown would read [ ] ( ) * _ ` < > | \ as formatting. Product words are data, never markup.
function md(value) {
  return value.replace(/[\\`*_[\]()<>|#!]/g, (c) => `\\${c}`);
}

export function parseList(json) {
  let data;
  try {
    data = typeof json === "string" ? JSON.parse(json) : json;
  } catch {
    throw new ListError("the list is not JSON");
  }
  if (!data || typeof data !== "object") throw new ListError("the list is not an object");
  if (data.version !== 1) throw new ListError(`unknown list version ${JSON.stringify(data.version)}`);
  if (!Array.isArray(data.products) || data.products.length === 0) throw new ListError("the list has no products");
  if (data.products.length > 12) throw new ListError("the list has more than 12 products");
  const seen = new Set();
  return data.products.map((p, i) => {
    const at = `product ${i + 1}`;
    if (!p || typeof p !== "object") throw new ListError(`${at} is not an object`);
    const slug = text(p.slug, `${at} slug`, 40);
    if (!/^[a-z0-9-]+$/.test(slug)) throw new ListError(`${at} slug "${slug}" is not a plain slug`);
    if (seen.has(slug)) throw new ListError(`slug "${slug}" is in the list twice`);
    seen.add(slug);
    const url = ourUrl(p.cta?.url, `${slug} cta.url`);
    url.searchParams.set("utm_source", "devtribe");
    url.searchParams.set("utm_medium", UTM_MEDIUM);
    url.searchParams.set("utm_campaign", "toolbox");
    return {
      slug,
      name: text(p.name, `${slug} name`, 40),
      promise: text(p.promise, `${slug} promise`),
      price: text(p.price?.line, `${slug} price.line`, 80),
      href: url.toString(),
    };
  });
}

// A price line may or may not end in a full stop; the README always shows one.
function sentence(value) {
  return /[.!?]$/.test(value) ? value : `${value}.`;
}

export function renderSection(products) {
  const rows = products.map(
    (p) => `- **[${md(p.name)}](${p.href})**: ${md(p.promise)} ${md(sentence(p.price))}`,
  );
  return [
    START,
    "## Made by the people behind these tools",
    "",
    "DevDad builds these tools at [DevTribe Labs](https://devtribe.ai), and we use them every day to",
    "make our own products:",
    "",
    ...rows,
    "",
    END,
  ].join("\n");
}

// Puts the section between the markers. With no markers yet, it goes just above "## More".
export function applySection(readme, section) {
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start !== -1 || end !== -1) {
    if (start === -1 || end === -1 || end < start) throw new Error("README.md has a broken made-by marker pair");
    if (readme.indexOf(START, start + 1) !== -1) throw new Error("README.md has two made-by sections");
    return readme.slice(0, start) + section + readme.slice(end + END.length);
  }
  const anchor = readme.search(/^## More$/m);
  if (anchor === -1) throw new Error('README.md has no "## More" heading to put the section above');
  return `${readme.slice(0, anchor)}${section}\n\n${readme.slice(anchor)}`;
}

async function readList(from) {
  if (from) return readFile(from, "utf8");
  const res = await fetch(SOURCE_URL, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new ListError(`${SOURCE_URL} answered ${res.status}`);
  return res.text();
}

async function main(argv) {
  const check = argv.includes("--check");
  const fromAt = argv.indexOf("--from");
  const from = fromAt === -1 ? null : argv[fromAt + 1];
  if (fromAt !== -1 && !from) {
    console.error("--from needs a file path");
    return 2;
  }
  if (argv.includes("--help")) {
    console.log("usage: node scripts/made-by.mjs [--check] [--from <products.json>]");
    return 0;
  }
  let products;
  let raw;
  try {
    raw = await readList(from);
    products = parseList(raw);
  } catch (err) {
    console.error(`made-by: could not use the product list: ${err.message}. README.md not changed.`);
    return 2;
  }
  const file = path.join(ROOT, "README.md");
  const before = await readFile(file, "utf8");
  const after = applySection(before, renderSection(products));
  if (after === before) {
    console.log(`made-by: README.md is up to date (${products.length} products).`);
    return 0;
  }
  if (check) {
    console.error("made-by: README.md is out of date. Run `npm run made-by` and commit the result.");
    return 1;
  }
  await writeFile(file, after);
  // The tests compare README.md with this saved copy, so they run with no network.
  if (!from) await writeFile(path.join(ROOT, "tests/fixtures/products.json"), raw);
  console.log(`made-by: README.md updated (${products.length} products).`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
