#!/usr/bin/env node
/**
 * Dependency-free cross-model review gate.
 *
 * Compares model families from commit Co-Authored-By trailers against named code
 * reviewers in a pull request description. Refuses same-family reviews, unnamed
 * reviewers, missing commit trailers, plan-only reviews, and hidden markdown.
 *
 * Exit codes:
 *   0 = pass
 *   1 = refused (cross-model review requirement not met)
 *   2 = invalid usage or input error
 */

import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_CONFIG_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../references/families.example.json",
);

const CO_AUTHOR_LINE = /^\s*co-authored-by:(.*)$/gim;
const FULL_CO_AUTHOR = /^\s*(\S[^<\n]*?)\s*<[^<>\s@]+@[^<>\s]+>\s*$/;
const SECURITY_REVIEW_LINE = /^ {0,3}(?:[>*_+-][ \t]*)*security\s+review[\s*_]*:\s*(.+)$/im;
const OUT_OF_USAGE_LINE = /^ {0,3}(?:[*_+`-][ \t]*)*outside\s+reviewers\s+out\s+of\s+usage[\s*_`]*:\s*(.+)$/gim;
const NOT_COMPLETED = /\b(?:pending|tbd|todo|skipped|unreachable|not\s+run|did\s+not\s+run|no\s+score|cancel+ed|timed\s+out|waiting|fail(?:ed)?)\b/i;
const SCORE_HEADER = /^(?:first|final|score|start|now|round\s*\d+|r\d+)\b/i;
const PLAN_ONLY_EXPLICIT = /\bplan[\s-]+only\b|\bonly\s+(?:the\s+)?plan\b|\bno\s+code\b/i;
const PLAN_CELL = /^plan(?:\s+(?:review|council|round|r\d+|v\d+))?$/i;
const CODE_DEFERRED = /\b(?:before|prior\s+to|without|no)\s+(?:the\s+)?(?:code|diff|implementation)\b|\b(?:code|diff|implementation)\s+(?:comes\s+)?(?:later|next|pending)\b/gi;
const FALLBACK_MAX_DAYS = 7;
const MS_PER_DAY = 86_400_000;

export function compileConfig(rawConfig) {
  if (!rawConfig || typeof rawConfig !== "object" || !rawConfig.families || typeof rawConfig.families !== "object") {
    throw new Error("Config must contain a 'families' object.");
  }
  const families = Object.entries(rawConfig.families).map(([familyName, entry]) => {
    const patterns = Array.isArray(entry) ? entry : entry?.patterns;
    if (!Array.isArray(patterns) || patterns.length === 0) {
      throw new Error(`Family '${familyName}' must define a non-empty patterns array.`);
    }
    return {
      name: familyName,
      regex: new RegExp(`\\b(?:${patterns.join("|")})\\b`, "i"),
    };
  });
  const harnessEntries = Object.entries(rawConfig.harness_family || {}).map(([word, family]) => ({
    word,
    family,
    regex: new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
  }));
  const ignored = new Set(
    (rawConfig.ignore_authors || []).map((name) => String(name).toLowerCase().replace(/\[bot\]$/, "").trim()),
  );
  return { families, harnessEntries, ignored };
}

export function detectFamilies(text, compiled) {
  const found = new Set();
  const value = String(text || "");
  for (const { name, regex } of compiled.families) {
    if (regex.test(value)) found.add(name);
  }
  for (const { family, regex } of compiled.harnessEntries) {
    if (regex.test(value)) found.add(family);
  }
  return found;
}

export function stripHiddenMarkdown(markdown) {
  const withoutComments = String(markdown || "").replace(/<!--[\s\S]*?(?:-->|$)/g, "");
  const kept = [];
  let activeFence = null;

  for (const rawLine of withoutComments.split(/\r?\n/)) {
    const quotePrefix = rawLine.match(/^(?: {0,3}>[ \t]?)*/)[0];
    const quoteDepth = (quotePrefix.match(/>/g) || []).length;
    const content = rawLine.slice(quotePrefix.length);

    if (activeFence) {
      if (quoteDepth < activeFence.depth) {
        activeFence = null;
      } else {
        const close = content.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/);
        if (
          quoteDepth === activeFence.depth &&
          close &&
          close[1][0] === activeFence.char &&
          close[1].length >= activeFence.length
        ) {
          activeFence = null;
        }
        continue;
      }
    }

    const open = content.match(/^ {0,3}(`{3,}|~{3,})/);
    if (open) {
      activeFence = { char: open[1][0], length: open[1].length, depth: quoteDepth };
      continue;
    }

    if (/^(?: {4}|\t)/.test(content)) continue;
    kept.push(rawLine);
  }
  return kept.join("\n");
}

function preserveHarnessNotes(text, compiled) {
  const keepHarness = (inner) => {
    const words = compiled.harnessEntries.filter((h) => h.regex.test(inner)).map((h) => h.word);
    return words.length ? ` ${words.join(" ")} ` : " ";
  };
  let value = String(text || "");
  for (let i = 0; i < 20 && /\([^()]*\)/.test(value); i += 1) {
    value = value.replace(/\(([^()]*)\)/g, (_, inner) => keepHarness(inner));
  }
  value = value.replace(/\((.*)$/, (_, inner) => keepHarness(inner));
  return value.replace(/\)/g, " ").replace(/\s+/g, " ").trim();
}

function isPlanOnly(text) {
  const cleaned = String(text || "")
    .replace(/\s+/g, " ")
    .replace(/\bimplementation\s+plan\b/gi, "plan")
    .replace(CODE_DEFERRED, " ");
  if (!/\bplan\b/i.test(cleaned)) return false;
  return PLAN_ONLY_EXPLICIT.test(cleaned) || !/\b(?:code|diff|build|built|implementation)\b/i.test(cleaned);
}

function dropPlanTaggedNames(text) {
  let result = "";
  let currentNameStart = 0;
  for (const token of String(text || "").split(/(\([^()]*\)|[,;+&/\u2013\u2014]|\band\b)/i)) {
    if (/^\([^()]*\)$/.test(token)) {
      if (isPlanOnly(token)) {
        result = `${result.slice(0, currentNameStart)} `;
      } else {
        result += token;
      }
    } else {
      result += token;
      if (/^(?:[,;+&/\u2013\u2014]|and)$/i.test(token)) {
        currentNameStart = result.length;
      }
    }
  }
  return result;
}

function extractSecurityLineReviewers(visibleBody, compiled) {
  const match = visibleBody.match(SECURITY_REVIEW_LINE);
  if (!match) return { code: [], planOnly: [] };

  const rawLine = match[1].replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
  const cutHead = (value) =>
    value.split(/\s+(?:on|at)\s+|\s[\u2014\u2013]\s|\s--\s|\[|\b[0-9a-f]{7,40}\b|https?:\/\//i)[0];

  const candidateRaw = dropPlanTaggedNames(rawLine);
  const headForStatus = cutHead(candidateRaw);
  if (NOT_COMPLETED.test(headForStatus)) return { code: [], planOnly: [] };

  const splitNames = (value) =>
    cutHead(preserveHarnessNotes(value, compiled))
      .split(/\s*(?:\+|,|;|&|\band\b|\/)\s*/i)
      .map((item) => item.trim())
      .filter(Boolean);

  const allParts = splitNames(rawLine);
  const codeParts = splitNames(candidateRaw);
  if (codeParts.some((part) => isPlanOnly(part) && detectFamilies(part, compiled).size === 0)) {
    return { code: [], planOnly: allParts.filter((p) => detectFamilies(p, compiled).size > 0) };
  }

  const code = codeParts.filter((part) => !isPlanOnly(part));
  const planOnly = allParts.filter((part) => detectFamilies(part, compiled).size > 0 && !code.includes(part));
  return { code, planOnly };
}

function extractSectionTables(visibleBody, headingTitle, compiled) {
  const lines = visibleBody.split(/\r?\n/);
  const headingRegex = new RegExp(`^#{1,6}\\s*${headingTitle}\\b`, "i");
  const start = lines.findIndex((line) => headingRegex.test(line.trim()));
  if (start < 0) return { code: [], planOnly: [] };

  let end = start + 1;
  while (end < lines.length && !/^#{1,6}\s/.test(lines[end].trim())) end += 1;

  const sectionIsPlan = isPlanOnly(lines[start]);
  const code = [];
  const planOnly = [];
  let modelCol = -1;
  let scoreCols = [];

  for (let i = start + 1; i < end; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed.startsWith("|")) {
      modelCol = -1;
      scoreCols = [];
      continue;
    }
    if (/^\|[\s:|-]+\|?$/.test(trimmed)) continue;

    const cells = trimmed
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((cell) => cell.replace(/[`*_]/g, "").trim());

    if (/^(?:reviewer|member|who|name)$/i.test(cells[0] || "")) {
      modelCol = cells.findIndex((cell) => /^model$/i.test(cell));
      scoreCols = cells.map((cell, idx) => (SCORE_HEADER.test(cell) ? idx : -1)).filter((idx) => idx > 0);
      continue;
    }

    if (scoreCols.length === 0) continue;
    if (cells.some((cell) => NOT_COMPLETED.test(cell))) continue;
    if (!scoreCols.some((idx) => /\d/.test(cells[idx] || ""))) continue;

    const named = [cells[0], modelCol > 0 ? cells[modelCol] : ""].filter(Boolean).join(" ");
    const rowIsPlan =
      sectionIsPlan ||
      isPlanOnly(named) ||
      cells.slice(1).some((cell) => PLAN_CELL.test(cell) || PLAN_ONLY_EXPLICIT.test(cell));

    const reviewer = preserveHarnessNotes(named, compiled);
    if (!reviewer) continue;
    if (rowIsPlan) planOnly.push(reviewer);
    else code.push(reviewer);
  }
  return { code, planOnly };
}

function checkOutOfUsageFallback(visibleBody, authorFamilies, scoredReviewers, compiled, now) {
  const matches = [...visibleBody.matchAll(OUT_OF_USAGE_LINE)];
  if (matches.length === 0) return { ok: false, reason: "" };

  const evaluateLine = (rawValue) => {
    const value = rawValue.replace(/[*_`]/g, "").trim();
    const dayMatch = /^\(?(\d{4}-\d{2}-\d{2})\b/.exec(value);
    if (!dayMatch) {
      return "out-of-usage line must begin with a YYYY-MM-DD date";
    }
    const day = dayMatch[1];
    const parsedMs = Date.parse(`${day}T00:00:00Z`);
    const validCalendarDay = !Number.isNaN(parsedMs) && new Date(parsedMs).toISOString().startsWith(day);
    if (!validCalendarDay || parsedMs > now.getTime() || now.getTime() - parsedMs >= (FALLBACK_MAX_DAYS + 1) * MS_PER_DAY) {
      return `out-of-usage date (${day}) must be valid, not in the future, and at most ${FALLBACK_MAX_DAYS} days old`;
    }

    const explained = new Set();
    const body = value.replace(/^\(?[\d-]+\)?[\s:,.\u2013\u2014-]*/, "");
    for (const segment of body.split(";")) {
      const trimmed = segment.trim().replace(/^and\s+/i, "");
      if (!trimmed || /[<>]/.test(trimmed)) continue;
      const [first = "", ...rest] = trimmed.split(/\s+/);
      const hasReasonWord = rest.some((word) => detectFamilies(word, compiled).size === 0 && /[A-Za-z]{3,}/.test(word));
      if (!hasReasonWord) continue;
      for (const fam of detectFamilies(first, compiled)) explained.add(fam);
    }

    const missing = compiled.families
      .map((f) => f.name)
      .filter((fam) => !authorFamilies.has(fam) && !explained.has(fam));
    if (missing.length > 0) {
      return `out-of-usage line is missing a reason for: ${missing.join(", ")}`;
    }
    return "";
  };

  let lastError = "";
  let lineOk = false;
  for (const m of matches) {
    const err = evaluateLine(m[1]);
    if (!err) {
      lineOk = true;
      break;
    }
    lastError = err;
  }
  if (!lineOk) return { ok: false, reason: lastError };

  const scored = scoredReviewers.find((reviewer) => detectFamilies(reviewer, compiled).size > 0);
  if (!scored) {
    return {
      ok: false,
      reason: "out-of-usage fallback still requires a scored row in '## Review score' naming the reviewer model",
    };
  }
  return { ok: true, reviewer: scored };
}

export function parseCommitsInput(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return [];
  const normalizeEntry = (entry) => {
    if (typeof entry === "string") return { message: entry, parents: 1 };
    if (entry && typeof entry === "object") {
      const message = entry.message ?? entry.m;
      const parents = entry.parents ?? entry.p ?? 1;
      if (typeof message === "string") return { message, parents: Number(parents) };
    }
    throw new Error("Each commit entry must be a string or an object with a string 'message' field.");
  };

  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("JSON commits input must be an array.");
    return parsed.map(normalizeEntry);
  }
  return trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => normalizeEntry(JSON.parse(line)));
}

export function evaluateReview({ commits, prBody, config, now = new Date() }) {
  const compiled = compileConfig(config);
  const commitList = (Array.isArray(commits) ? commits : [commits]).map((entry) =>
    typeof entry === "string"
      ? { message: entry, parents: 1 }
      : { message: String(entry?.message ?? entry?.m ?? ""), parents: Number(entry?.parents ?? entry?.p ?? 1) },
  );

  const authorFamilies = new Set();
  const authorNames = [];
  const malformed = [];
  const unknown = [];
  const missingAuthor = [];
  const onlyIgnored = [];
  let nonMergeCount = 0;

  for (const commit of commitList) {
    if (commit.parents > 1) continue;
    nonMergeCount += 1;
    const subject = commit.message.split(/\r?\n/, 1)[0].slice(0, 80) || "(empty commit message)";
    const commitFamilies = new Set();
    let sawIgnored = false;
    let sawUnknown = false;

    for (const match of commit.message.matchAll(CO_AUTHOR_LINE)) {
      const full = FULL_CO_AUTHOR.exec(match[1]);
      if (!full) {
        malformed.push(match[0].trim());
        continue;
      }
      const name = full[1].trim();
      const normalizedBot = name.toLowerCase().replace(/\[bot\]$/, "").trim();
      if (compiled.ignored.has(normalizedBot)) {
        sawIgnored = true;
        continue;
      }
      const fams = detectFamilies(name, compiled);
      if (fams.size === 0) {
        sawUnknown = true;
        if (!unknown.includes(name)) unknown.push(name);
        continue;
      }
      authorNames.push(name);
      for (const fam of fams) {
        commitFamilies.add(fam);
        authorFamilies.add(fam);
      }
    }

    if (commitFamilies.size === 0 && !sawUnknown) {
      if (sawIgnored) onlyIgnored.push(subject);
      else missingAuthor.push(subject);
    }
  }

  if (malformed.length > 0) {
    return {
      ok: false,
      reason: `Malformed Co-Authored-By trailer: ${malformed.slice(0, 3).join(" | ")}. Use 'Co-Authored-By: <Model Name> <email>'.`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }
  if (unknown.length > 0) {
    return {
      ok: false,
      reason: `Unknown co-author(s): ${unknown.join(", ")}. Add the model to your review families config (or ignore_authors if it is a bot).`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }
  if (nonMergeCount === 0 || missingAuthor.length > 0) {
    const detail = missingAuthor.length ? ` Missing on: ${missingAuthor.slice(0, 3).join(" | ")}.` : "";
    return {
      ok: false,
      reason: `Every non-merge commit must include a Co-Authored-By trailer naming the model that wrote it.${detail}`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }
  if (onlyIgnored.length > 0) {
    return {
      ok: false,
      reason: `Commit(s) name only an ignored bot/automation author without an AI model: ${onlyIgnored.slice(0, 3).join(" | ")}.`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }

  const visibleBody = stripHiddenMarkdown(prBody);
  const security = extractSecurityLineReviewers(visibleBody, compiled);
  const scoreTable = extractSectionTables(visibleBody, "review score", compiled);
  const councilTable = extractSectionTables(visibleBody, "council review", compiled);

  const codeReviewers = [...security.code, ...scoreTable.code, ...councilTable.code];
  const scoredReviewers = [...scoreTable.code, ...councilTable.code];
  const planOnlyReviewers = [...security.planOnly, ...scoreTable.planOnly, ...councilTable.planOnly];

  const resolved = codeReviewers.map((name) => ({
    name,
    families: [...detectFamilies(name, compiled)],
  }));

  const independent = resolved.find(
    (item) => item.families.length > 0 && item.families.every((fam) => !authorFamilies.has(fam)),
  );
  if (independent) {
    return {
      ok: true,
      reason: `PASS: authored by ${[...authorFamilies].join("+")}; independent cross-family reviewer: ${independent.name} [${independent.families.join("+")}].`,
      authorFamilies: [...authorFamilies],
      reviewers: resolved,
    };
  }

  const fallback = checkOutOfUsageFallback(visibleBody, authorFamilies, scoredReviewers, compiled, now);
  if (fallback.ok) {
    return {
      ok: true,
      reason: `PASS (out-of-usage fallback): authored by ${[...authorFamilies].join("+")}; scored reviewer: ${fallback.reviewer}.`,
      authorFamilies: [...authorFamilies],
      reviewers: resolved,
    };
  }

  const listed = resolved.length
    ? resolved.map((r) => `${r.name} [${r.families.join("+") || "no family named"}]`).join("; ")
    : "none";
  const planNote = planOnlyReviewers.length
    ? ` Ignored plan-only review(s): ${planOnlyReviewers.join("; ")}.`
    : "";
  const fallbackNote = fallback.reason ? ` Fallback rejected: ${fallback.reason}.` : "";

  return {
    ok: false,
    reason: `REFUSED: no independent cross-family code reviewer found for author family (${[...authorFamilies].join("+")}). Authors: ${authorNames.join(", ")}. Reviewers: ${listed}.${planNote}${fallbackNote}`,
    authorFamilies: [...authorFamilies],
    reviewers: resolved,
  };
}

function parseCliArgs(argv) {
  const args = {
    configPath: null,
    commitsPath: null,
    prBodyPath: null,
    now: null,
    asJson: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--config") args.configPath = argv[++i];
    else if (flag === "--commits") args.commitsPath = argv[++i];
    else if (flag === "--pr-body") args.prBodyPath = argv[++i];
    else if (flag === "--now") args.now = argv[++i];
    else if (flag === "--json") args.asJson = true;
    else if (flag === "--help" || flag === "-h") {
      console.log(
        "Usage: node check-review-family.mjs [--config <families.json>] [--commits <file>] [--pr-body <file>] [--now YYYY-MM-DD] [--json]",
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${flag}`);
    }
  }
  return args;
}

const isCli = (() => {
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1] || "")).href;
  } catch {
    return false;
  }
})();

if (isCli) {
  try {
    const args = parseCliArgs(process.argv.slice(2));
    const configRaw = args.configPath
      ? readFileSync(args.configPath, "utf8")
      : process.env.REVIEW_FAMILIES_JSON || readFileSync(DEFAULT_CONFIG_PATH, "utf8");
    const config = JSON.parse(configRaw);

    const commitsRaw = args.commitsPath ? readFileSync(args.commitsPath, "utf8") : readFileSync(0, "utf8");
    const commits = parseCommitsInput(commitsRaw);

    const prBody = args.prBodyPath ? readFileSync(args.prBodyPath, "utf8") : process.env.PR_BODY;
    if (prBody === undefined) {
      console.error("Error: provide PR body via --pr-body <file> or PR_BODY env var.");
      process.exit(2);
    }

    const now = args.now ? new Date(`${args.now}T12:00:00Z`) : new Date();
    if (Number.isNaN(now.getTime())) {
      console.error(`Error: invalid --now date: ${args.now}`);
      process.exit(2);
    }

    const verdict = evaluateReview({ commits, prBody, config, now });
    if (args.asJson) {
      console.log(JSON.stringify(verdict, null, 2));
    } else {
      console.log(verdict.reason);
    }
    process.exit(verdict.ok ? 0 : 1);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(2);
  }
}
