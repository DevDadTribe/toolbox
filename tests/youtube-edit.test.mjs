import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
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
  rmSync(dir, { recursive: true, force: true });
});

test("probe_streams flags rate mismatches, audio-clock drift, VFR jitter, and URLs", { skip: !hasFfmpeg && "ffmpeg is not installed" }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-probe-"));
  const script = path.join(KIT, "scripts", "probe_streams.py");
  try {
    const cam30a = path.join(dir, "cam30a.mp4");
    const cam30b = path.join(dir, "cam30b.mp4");
    const cam2997 = path.join(dir, "cam2997.mp4");
    const cam44k = path.join(dir, "cam44k.mp4");
    const camVfr = path.join(dir, "cam_vfr.mp4");

    const makeClip = (out, fps, sr) => execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", `testsrc2=s=320x180:r=${fps}:d=2`,
      "-f", "lavfi", "-i", `sine=frequency=440:sample_rate=${sr}:duration=2`,
      "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", String(sr), out,
    ]);
    makeClip(cam30a, "30", 48000);
    makeClip(cam30b, "30", 48000);
    makeClip(cam2997, "30000/1001", 48000);
    makeClip(cam44k, "30", 44100);
    // Synthetic VFR clip: concatenate a 20 fps segment and a 40 fps segment with stream copy.
    const seg20 = path.join(dir, "seg20.mp4");
    const seg40 = path.join(dir, "seg40.mp4");
    makeClip(seg20, "20", 48000);
    makeClip(seg40, "40", 48000);
    const concatList = path.join(dir, "concat.txt");
    writeFileSync(concatList, `file '${seg20}'\nfile '${seg40}'\n`);
    execFileSync("ffmpeg", [
      "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatList, "-c", "copy", camVfr,
    ]);

    const ok = spawnSync("python3", ["-I", "-B", script, "--strict", "--scan-frames", "40", "--json", cam30a, cam30b], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr || ok.stdout);
    assert.deepEqual(JSON.parse(ok.stdout).warnings, []);

    const fpsMismatch = spawnSync("python3", ["-I", "-B", script, "--strict", "--json", cam30a, cam2997], { encoding: "utf8" });
    assert.equal(fpsMismatch.status, 1);
    assert.match(fpsMismatch.stdout, /mismatched video frame rates/i);

    const srMismatch = spawnSync("python3", ["-I", "-B", script, "--strict", "--json", cam30a, cam44k], { encoding: "utf8" });
    assert.equal(srMismatch.status, 1);
    assert.match(srMismatch.stdout, /mismatched audio sample rates/i);

    const vfrRes = spawnSync("python3", ["-I", "-B", script, "--strict", "--scan-frames", "40", "--json", camVfr], { encoding: "utf8" });
    assert.equal(vfrRes.status, 1);
    assert.match(vfrRes.stdout, /possible VFR/i);

    const badUrl = spawnSync("python3", ["-I", "-B", script, "https://example.com/feed.mp4"], { encoding: "utf8" });
    assert.equal(badUrl.status, 2);
    assert.match(badUrl.stderr, /network URLs/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync_gate enforces hashes, multi-camera overlap, mouth motion, and lip-sync bounds", { skip: !hasFfmpeg && "ffmpeg is not installed" }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-syncgate-"));
  const script = path.join(KIT, "scripts", "sync_gate.py");
  try {
    const master = path.join(dir, "master.mp4");
    const masterNtsc = path.join(dir, "master_2997.mp4");
    // 4-second 30fps MP4: animated testsrc2 everywhere except bottom-right (160..320, 90..180) which is static gray.
    const makeMaster = (out, fps) => execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", `testsrc2=s=320x180:r=${fps}:d=4`,
      "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=4",
      "-vf", "drawbox=x=160:y=90:w=160:h=90:color=gray:t=fill",
      "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", out,
    ]);
    makeMaster(master, "30");
    makeMaster(masterNtsc, "30000/1001");

    const planPath = path.join(dir, "plan.json");
    const reviewPath = path.join(dir, "review.json");
    const basePlan = {
      fps: "30/1",
      frames: 120,
      caption_mode: "none",
      captions: [],
      chapter_mode: "none",
      chapters: [],
      speakers: ["Host", "Guest"],
      turns: [["Host", 0, 90], ["Guest", 45, 120]],
    };
    writeFileSync(planPath, JSON.stringify(basePlan));

    // 1. Inspection-only prints hashes and holds.
    const inspect = spawnSync("python3", ["-I", "-B", script, master, planPath], { encoding: "utf8" });
    assert.notEqual(inspect.status, 0);
    const hashMatch = inspect.stdout.match(/render ([0-9a-f]{64}) plan ([0-9a-f]{64})/);
    assert.ok(hashMatch, `expected render/plan hashes in stdout, got: ${inspect.stdout} ${inspect.stderr}`);
    const [, renderHash, planHash] = hashMatch;

    const validReview = () => ({
      render: renderHash,
      plan: planHash,
      reviewer: "Test Editor",
      timeline_checked: true,
      shots: [
        {
          speaker: "Host", camera: "cam_host", kind: "live", watched: true,
          start: 0, end: 90, mouth: [20, 10, 80, 60],
          anchors: [[5, 0], [45, 0.5], [85, 0]],
        },
        {
          speaker: "Guest", camera: "cam_guest", kind: "live", watched: true,
          start: 45, end: 120, mouth: [20, 100, 80, 60],
          anchors: [[50, -0.5], [82, 0], [115, 0.5]],
        },
      ],
    });

    const runGate = (rev, planObj = null, targetMaster = master) => {
      if (planObj !== null) writeFileSync(planPath, JSON.stringify(planObj));
      writeFileSync(reviewPath, JSON.stringify(rev));
      return spawnSync("python3", ["-I", "-B", script, targetMaster, planPath, reviewPath], { encoding: "utf8" });
    };

    // 2. Valid multi-speaker overlap passes.
    const pass = runGate(validReview());
    assert.equal(pass.status, 0, pass.stderr || pass.stdout);
    assert.match(pass.stdout, /^PASS:/m);

    // 3. Out-of-sync anchor (> 1 frame) holds.
    const badOffset = validReview();
    badOffset.shots[1].anchors[1] = [82, 2];
    assert.notEqual(runGate(badOffset).status, 0);

    // 4. Drift > 1 frame across a turn (-1 to +1 = 2 frames) holds.
    const badDrift = validReview();
    badDrift.shots[0].anchors = [[5, -1], [45, 0], [85, 1]];
    assert.notEqual(runGate(badDrift).status, 0);

    // 5. Concurrent speakers reusing same camera holds.
    const sameCam = validReview();
    sameCam.shots[1].camera = "cam_host";
    assert.notEqual(runGate(sameCam).status, 0);

    // 6. Concurrent speakers with overlapping mouth rectangles holds.
    const overlapBox = validReview();
    overlapBox.shots[1].mouth = [40, 30, 80, 60];
    assert.notEqual(runGate(overlapBox).status, 0);

    // 7. Frozen mouth crop (static gray box in bottom-right) holds.
    const frozen = validReview();
    frozen.shots[1].mouth = [180, 100, 80, 60];
    const frozenRes = runGate(frozen);
    assert.notEqual(frozenRes.status, 0);
    assert.match(frozenRes.stderr, /frozen/i);

    // 8. Stale render hash holds.
    const stale = validReview();
    stale.render = "0".repeat(64);
    assert.notEqual(runGate(stale).status, 0);

    // 9. Boolean smuggled in numeric anchor field holds.
    const boolSmuggle = validReview();
    boolSmuggle.shots[0].anchors[0] = [5, true];
    assert.notEqual(runGate(boolSmuggle).status, 0);

    // 10. Uncovered gap in speaking turn holds.
    const gap = validReview();
    gap.shots[0].end = 80;
    gap.shots[0].anchors = [[5, 0], [40, 0], [75, 0]];
    assert.notEqual(runGate(gap).status, 0);

    // 11. Non-integer 30000/1001 fps CFR master also passes cleanly.
    const ntscPlanPath = path.join(dir, "plan_ntsc.json");
    const ntscMeta = spawnSync("python3", ["-I", "-B", script, masterNtsc, planPath], { encoding: "utf8" });
    const ntscFrames = JSON.parse(ntscMeta.stdout.splitlines ? ntscMeta.stdout : ntscMeta.stdout.split("\n")[0]).frames;
    const ntscPlan = {
      fps: "30000/1001",
      frames: ntscFrames,
      caption_mode: "none",
      captions: [],
      chapter_mode: "none",
      chapters: [],
      speakers: ["Host"],
      turns: [["Host", 0, ntscFrames]],
    };
    writeFileSync(ntscPlanPath, JSON.stringify(ntscPlan));
    const ntscInspect = spawnSync("python3", ["-I", "-B", script, masterNtsc, ntscPlanPath], { encoding: "utf8" });
    const ntscHashes = ntscInspect.stdout.match(/render ([0-9a-f]{64}) plan ([0-9a-f]{64})/);
    assert.ok(ntscHashes);
    const ntscReview = {
      render: ntscHashes[1],
      plan: ntscHashes[2],
      reviewer: "Test Editor",
      timeline_checked: true,
      shots: [{
        speaker: "Host", camera: "cam_host", kind: "live", watched: true,
        start: 0, end: ntscFrames, mouth: [20, 10, 80, 60],
        anchors: [[5, 0], [Math.floor(ntscFrames / 2), 0], [ntscFrames - 5, 0]],
      }],
    };
    const ntscReviewPath = path.join(dir, "review_ntsc.json");
    writeFileSync(ntscReviewPath, JSON.stringify(ntscReview));
    const ntscPass = spawnSync("python3", ["-I", "-B", script, masterNtsc, ntscPlanPath, ntscReviewPath], { encoding: "utf8" });
    assert.equal(ntscPass.status, 0, ntscPass.stderr || ntscPass.stdout);

    // 12. Network URL rejected.
    const badUrl = spawnSync("python3", ["-I", "-B", script, "https://example.com/m.mp4", planPath], { encoding: "utf8" });
    assert.notEqual(badUrl.status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lipsync_check estimates signed lag cleanly and rejects bad inputs", () => {
  const script = path.join(KIT, "scripts", "lipsync_check.py");
  const probe = `
import importlib.util, json, math, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("lipsync_check", ${JSON.stringify(script)})
mod = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = mod
spec.loader.exec_module(mod)

fps = 25.0
n = 250  # 10 seconds
# Speech-like syllable bursts (non-periodic mix of frequencies so lag is unique)
def env_at(t):
    return 1.0 + 0.8 * math.sin(2 * math.pi * 2.1 * t) + 0.6 * math.sin(2 * math.pi * 3.7 * t + 0.7) + 0.4 * math.sin(2 * math.pi * 1.3 * t + 1.9)

audio = [math.exp(env_at(i / fps)) for i in range(n)]
mouth_sync = [env_at(i / fps) for i in range(n)]
mouth_late = [env_at((i - 3) / fps) for i in range(n)]    # +120ms late picture
mouth_early = [env_at((i + 4) / fps) for i in range(n)]   # -160ms early picture
mouth_occluded = [float("nan") if i % 3 != 0 else env_at(i / fps) for i in range(n)]

print(json.dumps({
    "sync": mod.estimate_lag(mouth_sync, audio, fps=fps),
    "late": mod.estimate_lag(mouth_late, audio, fps=fps),
    "early": mod.estimate_lag(mouth_early, audio, fps=fps),
    "occluded": mod.estimate_lag(mouth_occluded, audio, fps=fps),
}))
`;
  const out = JSON.parse(execFileSync("python3", ["-I", "-B", "-c", probe], { encoding: "utf8" }));
  assert.equal(out.sync.confidence, "ok");
  assert.ok(Math.abs(out.sync.lag_ms) <= 10, `expected ~0ms, got ${out.sync.lag_ms}`);
  assert.equal(out.late.confidence, "ok");
  assert.ok(Math.abs(out.late.lag_ms - 120) <= 20, `expected ~+120ms, got ${out.late.lag_ms}`);
  assert.equal(out.early.confidence, "ok");
  assert.ok(Math.abs(out.early.lag_ms + 160) <= 20, `expected ~-160ms, got ${out.early.lag_ms}`);
  assert.equal(out.occluded, null);

  // CLI guards reject URLs, malformed/zero crops, and negative times.
  const badUrl = spawnSync("python3", ["-I", "-B", script, "https://example.com/v.mp4", "--times", "0"], { encoding: "utf8" });
  assert.equal(badUrl.status, 2);
  const badCrop = spawnSync("python3", ["-I", "-B", script, script, "--times", "0", "--crop", "0:100:0:0"], { encoding: "utf8" });
  assert.equal(badCrop.status, 2);
  const badTime = spawnSync("python3", ["-I", "-B", script, script, "--times", "-5"], { encoding: "utf8" });
  assert.equal(badTime.status, 2);
  assert.equal(existsSync(path.join(KIT, "scripts", "__pycache__")), false, "tests must never create __pycache__");
});
