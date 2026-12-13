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
  // Substitute fixture downloads in the test copy only. Production has no fetch override.
  const script = path.join(fetchDir, "fixture-install.sh");
  writeFileSync(script, install.replace(/fetch\(\) \{[^]*?\n\}/,
    'fetch() { cp -R "$FIXTURES/${1##*/}" "$3"; }').replace('$(uname -m)', 'arm64'));
  const options = { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, FIXTURES: fetchDir } };
  const plan = execFileSync("bash", [script, "--skills-only", "--plan"], options);
  const digest = plan.match(/Review ID: ([a-f0-9]{64})/)[1];
  return spawnSync("bash", [script, "--skills-only", "--reviewed", digest], options);
}

test("unreviewed, stale or wrong-mode plans cannot start setup", () => {
  const home = mkdtempSync(path.join(tmpdir(), "yt-preflight-"));
  const script = path.join(KIT, "scripts", "install.sh");
  const options = { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home } };
  const plan = execFileSync("bash", [script, "--skills-only", "--plan"], options);
  const digest = plan.match(/Review ID: ([a-f0-9]{64})/)[1];
  assert.match(plan, /heygen-com/);
  for (const args of [[], ["--skills-only"], ["--reviewed", digest], ["--skills-only", "--reviewed", "old"]]) {
    const result = spawnSync("bash", [script, ...args], options);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /review/i);
  }
  assert.deepEqual(readdirSync(home), []);
  assert.doesNotMatch(install, /YOUTUBE_EDIT_TEST_FETCH/);
});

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

  writeFileSync(path.join(skills, "lower-thirds", ".youtube-edit-kit"), "iart-ai/motion-skills an-older-commit\n");
  writeFileSync(path.join(skills, "lower-thirds", "my-notes.txt"), "mine");
  const update = runInstall(home, fetchDir);
  assert.equal(update.status, 0, update.stderr);
  assert.deepEqual(readdirSync(skills).filter((n) => n.startsWith("lower-thirds")), ["lower-thirds"], "an old copy must not stay in the skills folder");
  const backups = readdirSync(path.join(home, ".youtube-edit-kit-backups"));
  assert.equal(backups.length, 1);
  assert.equal(readFileSync(path.join(home, ".youtube-edit-kit-backups", backups[0], "my-notes.txt"), "utf8"), "mine");

  const other = path.join(root, "home2"); mkdirSync(path.join(other, ".agents", "skills", "chart-animation"), { recursive: true });
  writeFileSync(path.join(other, ".agents", "skills", "chart-animation", "notes.txt"), "mine");
  const refused = runInstall(other, fetchDir);
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /not made by this kit/);
  assert.equal(readFileSync(path.join(other, ".agents", "skills", "chart-animation", "notes.txt"), "utf8"), "mine");
});

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

test("the 16:9 cut keeps sound and picture together through a split edit", { skip: !hasFfmpeg && "ffmpeg is not installed" }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-cut-"));
  const src = path.join(dir, "in.mp4");
  execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=640x360:r=30:d=10",
    "-f", "lavfi", "-i", "sine=frequency=440:duration=10", "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", src]);
  const early = 4 / 30; // the picture of piece 2 starts 4 frames before its sound (a split edit)
  const plan = { pieces: [
    { a: 0, b: 2, va: 0, vb: 2 - early },
    { a: 4, b: 6, va: 4 - early, vb: 6 },
    { a: 8, b: 9.5, va: 8, vb: 9.5 },
  ] };
  writeFileSync(path.join(dir, "plan.json"), JSON.stringify(plan));
  const out = path.join(dir, "cut.mp4");
  execFileSync("python3", ["-I", path.join(KIT, "scripts", "cut_from_plan.py"), path.join(dir, "plan.json"), src, "--out", out]);
  const len = (kind) => Number(execFileSync("ffprobe", ["-v", "error", "-select_streams", kind, "-show_entries",
    "stream=duration", "-of", "csv=p=0", out]).toString().trim());
  assert.ok(Math.abs(len("v:0") - 5.5) < 0.05, `picture is ${len("v:0")} s, expected 5.5`);
  assert.ok(Math.abs(len("a:0") - 5.5) < 0.05, `sound is ${len("a:0")} s, expected 5.5`);
  const silence = spawnSync("ffmpeg", ["-i", out, "-af", "silencedetect=n=-40dB:d=0.05", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  assert.doesNotMatch(silence, /silence_start/, "the cut put a silent gap into the voice");
});
