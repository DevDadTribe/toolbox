import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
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
    "hyperframes-cli", "hyperframes-media", "reverse-any-video", "style-sampling"]) {
    assert.ok(!skills.includes(helper), `${helper} must be downloaded by the installer, not shipped`);
  }
  const media = walk(KIT).filter((p) => /\.(mp3|wav|m4a|aac|ogg|mp4|mov|webm|png|jpe?g)$/i.test(p));
  assert.deepEqual(media, []);
});

test("the installer never sets a Gemini key and never uploads", () => {
  assert.doesNotMatch(install, /GEMINI_API_KEY=/);
  assert.doesNotMatch(install, /youtube\.com\/upload|googleapis\.com\/upload/i);
});

test("fix_names uses the person's own names before the built-in ones", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-names-"));
  const settings = path.join(dir, "settings.json");
  const transcript = path.join(dir, "transcript.json");
  writeFileSync(settings, JSON.stringify({ names: [["dev ?dad", "DevDad"]] }));
  writeFileSync(transcript, JSON.stringify({
    lines: [{ text: "dev dad on you tube", start: 0, end: 2 }],
    words: [{ text: "dev", start: 0, end: 0.4 }, { text: "dad", start: 0.4, end: 0.8 }, { text: "on", start: 0.8, end: 1 },
      { text: "you", start: 1, end: 1.4 }, { text: "tube", start: 1.4, end: 2 }],
  }));
  execFileSync("python3", ["-I", path.join(KIT, "scripts", "fix_names.py"), transcript],
    { env: { ...process.env, YOUTUBE_EDIT_SETTINGS: settings } });
  const out = JSON.parse(readFileSync(transcript, "utf8"));
  assert.equal(out.lines[0].text, "DevDad on YouTube");
  assert.deepEqual(out.words.map((w) => w.text), ["DevDad", "on", "YouTube"]);
});
