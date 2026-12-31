#!/usr/bin/env node
/**
 * Dependency-free cross-model review gate.
 *
 * Compares model families from commit Co-Authored-By trailers against named code
 * reviewers in a pull request description. Refuses same-family reviews, stale commit
 * reviews, failed/pending reviews, low or unreadable scores, unnamed reviewers,
 * missing commit trailers, plan-only reviews, and text hidden in markdown fences or
 * HTML comments.
 *
 * Note: because a PR author writes both commit trailers and the PR body, this gate
 * checks an attestation/claim, not cryptographic proof that a review ran. Pair it
 * with a maintainer review comment or branch protection for high-trust repositories.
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

const MAX_LINE_LEN = 4096;
const EMAIL_RE = /^[^<>\s@]+@[^<>\s]+$/;
const SECURITY_LINE_PREFIX = /^ {0,3}(?:[*_+-][ \t]*)*security[ \t]+review[ \t*_]*:[ \t]*(.+)$/i;
// Strict documented format: <reviewer>, on <40-char-sha> — <N> finding(s), PASS
const SECURITY_LINE_STRUCT = /^(.+?)(?:,)?[ \t]+on[ \t]+([0-9a-f]{40})(?:[ \t]*(?:\u2014|\u2013|--|-)[ \t]*|[ \t]+)(\d+)[ \t]+findings?(?:[ \t]*[,;][ \t]*|[ \t]+)(.+)$/i;
const EXACT_PASS_OUTCOME = /^PASS\.?$/i;
const FAIL_SIGNAL = /\b(?:fail(?:s|ed|ing)?|not[ \t]+pass(?:ing)?|did[ \t]+not[ \t]+pass|no[ \t]+pass|cannot[ \t]+pass|reject(?:ed)?|changes[ \t]+requested|blocked|withheld)\b|\b[1-9]\d*[ \t]+must-fix\b/i;
const OUT_OF_USAGE_PREFIX = /^ {0,3}(?:[*_+`-][ \t]*)*outside[ \t]+reviewers[ \t]+out[ \t]+of[ \t]+usage[ \t*_`]*:[ \t]*(.+)$/i;
const NOT_COMPLETED = /\b(?:pending|tbd|todo|skipped|unreachable|not[ \t]+run|did[ \t]+not[ \t]+run|no[ \t]+score|cancel+ed|timed[ \t]+out|waiting|fail(?:s|ed)?|blocked|unavailable|none|not[ \t]+reviewed|no[ \t]+review)\b/i;
const SCORE_HEADER = /^(?:first|final|score|start|now|round[ \t]*\d+|r\d+)\b/i;
const SCORE_VALUE = /^(10(?:\.0+)?|[0-9](?:\.\d+)?)\/10$/;
const PLAN_ONLY_EXPLICIT = /\bplan[\s-]+only\b|\bonly[ \t]+(?:the[ \t]+)?plan\b|\bno[ \t]+code\b/i;
const PLAN_CELL = /^plan(?:[ \t]+(?:review|council|round|r\d+|v\d+))?$/i;
const CODE_DEFERRED = /\b(?:before|prior[ \t]+to|without|no)[ \t]+(?:the[ \t]+)?(?:code|diff|implementation)\b|\b(?:code|diff|implementation)[ \t]+(?:comes[ \t]+)?(?:later|next|pending)\b/gi;
// Strict allow-list of exact outage reasons so negations like "not exhausted" or "quota is fine" are refused.
const ALLOWED_OUTAGE_PHRASES = new Set([
  "out of usage",
  "no usage",
  "quota reached",
  "quota exhausted",
  "usage limit reached",
  "rate limited",
  "no active subscription",
  "no subscription",
  "offline",
  "provider down",
  "service unavailable",
  "not configured",
]);
const FALLBACK_MAX_DAYS = 7;
const DEFAULT_MIN_SCORE = 7;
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
  const minScore = Number.isFinite(Number(rawConfig.min_score)) ? Number(rawConfig.min_score) : DEFAULT_MIN_SCORE;
  return { families, harnessEntries, ignored, minScore };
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

function leadingCols(text) {
  let cols = 0;
  for (const ch of text) {
    if (ch === " ") cols += 1;
    else if (ch === "\t") cols += 4 - (cols % 4);
    else break;
  }
  return cols;
}

function textWidth(text) {
  let cols = 0;
  for (const ch of text) {
    if (ch === "\t") cols += 4 - (cols % 4);
    else cols += 1;
  }
  return cols;
}

export function stripHiddenMarkdown(markdown) {
  const withoutComments = String(markdown || "").replace(/<!--[\s\S]*?(?:-->|$)/g, "");
  const kept = [];
  let activeFence = null; // { char, length, depth, minIndent, inList }
  let inList = false;
  let listCol = 0;
  let sawBlankInList = false;

  for (const rawLine of withoutComments.split(/\r?\n/)) {
    const quotePrefix = rawLine.match(/^(?: {0,3}>[ \t]?)*/)[0];
    const quoteDepth = (quotePrefix.match(/>/g) || []).length;
    const content = rawLine.slice(quotePrefix.length);
    const indent = leadingCols(content);
    const trimmed = content.trimStart();

    if (activeFence) {
      if (quoteDepth < activeFence.depth || (activeFence.inList && trimmed && indent < activeFence.minIndent)) {
        activeFence = null;
      } else {
        if (trimmed && quoteDepth === activeFence.depth && indent <= activeFence.minIndent + 3) {
          const close = trimmed.match(/^(`{3,}|~{3,})[ \t]*$/);
          if (close && close[1][0] === activeFence.char && close[1].length >= activeFence.length) {
            activeFence = null;
          }
        }
        continue;
      }
    }

    if (!trimmed) {
      if (inList) sawBlankInList = true;
      kept.push(rawLine);
      continue;
    }

    if (inList) {
      if (quoteDepth > 0 || indent < listCol) {
        if (
          quoteDepth > 0 ||
          sawBlankInList ||
          /^ {0,3}#{1,6}(?:[ \t]|$)/.test(content) ||
          (indent <= 3 && /^(?:(`{3,})[^`]*$|(~{3,}).*$)/.test(trimmed))
        ) {
          inList = false;
          listCol = 0;
          sawBlankInList = false;
        }
      } else {
        sawBlankInList = false;
      }
    }

    // List item line (may also open a fenced code block directly, e.g. `- ```md`).
    const listMatch = content.match(/^([ \t]{0,3})(?:[-+*]|\d{1,9}[.)])([ \t]+|$)/);
    if (listMatch) {
      const markerCol = textWidth(content.slice(0, listMatch[0].length));
      const after = content.slice(listMatch[0].length);
      const afterIndent = leadingCols(after);
      const afterTrim = after.trimStart();
      if (afterIndent <= 3) {
        const open = afterTrim.match(/^(?:(`{3,})[^`]*$|(~{3,}).*$)/);
        if (open) {
          const mark = open[1] || open[2];
          activeFence = { char: mark[0], length: mark.length, depth: quoteDepth, minIndent: markerCol, inList: true };
          inList = true;
          listCol = markerCol;
          sawBlankInList = false;
          continue;
        }
      }
      inList = true;
      listCol = markerCol;
      sawBlankInList = false;
      kept.push(rawLine);
      continue;
    }

    const baseCol = inList ? listCol : 0;
    if (indent <= baseCol + 3) {
      const open = trimmed.match(/^(?:(`{3,})[^`]*$|(~{3,}).*$)/);
      if (open) {
        const mark = open[1] || open[2];
        activeFence = { char: mark[0], length: mark.length, depth: quoteDepth, minIndent: baseCol, inList };
        continue;
      }
    }

    // Indented code block (4+ spaces outside a list continuation).
    if (!inList && /^(?: {4}|\t)/.test(content)) continue;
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
  return value.replace(/\)/g, " ").replace(/[ \t]+/g, " ").trim();
}

function isPlanOnly(text) {
  const cleaned = String(text || "")
    .replace(/[ \t]+/g, " ")
    .replace(/\bimplementation[ \t]+plan\b/gi, "plan")
    .replace(CODE_DEFERRED, " ");
  if (!/\bplan\b/i.test(cleaned)) return false;
  return PLAN_ONLY_EXPLICIT.test(cleaned) || !/\b(?:code|diff|build|built|implementation)\b/i.test(cleaned);
}

function parseCoAuthorTrailer(payload) {
  // Linear O(n) parser using trim + lastIndexOf('<') so padded whitespace never backtracks.
  const trimmed = payload.trim();
  if (!trimmed.endsWith(">")) return null;
  const lt = trimmed.lastIndexOf("<");
  if (lt <= 0) return null;
  const name = trimmed.slice(0, lt).trim();
  const email = trimmed.slice(lt + 1, -1);
  if (!name || name.includes("\n") || !EMAIL_RE.test(email)) return null;
  return name;
}

function extractSecurityLineReviewers(visibleBody, compiled, headSha) {
  const code = [];
  const planOnly = [];
  const rejected = [];
  let hasFailedHeadVerdict = false;
  const headLower = headSha ? headSha.toLowerCase() : null;
  const headShort = headLower ? headLower.slice(0, 7) : null;

  for (const rawLine of visibleBody.split(/\r?\n/)) {
    if (rawLine.length > MAX_LINE_LEN) continue;
    const prefixMatch = rawLine.match(SECURITY_LINE_PREFIX);
    if (!prefixMatch) continue;

    const clean = prefixMatch[1].replace(/[`*_]/g, "").replace(/[ \t]+/g, " ").trim();
    const struct = clean.match(SECURITY_LINE_STRUCT);
    if (!struct) {
      const mentionsHead = headLower && (clean.toLowerCase().includes(headLower) || clean.toLowerCase().includes(headShort));
      // Only allow the narrow single-count form `... on <sha> — 0 [word] findings, PASS[.]`
      // so multi-count lines like `0 security findings, 2 must-fix findings open, PASS` still fail.
      const isClearZeroPass =
        /(?:^|[ \t])(?:on[ \t]+[0-9a-f]{7,40}[ \t]*(?:\u2014|\u2013|--|-)[ \t]*)0[ \t]+(?:[a-z-]+[ \t]+)?findings?[ \t]*,[ \t]*pass\.?$/i.test(
          clean,
        ) && !FAIL_SIGNAL.test(clean);
      if (!isClearZeroPass && ((headLower && mentionsHead) || (!headLower && FAIL_SIGNAL.test(clean)))) {
        hasFailedHeadVerdict = true;
      }
      rejected.push("Security review line must match 'Security review: <Model>, on <40-char-sha> — <n> findings, PASS'");
      continue;
    }

    const reviewerRaw = struct[1].trim();
    const reviewedSha = struct[2].toLowerCase();
    const outcome = struct[4].trim();
    const matchesTargetSha = !headLower || reviewedSha === headLower;

    if (headLower && !matchesTargetSha) {
      rejected.push(`Security review covers commit ${reviewedSha.slice(0, 10)}, not PR head ${headLower.slice(0, 10)}`);
      continue;
    }

    if (NOT_COMPLETED.test(reviewerRaw) || !EXACT_PASS_OUTCOME.test(outcome)) {
      if (matchesTargetSha) hasFailedHeadVerdict = true;
      rejected.push(`Security review outcome must be exact 'PASS', got '${outcome}'`);
      continue;
    }

    if (isPlanOnly(reviewerRaw)) {
      const planName = preserveHarnessNotes(reviewerRaw, compiled);
      if (planName && detectFamilies(planName, compiled).size > 0) planOnly.push(planName);
      continue;
    }

    // Check the entire reviewer segment (inside AND outside parens) for harness words so
    // forms like "Claude Opus on Antigravity" or "Claude Opus — via Antigravity" are caught.
    const harnessWords = compiled.harnessEntries.filter((h) => h.regex.test(reviewerRaw)).map((h) => h.word);
    const cleanedReviewer = preserveHarnessNotes(reviewerRaw, compiled);
    const parts = cleanedReviewer
      .split(/[ \t]*(?:\+|,|;|&|\band\b|\/)[ \t]*/i)
      .map((item) => item.trim())
      .filter(Boolean);

    for (const part of parts) {
      const withHarness = harnessWords.length ? `${part} ${harnessWords.join(" ")}` : part;
      code.push({ name: part, detectText: withHarness, sha: reviewedSha });
    }
  }
  return { code, planOnly, rejected, hasFailedHeadVerdict };
}

function parseScoreNumber(cell) {
  const match = String(cell || "").trim().match(SCORE_VALUE);
  return match ? Number(match[1]) : null;
}

function extractSectionTables(visibleBody, headingPattern, compiled, minScore) {
  const lines = visibleBody.split(/\r?\n/);
  const headingRegex = new RegExp(`^(#{1,6})[ \\t]+${headingPattern}\\b`, "i");
  const code = [];
  const planOnly = [];
  const badRows = [];
  const tableProblems = [];

  for (let start = 0; start < lines.length; start += 1) {
    if (lines[start].length > MAX_LINE_LEN) continue;
    const hMatch = lines[start].trim().match(headingRegex);
    if (!hMatch) continue;
    const sectionLevel = hMatch[1].length;

    let end = start + 1;
    while (end < lines.length) {
      const nextHeading = lines[end].trim().match(/^(#{1,6})[ \t]+/);
      if (nextHeading && nextHeading[1].length <= sectionLevel) break;
      end += 1;
    }

    const sectionIsPlan = isPlanOnly(lines[start]);
    let subsectionIsPlan = false;
    let inTable = false;
    let sawValidHeader = false;
    let modelCol = -1;
    let scoreCols = [];
    let statusCols = [];
    let finalScoreCol = -1;

    for (let i = start + 1; i < end; i += 1) {
      if (lines[i].length > MAX_LINE_LEN) continue;
      const trimmed = lines[i].trim();
      if (/^#{1,6}[ \t]+/.test(trimmed)) {
        subsectionIsPlan = isPlanOnly(trimmed);
        inTable = false;
        sawValidHeader = false;
        modelCol = -1;
        scoreCols = [];
        statusCols = [];
        finalScoreCol = -1;
        continue;
      }
      if (!trimmed.startsWith("|")) {
        if (trimmed.includes("|")) {
          tableProblems.push("review score table line contains '|' without a leading '|'");
        }
        inTable = false;
        sawValidHeader = false;
        modelCol = -1;
        scoreCols = [];
        statusCols = [];
        finalScoreCol = -1;
        continue;
      }
      if (/^\|[\s:|-]+\|?$/.test(trimmed)) continue;

      const cells = trimmed
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((cell) => cell.replace(/[`*_]/g, "").trim());

      if (!inTable) {
        inTable = true;
        if (/^(?:reviewer|member|who|name|model)$/i.test(cells[0] || "")) {
          modelCol = cells.findIndex((cell, idx) => idx > 0 && /^model$/i.test(cell));
          scoreCols = cells.map((cell, idx) => (SCORE_HEADER.test(cell) ? idx : -1)).filter((idx) => idx > 0);
          statusCols = cells
            .map((cell, idx) => (/^(?:verdict|status|outcome|result)\b/i.test(cell) ? idx : -1))
            .filter((idx) => idx > 0);
          const explicitFinal = cells.findIndex((cell, idx) => idx > 0 && /^final\b/i.test(cell));
          finalScoreCol = explicitFinal > 0 ? explicitFinal : scoreCols.length ? scoreCols[scoreCols.length - 1] : -1;
          if (finalScoreCol > 0) {
            sawValidHeader = true;
          } else {
            tableProblems.push("review score table is missing a recognized score column (First, Final, Score, or Round N)");
          }
        } else {
          tableProblems.push(`review score table has unrecognized first column header '${cells[0] || ""}'`);
        }
        continue;
      }

      if (!sawValidHeader || finalScoreCol < 0) continue;

      const namedRaw = [cells[0], modelCol > 0 ? cells[modelCol] : ""].filter(Boolean).join(" ");
      const rowIsPlan =
        sectionIsPlan ||
        subsectionIsPlan ||
        isPlanOnly(namedRaw) ||
        cells.slice(1).some((cell) => PLAN_CELL.test(cell) || PLAN_ONLY_EXPLICIT.test(cell));
      const harnessWords = compiled.harnessEntries.filter((h) => h.regex.test(namedRaw)).map((h) => h.word);
      const reviewer = preserveHarnessNotes(namedRaw, compiled);
      if (!reviewer) continue;

      const detectText = harnessWords.length ? `${reviewer} ${harnessWords.join(" ")}` : reviewer;

      if (rowIsPlan) {
        planOnly.push(reviewer);
        continue;
      }

      const finalCell = cells[finalScoreCol] || "";
      const finalScore = parseScoreNumber(finalCell);
      // Inspect reviewer/model, Final score, and Verdict/Status/Outcome/Result cells (never Notes).
      const checkedCells = [
        cells[0] || "",
        modelCol > 0 ? cells[modelCol] || "" : "",
        finalCell,
        ...statusCols.map((idx) => cells[idx] || ""),
      ];
      const hasNotCompleted = checkedCells.some((cell) => NOT_COMPLETED.test(cell));

      if (hasNotCompleted || finalScore === null) {
        badRows.push({ name: reviewer, detectText, detail: finalCell || "missing Final score" });
        continue;
      }

      if (finalScore < minScore) {
        badRows.push({ name: reviewer, detectText, detail: `${finalScore}/10 (< ${minScore}/10)` });
        continue;
      }

      code.push({ name: reviewer, detectText, score: finalScore });
    }
    start = end - 1;
  }
  return { code, planOnly, badRows, tableProblems };
}

function checkOutOfUsageFallback(
  visibleBody,
  authorFamilies,
  lastCommitFamilies,
  scoredReviewers,
  securityCodeReviewers,
  requireHeadMatch,
  compiled,
  now,
) {
  const lines = [];
  for (const rawLine of visibleBody.split(/\r?\n/)) {
    if (rawLine.length > MAX_LINE_LEN) continue;
    if (/^[ \t]*>/.test(rawLine)) continue;
    const match = rawLine.match(OUT_OF_USAGE_PREFIX);
    if (match) lines.push(match[1]);
  }
  if (lines.length === 0) return { ok: false, reason: "" };

  // Only valid when 2+ model families authored commits on the branch (chat switched mid-task).
  if (authorFamilies.size < 2) {
    return {
      ok: false,
      reason: "out-of-usage fallback applies only when two or more model families wrote commits on the branch",
    };
  }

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
      const trimmed = segment.trim().replace(/^and[ \t]+/i, "");
      if (!trimmed || /[<>]/.test(trimmed)) continue;
      const [first = "", ...rest] = trimmed.split(/[ \t]+/);
      const phrase = rest
        .join(" ")
        .toLowerCase()
        .replace(/\.+$/, "")
        .replace(/[ \t]+/g, " ")
        .trim();
      if (!ALLOWED_OUTAGE_PHRASES.has(phrase)) continue;
      for (const fam of detectFamilies(first, compiled)) explained.add(fam);
    }

    const missing = compiled.families
      .map((f) => f.name)
      .filter((fam) => !authorFamilies.has(fam) && !explained.has(fam));
    if (missing.length > 0) {
      return `out-of-usage line is missing an approved outage phrase for: ${missing.join(", ")}`;
    }
    return "";
  };

  let lastError = "";
  let lineOk = false;
  for (const rawValue of lines) {
    const err = evaluateLine(rawValue);
    if (!err) {
      lineOk = true;
      break;
    }
    lastError = err;
  }
  if (!lineOk) return { ok: false, reason: lastError };

  // Fallback reviewer must be scored AND must not belong to the family that finished the work.
  // When headSha is enforced, the fallback reviewer's family must also appear on the headSha Security review line.
  const headSecurityFamilies = new Set();
  for (const item of securityCodeReviewers) {
    for (const fam of detectFamilies(item.detectText, compiled)) headSecurityFamilies.add(fam);
  }
  const eligible = scoredReviewers.find((item) => {
    const fams = detectFamilies(item.detectText, compiled);
    if (fams.size === 0) return false;
    if (![...fams].every((fam) => !lastCommitFamilies.has(fam))) return false;
    if (requireHeadMatch && ![...fams].every((fam) => headSecurityFamilies.has(fam))) return false;
    return true;
  });
  if (!eligible) {
    return {
      ok: false,
      reason: `out-of-usage fallback requires a passing scored row by a model other than the finishing family (${[...lastCommitFamilies].join("+")})`,
    };
  }
  return { ok: true, reviewer: eligible.name };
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

export function evaluateReview({
  commits,
  prBody,
  config,
  headSha = null,
  expectedCommits = null,
  minScore = null,
  now = new Date(),
}) {
  const compiled = compileConfig(config);
  const effectiveMinScore = Number.isFinite(Number(minScore)) && minScore !== null ? Number(minScore) : compiled.minScore;

  if (headSha !== null && !/^[0-9a-f]{40}$/i.test(String(headSha))) {
    throw new Error(`headSha must be a 40-character hex commit SHA, got: ${headSha}`);
  }

  const commitList = (Array.isArray(commits) ? commits : [commits]).map((entry) =>
    typeof entry === "string"
      ? { message: entry, parents: 1 }
      : { message: String(entry?.message ?? entry?.m ?? ""), parents: Number(entry?.parents ?? entry?.p ?? 1) },
  );

  if (expectedCommits !== null && expectedCommits !== undefined) {
    const expected = Number(expectedCommits);
    if (!Number.isInteger(expected) || expected < 1) {
      throw new Error(`expectedCommits must be a positive integer, got: ${expectedCommits}`);
    }
    if (commitList.length !== expected) {
      return {
        ok: false,
        reason: `REFUSED: received ${commitList.length} commit(s) but PR reports ${expected} commit(s) (partial API fetch or >250 commit pagination limit).`,
        authorFamilies: [],
        reviewers: [],
      };
    }
  }

  const authorFamilies = new Set();
  let lastCommitFamilies = new Set();
  const authorNames = [];
  const malformed = [];
  const unknown = [];
  const missingAuthor = [];
  const onlyIgnored = [];
  let nonMergeCount = 0;

  for (const commit of commitList) {
    if (commit.parents > 1) continue;
    nonMergeCount += 1;
    const lines = commit.message.split(/\r?\n/);
    const subject = (lines[0] || "").slice(0, 80) || "(empty commit message)";
    const commitFamilies = new Set();
    let sawIgnored = false;
    let sawUnknown = false;

    for (const line of lines) {
      if (line.length > MAX_LINE_LEN) continue;
      const trimmedLeft = line.trimStart();
      if (!/^co-authored-by:/i.test(trimmedLeft)) continue;
      const payload = trimmedLeft.slice("co-authored-by:".length);
      const name = parseCoAuthorTrailer(payload);
      if (!name) {
        malformed.push(trimmedLeft.trim());
        continue;
      }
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

    if (commitFamilies.size > 0) {
      lastCommitFamilies = commitFamilies;
    } else if (!sawUnknown) {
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
  const security = extractSecurityLineReviewers(visibleBody, compiled, headSha);
  const scoreTable = extractSectionTables(visibleBody, "review[ \\t]+scores?", compiled, effectiveMinScore);
  const councilTable = extractSectionTables(visibleBody, "council[ \\t]+reviews?", compiled, effectiveMinScore);

  const scoredReviewers = [...scoreTable.code, ...councilTable.code];
  const badScoreRows = [...scoreTable.badRows, ...councilTable.badRows];
  const tableProblems = [...scoreTable.tableProblems, ...councilTable.tableProblems];
  const planOnlyReviewers = [...security.planOnly, ...scoreTable.planOnly, ...councilTable.planOnly];

  // Mixed verdicts: any failing Security review line on the reviewed commit refuses the PR.
  if (security.hasFailedHeadVerdict) {
    return {
      ok: false,
      reason: `REFUSED: PR contains a non-passing Security review verdict (${security.rejected.join("; ")}).`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }

  // Unrecognized review score table header must be refused rather than silently ignored.
  if (tableProblems.length > 0) {
    return {
      ok: false,
      reason: `REFUSED: ${tableProblems.join("; ")}.`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }

  // When headSha is enforced, the PR must include a passing Security review line matching headSha
  // so pushing new commits after a review never reuses an old review.
  if (headSha && security.code.length === 0) {
    const reasonDetail = security.rejected.length
      ? security.rejected.join("; ")
      : `no passing 'Security review: <Model>, on ${headSha} — <n> findings, PASS' line found`;
    return {
      ok: false,
      reason: `REFUSED: ${reasonDetail}.`,
      authorFamilies: [...authorFamilies],
      reviewers: [],
    };
  }

  const badScoreFamilies = new Set();
  let hasUnnamedBadRow = false;
  for (const row of badScoreRows) {
    const fams = detectFamilies(row.detectText, compiled);
    if (fams.size === 0) hasUnnamedBadRow = true;
    for (const fam of fams) badScoreFamilies.add(fam);
  }

  const primaryPool = headSha ? security.code : [...security.code, ...scoredReviewers];
  const resolved = primaryPool.map((item) => ({
    name: item.name,
    families: [...detectFamilies(item.detectText, compiled)],
  }));

  const independent = resolved.find(
    (item) =>
      item.families.length > 0 &&
      item.families.every((fam) => !authorFamilies.has(fam)) &&
      !hasUnnamedBadRow &&
      !item.families.some((fam) => badScoreFamilies.has(fam)),
  );
  if (independent) {
    return {
      ok: true,
      reason: `PASS: authored by ${[...authorFamilies].join("+")}; independent cross-family reviewer: ${independent.name} [${independent.families.join("+")}].`,
      authorFamilies: [...authorFamilies],
      reviewers: resolved,
    };
  }

  if (badScoreRows.length > 0) {
    const lowList = badScoreRows.map((r) => `${r.name} (${r.detail})`).join(", ");
    return {
      ok: false,
      reason: `REFUSED: review table has a failing, unreadable, or below-minimum (${effectiveMinScore}/10) Final score: ${lowList}.`,
      authorFamilies: [...authorFamilies],
      reviewers: resolved,
    };
  }

  const fallback = checkOutOfUsageFallback(
    visibleBody,
    authorFamilies,
    lastCommitFamilies,
    scoredReviewers,
    security.code,
    Boolean(headSha),
    compiled,
    now,
  );
  if (fallback.ok) {
    return {
      ok: true,
      reason: `PASS (out-of-usage fallback): authored by ${[...authorFamilies].join("+")}; non-finishing reviewer: ${fallback.reviewer}.`,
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
  const rejectedNote = security.rejected.length ? ` Rejected review line(s): ${security.rejected.join("; ")}.` : "";
  const fallbackNote = fallback.reason ? ` Fallback rejected: ${fallback.reason}.` : "";

  return {
    ok: false,
    reason: `REFUSED: no independent cross-family code reviewer found for author family (${[...authorFamilies].join("+")}). Authors: ${authorNames.join(", ")}. Reviewers: ${listed}.${planNote}${rejectedNote}${fallbackNote}`,
    authorFamilies: [...authorFamilies],
    reviewers: resolved,
  };
}

function parseCliArgs(argv) {
  const args = {
    configPath: null,
    commitsPath: null,
    prBodyPath: null,
    headSha: process.env.HEAD_SHA || null,
    expectedCommits: process.env.EXPECTED_COMMITS || null,
    minScore: null,
    now: null,
    asJson: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--config") args.configPath = argv[++i];
    else if (flag === "--commits") args.commitsPath = argv[++i];
    else if (flag === "--pr-body") args.prBodyPath = argv[++i];
    else if (flag === "--head-sha") args.headSha = argv[++i];
    else if (flag === "--expected-commits") args.expectedCommits = argv[++i];
    else if (flag === "--min-score") args.minScore = Number(argv[++i]);
    else if (flag === "--now") args.now = argv[++i];
    else if (flag === "--json") args.asJson = true;
    else if (flag === "--help" || flag === "-h") {
      console.log(
        "Usage: node check-review-family.mjs [--config <families.json>] [--commits <file>] [--pr-body <file>] [--head-sha <40-sha>] [--expected-commits <n>] [--min-score <n>] [--now YYYY-MM-DD] [--json]",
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

    const verdict = evaluateReview({
      commits,
      prBody,
      config,
      headSha: args.headSha,
      expectedCommits: args.expectedCommits !== null ? Number(args.expectedCommits) : null,
      minScore: args.minScore,
      now,
    });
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
