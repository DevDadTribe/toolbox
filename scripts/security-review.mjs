import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

function prose(path) {
  return /^(?:README|CHANGELOG|CONTRIBUTING|SECURITY|THIRD_PARTY_NOTICES)\.md$/.test(path) ||
    (/^docs\/[\w./ -]+\.(md|markdown|rst|txt)$/i.test(path) &&
      !/(^|\/)(?:\.?agents?|\.claude|\.codex|skills?|prompts|output-styles|claude|gemini|agents\.override|requirements[^/]*|constraints[^/]*|cmakelists)(\/|\.)/i.test(path));
}

export async function evaluate(pr, files, comments, trusted) {
  if (!files.length || files.length !== pr.changed_files || !/^[a-f0-9]{40}$/.test(pr.head.sha))
    throw Error("Incomplete change list or missing commit");
  if (files.every(f => prose(f.filename) && (!f.previous_filename || prose(f.previous_filename)))) return "docs";
  // The PR body is contributor-controlled. Only a writer's own comment counts.
  for (const { body, user } of (await comments()).reverse()) {
    if (!body.startsWith("Security review:") || !user?.login || !(await trusted(user.login))) continue;
    const match = /^Security review: ([a-f0-9]{40}) — 0 open findings \| tools: (?:none|reviewed [^\r\n]{10,})$/.exec(body.trim());
    return match?.[1] === pr.head.sha ? "reviewed" : "missing";
  }
  return "missing";
}

function api(path, args = []) {
  return JSON.parse(execFileSync("gh", ["api", "repos/" + process.env.GITHUB_REPOSITORY + "/" + path, ...args],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
}
function all(path) {
  return api(path + "?per_page=100", ["--paginate", "--slurp"]).flat();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = process.env.PR_NUMBER;
  if (!/^[1-9]\d*$/.test(n)) throw Error("Invalid PR number");
  const pr = api("pulls/" + n);
  if (pr.state !== "open" || pr.base.ref !== "main") process.exit(0);
  const post = (state, description) => api("statuses/" + pr.head.sha, [
    "-f", "context=DevDad / Security review", "-f", "state=" + state, "-f", "description=" + description,
  ]);
  post("pending", "Checking signed-off code and skills");
  const decision = await evaluate(pr, all("pulls/" + n + "/files"),
    () => all("issues/" + n + "/comments"),
    login => ["admin", "write", "maintain"].includes(api("collaborators/" + encodeURIComponent(login) + "/permission").permission));
  const current = api("pulls/" + n);
  if (current.head.sha !== pr.head.sha || current.base.sha !== pr.base.sha) throw Error("PR changed during review");
  if (decision === "missing") {
    post("failure", "A maintainer must record the security and tool review. See SECURITY.md");
    process.exitCode = 1;
  } else post("success", decision === "docs" ? "Ordinary documentation only" : "Current commit reviewed by a maintainer");
}
