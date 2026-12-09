import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { ROOT } from "./helpers.mjs";

const KIT = path.join(ROOT, "skills", "youtube-edit");
const install = readFileSync(path.join(KIT, "scripts", "install.sh"), "utf8");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test("the installer pins each helper repo to one full commit", () => {
  const pins = [...install.matchAll(/^[A-Z]+="([\w.-]+\/[\w.-]+)\|([0-9a-f]+)\|([\w.-]+)"$/gm)].map((m) => m.slice(1));
  assert.deepEqual(pins.map((p) => p[0]).sort(), ["heygen-com/hyperframes", "iart-ai/motion-skills", "kurbaitaev/ghost-editor"]);
  for (const [repo, commit] of pins) assert.match(commit, /^[0-9a-f]{40}$/, `${repo} must be pinned to a full commit`);
  assert.match(install, /rev-parse HEAD\)" = "\$2"/, "the installer must check the commit it got");
});

test("the installer switches HyperFrames usage reports off in all three ghost-editor files", () => {
  for (const file of ["hf.sh", "build.mjs", "hf_version.py"]) {
    const line = install.split("\n").find((l) => l.includes(`patch_line "$G/${file}"`));
    assert.ok(line, `no privacy change for ${file}`);
    assert.match(line, /HYPERFRAMES_NO_TELEMETRY/);
    assert.match(line, /DO_NOT_TRACK/);
  }
  assert.match(readFileSync(path.join(KIT, "scripts", "hf-quiet.sh"), "utf8"), /HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1/);
});

test("the kit ships no helper skill, no media and no other people's sounds", () => {
  const skills = readdirSync(path.join(ROOT, "skills"));
  for (const helper of ["ghost-editor", "talking-head-b-roll", "lower-thirds", "chart-animation", "hyperframes",
    "hyperframes-cli", "media-use", "reverse-any-video", "style-sampling"]) {
    assert.ok(!skills.includes(helper), `${helper} must be downloaded by the installer, not shipped`);
  }
  const media = walk(KIT).filter((p) => /\.(mp3|wav|m4a|aac|ogg|mp4|mov|webm|png|jpe?g)$/i.test(p));
  assert.deepEqual(media, []);
});

test("the installer never sets a Gemini key, never uploads, and takes licensed sounds only", () => {
  assert.doesNotMatch(install, /GEMINI_API_KEY=/);
  assert.doesNotMatch(install, /youtube\.com\/upload|googleapis\.com\/upload/i);
  assert.match(install, /library_restore\.py" --licensed-only/, "ghost-editor must download licensed sounds only");
  assert.match(install, /"telemetryEnabled"\] = False/, "HyperFrames reports must be switched off in its config");
});

test("the skill keeps speech-to-text on the Mac", () => {
  const skill = readFileSync(path.join(KIT, "SKILL.md"), "utf8");
  const line = skill.split("\n").find((l) => l.includes("transcribe.mjs"));
  assert.ok(line && line.includes("--engine whisper"), "transcribe.mjs must run with --engine whisper");
});

test("fix_names changes only the person's own names", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-names-"));
  const settings = path.join(dir, "settings.json");
  const transcript = path.join(dir, "transcript.json");
  writeFileSync(settings, JSON.stringify({ names: [["dev ?dad", "DevDad"]] }));
  writeFileSync(transcript, JSON.stringify({
    lines: [{ text: "dev dad here, so I message you", start: 0, end: 2 }],
    words: [{ text: "dev", start: 0, end: 0.4 }, { text: "dad", start: 0.4, end: 0.8 }, { text: "so", start: 0.8, end: 1 },
      { text: "I", start: 1, end: 1.2 }, { text: "message", start: 1.2, end: 1.7 }, { text: "you", start: 1.7, end: 2 }],
  }));
  execFileSync("python3", ["-I", path.join(KIT, "scripts", "fix_names.py"), transcript],
    { env: { ...process.env, YOUTUBE_EDIT_SETTINGS: settings } });
  const out = JSON.parse(readFileSync(transcript, "utf8"));
  assert.equal(out.lines[0].text, "DevDad here, so I message you");
  assert.deepEqual(out.words.map((w) => w.text), ["DevDad", "so", "I", "message", "you"]);
});

function fixtureRepos(root) {
  const put = (file, text) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); };
  const g = path.join(root, "ghost-editor");
  put(path.join(g, "LICENSE"), "MIT fixture");
  put(path.join(g, "SKILL.md"), "---\nname: ghost-editor\n---\n");
  put(path.join(g, "scripts", "hf.sh"), '#!/usr/bin/env bash\nv="${HF_VERSION:-1}"\necho "$v"\n');
  put(path.join(g, "scripts", "build.mjs"), "const HF = `hyperframes@1`;\n");
  put(path.join(g, "scripts", "hf_version.py"), "import os\nimport sys\n");
  put(path.join(g, "docs", "THIRD_PARTY", "README.md"), "licences");
  put(path.join(g, "docs", "demo.mp4"), "x");
  for (const s of ["talking-head-b-roll", "lower-thirds", "chart-animation"]) put(path.join(root, "motion-skills", "skills", s, "SKILL.md"), `---\nname: ${s}\n---\n`);
  put(path.join(root, "motion-skills", "LICENSE"), "MIT fixture");
  for (const s of ["hyperframes", "hyperframes-cli", "media-use", "reverse-any-video", "style-sampling"]) put(path.join(root, "hyperframes", "skills", s, "SKILL.md"), `---\nname: ${s}\n---\n`);
  put(path.join(root, "hyperframes", "LICENSE"), "Apache fixture");
}

function runInstall(home, fetchDir) {
  return spawnSync("bash", [path.join(KIT, "scripts", "install.sh"), "--skills-only"], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: home, YOUTUBE_EDIT_TEST_FETCH: fetchDir },
  });
}

test("a re-run keeps the person's files, links and folders that are not the kit's", { skip: process.platform !== "darwin" && "the installer runs on a Mac only" }, () => {
  const root = mkdtempSync(path.join(tmpdir(), "yt-install-"));
  const fetchDir = path.join(root, "repos"); fixtureRepos(fetchDir);
  const home = path.join(root, "home"); mkdirSync(path.join(home, ".claude", "skills"), { recursive: true });
  const mine = path.join(root, "my-lower-thirds"); mkdirSync(mine);
  symlinkSync(mine, path.join(home, ".claude", "skills", "lower-thirds"));
  const skills = path.join(home, ".agents", "skills");

  const first = runInstall(home, fetchDir);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(readdirSync(skills).filter((n) => !n.startsWith(".")).length, 9);
  assert.match(readFileSync(path.join(skills, "ghost-editor", "scripts", "hf.sh"), "utf8"), /HYPERFRAMES_NO_TELEMETRY=1/);
  assert.ok(existsSync(path.join(skills, "ghost-editor", "docs", "THIRD_PARTY", "README.md")), "docs/THIRD_PARTY must be kept");
  assert.ok(!existsSync(path.join(skills, "ghost-editor", "docs", "demo.mp4")), "demo media in docs must be left out");
  assert.equal(JSON.parse(readFileSync(path.join(home, ".hyperframes", "config.json"), "utf8")).telemetryEnabled, false);
  assert.equal(readlinkSync(path.join(home, ".claude", "skills", "lower-thirds")), mine, "a link that is not the kit's must stay");
  assert.equal(readlinkSync(path.join(home, ".claude", "skills", "hyperframes")), path.join(skills, "hyperframes"));

  writeFileSync(path.join(skills, "ghost-editor", ".env"), "GEMINI_API_KEY=mine");
  mkdirSync(path.join(skills, "ghost-editor", "styles"), { recursive: true });
  writeFileSync(path.join(skills, "ghost-editor", "styles", "my-style.json"), "{}");
  const again = runInstall(home, fetchDir);
  assert.equal(again.status, 0, again.stderr);
  assert.equal(readFileSync(path.join(skills, "ghost-editor", ".env"), "utf8"), "GEMINI_API_KEY=mine");
  assert.ok(existsSync(path.join(skills, "ghost-editor", "styles", "my-style.json")));
  assert.equal(readFileSync(path.join(skills, "ghost-editor", "scripts", "hf.sh"), "utf8").match(/HYPERFRAMES_NO_TELEMETRY=1/g).length, 1, "a re-run must not add the line twice");

  const other = path.join(root, "home2"); mkdirSync(path.join(other, ".agents", "skills", "chart-animation"), { recursive: true });
  writeFileSync(path.join(other, ".agents", "skills", "chart-animation", "notes.txt"), "mine");
  const refused = runInstall(other, fetchDir);
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /not made by this kit/);
  assert.equal(readFileSync(path.join(other, ".agents", "skills", "chart-animation", "notes.txt"), "utf8"), "mine");
});
