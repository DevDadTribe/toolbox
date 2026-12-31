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

  // S5 & R2-M1: --fps preserves rational rates (30000/1001, 25) AND keeps picture/audio synced across many off-grid pieces.
  const srcNtsc = path.join(dir, "in_2997.mp4");
  const outNtsc = path.join(dir, "cut_2997.mp4");
  execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=s=320x180:r=30000/1001:d=4",
    "-f", "lavfi", "-i", "sine=frequency=440:duration=4", "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", srcNtsc]);
  writeFileSync(path.join(dir, "plan_ntsc.json"), JSON.stringify({ pieces: [{ a: 0, b: 2, va: 0, vb: 2 }] }));
  execFileSync("python3", ["-I", "-B", path.join(KIT, "scripts", "cut_from_plan.py"),
    path.join(dir, "plan_ntsc.json"), srcNtsc, "--out", outNtsc, "--fps", "30000/1001"]);
  const avgRate = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries",
    "stream=avg_frame_rate", "-of", "csv=p=0", outNtsc], { encoding: "utf8" }).trim();
  assert.equal(avgRate, "30000/1001", `expected 30000/1001, got ${avgRate}`);

  // 25 off-grid (30 fps grid) pieces cut at 25 fps must not drift apart in the middle or end.
  const src25 = path.join(dir, "flash25.mp4");
  const out25 = path.join(dir, "cut25.mp4");
  execFileSync("ffmpeg", [
    "-loglevel", "error",
    "-f", "lavfi", "-i", "color=c=black:s=64x36:r=25:d=16,format=gray,geq=lum='if(lt(mod(T,1.0),0.12),230,16)'",
    "-f", "lavfi", "-i", "aevalsrc='if(lt(mod(t,1.0),0.12),0.6*sin(2*PI*1000*t),0.001)':s=48000:d=16",
    "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", src25,
  ]);
  const offGridPieces = [];
  for (let i = 0; i < 25; i++) {
    const a = Number(((i * 16) / 30).toFixed(4));
    const b = Number(((i * 16 + 11) / 30).toFixed(4));
    offGridPieces.push({ a, b, va: a, vb: b });
  }
  const plan25 = path.join(dir, "plan25.json");
  writeFileSync(plan25, JSON.stringify({ pieces: offGridPieces }));
  execFileSync("python3", ["-I", "-B", path.join(KIT, "scripts", "cut_from_plan.py"), plan25, src25, "--out", out25, "--fps", "25"]);
  const avg25 = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries",
    "stream=avg_frame_rate", "-of", "csv=p=0", out25], { encoding: "utf8" }).trim();
  assert.equal(avg25, "25/1");
  const lagCheck25 = JSON.parse(execFileSync("python3", ["-I", "-B", "-c", `
import array, json, math, subprocess
rv = subprocess.check_output(["ffmpeg","-v","error","-i",${JSON.stringify(out25)},"-vf","fps=100:start_time=0,scale=16:9","-an","-f","rawvideo","-pix_fmt","rgb24","-"])
ra = subprocess.check_output(["ffmpeg","-v","error","-i",${JSON.stringify(out25)},"-af","aresample=16000:async=1:first_pts=0","-vn","-ac","1","-ar","16000","-f","s16le","-"])
fb = 16*9*3; nf = len(rv)//fb
vs = [1.0 if sum(rv[i*fb:(i+1)*fb])/fb > 100 else 0.0 for i in range(nf)]
s = array.array("h"); s.frombytes(ra); hop = 16000.0/100; na = int(len(s)/hop)
as_ = [1.0 if math.sqrt(sum(x*x for x in s[round(i*hop):round((i+1)*hop)])/hop) > 2000 else 0.0 for i in range(na)]
n = min(len(vs), len(as_)); half = n // 2
lags = []
for lo, hi in ((0, half), (half, n)):
    vsub, asub = vs[lo:hi], as_[lo:hi]
    best = max(range(-30, 31), key=lambda k: sum(vsub[j+k]*asub[j] for j in range(max(0,-k), min(len(vsub), len(vsub)-k))))
    lags.append(best * 10)
print(json.dumps(lags))
`], { encoding: "utf8" }));
  for (const ms of lagCheck25) {
    assert.ok(Math.abs(ms) <= 30, `25 fps multi-piece cut drifted to ${ms} ms (lags: ${JSON.stringify(lagCheck25)})`);
  }
  rmSync(dir, { recursive: true, force: true });
});

test("probe_streams flags rate mismatches, multi-track audio, hidden VFR, MKV 60fps, audio-only, truncation, and URLs", { skip: !hasFfmpeg && "ffmpeg is not installed" }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-probe-"));
  const script = path.join(KIT, "scripts", "probe_streams.py");
  try {
    const cam30a = path.join(dir, "cam30a.mp4");
    const cam30b = path.join(dir, "cam30b.mp4");
    const cam2997 = path.join(dir, "cam2997.mp4");
    const cam44k = path.join(dir, "cam44k.mp4");
    const audioOnly = path.join(dir, "mic48k.m4a");
    const multiAudio = path.join(dir, "multi_audio.mp4");
    const mkv60 = path.join(dir, "obs60.mkv");
    const hiddenVfr = path.join(dir, "hidden_vfr.mkv");
    const truncMp4 = path.join(dir, "trunc.mp4");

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
    // S4: standalone audio-only file matching program 48 kHz clock.
    execFileSync("ffmpeg", [
      "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=2",
      "-c:a", "aac", "-ar", "48000", audioOnly,
    ]);
    // L3: single file carrying two audio tracks with different sample rates (48k + 44.1k).
    execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=s=160x90:r=30:d=1",
      "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=1",
      "-f", "lavfi", "-i", "sine=frequency=660:sample_rate=44100:duration=1",
      "-map", "0:v", "-map", "1:a", "-map", "2:a",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a:0", "aac", "-ar:a:0", "48000",
      "-c:a:1", "aac", "-ar:a:1", "44100", multiAudio,
    ]);
    // S3: steady 60 fps MKV (1 ms container timebase causes 5.9% rounding deltas).
    makeClip(mkv60, "60", 48000);
    // S7: hidden VFR in MKV with clean header (avg == r == 30/1) via one dropped frame, caught ONLY by --scan-frames.
    execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=s=160x90:r=30:d=2",
      "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=2",
      "-vf", "select='not(eq(n,15))'",
      "-fps_mode", "vfr", "-shortest",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", hiddenVfr,
    ]);
    // L4: faststart MP4 truncated mid-mdat so ffprobe emits an error on stderr.
    const fastMp4 = path.join(dir, "fast.mp4");
    execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=s=320x180:r=30:d=2",
      "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=2",
      "-shortest", "-movflags", "+faststart", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", fastMp4,
    ]);
    const rawFast = readFileSync(fastMp4);
    writeFileSync(truncMp4, rawFast.subarray(0, Math.floor(rawFast.length * 0.5)));

    // Matching 30 fps CFR + audio-only 48 kHz track passes --strict cleanly (S4).
    const ok = spawnSync("python3", ["-I", "-B", script, "--strict", "--scan-frames", "40", "--json", cam30a, cam30b, audioOnly], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr || ok.stdout);
    assert.deepEqual(JSON.parse(ok.stdout).warnings, []);

    // Steady 60 fps MKV passes --scan-frames --strict cleanly (S3).
    const okMkv60 = spawnSync("python3", ["-I", "-B", script, "--strict", "--scan-frames", "60", "--json", mkv60], { encoding: "utf8" });
    assert.equal(okMkv60.status, 0, okMkv60.stderr || okMkv60.stdout);

    // Mixed 30 vs 30000/1001 fails --strict.
    const fpsMismatch = spawnSync("python3", ["-I", "-B", script, "--strict", "--json", cam30a, cam2997], { encoding: "utf8" });
    assert.equal(fpsMismatch.status, 1);
    assert.match(fpsMismatch.stdout, /mismatched video frame rates/i);

    // Mixed 48k vs 44.1k across files fails --strict.
    const srMismatch = spawnSync("python3", ["-I", "-B", script, "--strict", "--json", cam30a, cam44k], { encoding: "utf8" });
    assert.equal(srMismatch.status, 1);
    assert.match(srMismatch.stdout, /mismatched audio sample rates/i);

    // L3: Mixed 48k + 44.1k audio tracks inside ONE file fails --strict.
    const multiAudioRes = spawnSync("python3", ["-I", "-B", script, "--strict", "--json", multiAudio], { encoding: "utf8" });
    assert.equal(multiAudioRes.status, 1);
    assert.match(multiAudioRes.stdout, /mismatched sample rates/i);

    // S7: Hidden VFR passes header-only check (--scan-frames 0) and is caught ONLY by --scan-frames 40.
    const headerOnly = spawnSync("python3", ["-I", "-B", script, "--strict", "--json", hiddenVfr], { encoding: "utf8" });
    assert.equal(headerOnly.status, 0, "fixture must have a clean CFR header so --scan-frames does the real work");
    const vfrRes = spawnSync("python3", ["-I", "-B", script, "--strict", "--scan-frames", "40", "--json", hiddenVfr], { encoding: "utf8" });
    assert.equal(vfrRes.status, 1);
    assert.match(vfrRes.stdout, /frame timestamp jitter/i);

    // L4 & R2-L3: Truncated MP4 fails with exit 2 while still reporting healthy sibling files.
    const truncRes = spawnSync("python3", ["-I", "-B", script, "--strict", "--scan-frames", "120", "--json", cam30a, truncMp4], { encoding: "utf8" });
    assert.equal(truncRes.status, 2);
    assert.match(truncRes.stderr, /partial file|errors/i);
    const truncPayload = JSON.parse(truncRes.stdout);
    assert.equal(truncPayload.sources.length, 1, "healthy files must still be reported when another file errors");
    assert.equal(truncPayload.errors.length, 1);

    // Network URL rejected.
    const badUrl = spawnSync("python3", ["-I", "-B", script, "https://example.com/feed.mp4"], { encoding: "utf8" });
    assert.equal(badUrl.status, 2);
    assert.match(badUrl.stderr, /network URLs/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sync_gate enforces clocks, audio holes, rotation, hashes, multi-camera overlap, drift, 10s anchors, and mouth motion", { skip: !hasFfmpeg && "ffmpeg is not installed" }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "yt-syncgate-"));
  const script = path.join(KIT, "scripts", "sync_gate.py");
  try {
    const master = path.join(dir, "master.mp4");
    const masterNtsc = path.join(dir, "master_2997.mp4");
    const audioHole = path.join(dir, "audio_hole.mp4");
    const vfrMaster = path.join(dir, "vfr_master.mp4");
    const rotatedMaster = path.join(dir, "rotated.mp4");
    const longMaster = path.join(dir, "long_10fps.mp4");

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

    // M2 & S7: MP4 with a 0.5-second audio hole (creates one oversized audio packet).
    execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=s=160x90:r=30:d=3",
      "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=2.5",
      "-af", "asetpts='if(gt(T,1.0),PTS+0.5/TB,PTS)'",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", audioHole,
    ]);
    // S7: VFR MP4 (20fps + 40fps concatenated with stream copy).
    const seg20 = path.join(dir, "s20.mp4");
    const seg40 = path.join(dir, "s40.mp4");
    makeMaster(seg20, "20");
    makeMaster(seg40, "40");
    const vfrList = path.join(dir, "vfr.txt");
    writeFileSync(vfrList, `file '${seg20}'\nfile '${seg40}'\n`);
    execFileSync("ffmpeg", ["-loglevel", "error", "-f", "concat", "-safe", "0", "-i", vfrList, "-c", "copy", vfrMaster]);
    // L1: rotated MP4 (90 deg display metadata).
    execFileSync("ffmpeg", [
      "-loglevel", "error", "-display_rotation:v:0", "90", "-i", master, "-c", "copy", rotatedMaster,
    ]);
    // S7: 22-second 10fps CFR MP4 (220 frames) to exercise the 10-second anchor spacing check.
    execFileSync("ffmpeg", [
      "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=s=160x90:r=10:d=22",
      "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=22",
      "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", longMaster,
    ]);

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

    // 3. M2 & S7: MP4 with a 0.5s audio hole fails during media inspection.
    const holeRes = spawnSync("python3", ["-I", "-B", script, audioHole, planPath], { encoding: "utf8" });
    assert.notEqual(holeRes.status, 0);
    assert.match(holeRes.stderr, /oversized audio packet|audio discontinuity/i);

    // 4. S7: VFR MP4 fails during video frame timing inspection.
    const vfrGateRes = spawnSync("python3", ["-I", "-B", script, vfrMaster, planPath], { encoding: "utf8" });
    assert.notEqual(vfrGateRes.status, 0);
    assert.match(vfrGateRes.stderr, /VFR|timestamp jump/i);

    // 5. L1: Rotated MP4 is rejected cleanly.
    const rotRes = spawnSync("python3", ["-I", "-B", script, rotatedMaster, planPath], { encoding: "utf8" });
    assert.notEqual(rotRes.status, 0);
    assert.match(rotRes.stderr, /rotated export/i);

    // 6. Out-of-sync anchor (> 1 frame) holds.
    const badOffset = validReview();
    badOffset.shots[1].anchors[1] = [82, 2];
    assert.notEqual(runGate(badOffset).status, 0);

    // 7. Drift > 1 frame inside one shot (-1 to +1 = 2 frames) holds.
    const badDrift = validReview();
    badDrift.shots[0].anchors = [[5, -1], [45, 0], [85, 1]];
    assert.notEqual(runGate(badDrift).status, 0);

    // 8. M3: Drift > 1 frame ACROSS two shots in the same speaking turn (-1 in shot 1, +1 in shot 2) holds.
    const splitTurnDrift = validReview();
    splitTurnDrift.shots = [
      {
        speaker: "Host", camera: "cam_host_a", kind: "live", watched: true,
        start: 0, end: 45, mouth: [20, 10, 80, 60],
        anchors: [[4, -1], [22, -1], [41, -1]],
      },
      {
        speaker: "Host", camera: "cam_host_b", kind: "live", watched: true,
        start: 45, end: 90, mouth: [20, 10, 80, 60],
        anchors: [[49, 1], [67, 1], [86, 1]],
      },
      splitTurnDrift.shots[1],
    ];
    const splitRes = runGate(splitTurnDrift);
    assert.notEqual(splitRes.status, 0);
    assert.match(splitRes.stderr, /drift across speaking turn/i);

    // 9. Concurrent speakers reusing same camera holds.
    const sameCam = validReview();
    sameCam.shots[1].camera = "cam_host";
    assert.notEqual(runGate(sameCam).status, 0);

    // 10. Concurrent speakers with overlapping mouth rectangles holds.
    const overlapBox = validReview();
    overlapBox.shots[1].mouth = [40, 30, 80, 60];
    assert.notEqual(runGate(overlapBox).status, 0);

    // 11. Frozen mouth crop (static gray box in bottom-right) holds.
    const frozen = validReview();
    frozen.shots[1].mouth = [180, 100, 80, 60];
    const frozenRes = runGate(frozen);
    assert.notEqual(frozenRes.status, 0);
    assert.match(frozenRes.stderr, /frozen/i);

    // 12. S7: Stale render hash AND stale plan hash both hold.
    const staleRender = validReview();
    staleRender.render = "0".repeat(64);
    assert.notEqual(runGate(staleRender).status, 0);
    const stalePlan = validReview();
    stalePlan.plan = "0".repeat(64);
    assert.notEqual(runGate(stalePlan).status, 0);

    // 13. S7: Non-live shot and unwatched shot both hold.
    const notLive = validReview();
    notLive.shots[0].kind = "still";
    assert.notEqual(runGate(notLive).status, 0);
    const notWatched = validReview();
    notWatched.shots[0].watched = false;
    assert.notEqual(runGate(notWatched).status, 0);

    // 14. Boolean smuggled in numeric anchor field AND L2 giant integer hold cleanly (no traceback).
    const boolSmuggle = validReview();
    boolSmuggle.shots[0].anchors[0] = [5, true];
    assert.notEqual(runGate(boolSmuggle).status, 0);
    writeFileSync(reviewPath, JSON.stringify(validReview()).replace("[5,0]", `[5,${"9".repeat(400)}]`));
    const hugeIntRes = spawnSync("python3", ["-I", "-B", script, master, planPath, reviewPath], { encoding: "utf8" });
    assert.notEqual(hugeIntRes.status, 0);
    assert.match(hugeIntRes.stderr, /^HOLD:/);
    assert.doesNotMatch(hugeIntRes.stderr, /Traceback/);

    // 15. Uncovered gap in speaking turn holds.
    const gap = validReview();
    gap.shots[0].end = 80;
    gap.shots[0].anchors = [[5, 0], [40, 0], [75, 0]];
    assert.notEqual(runGate(gap).status, 0);

    // 16. S7: 10-second anchor spacing check on 22s 10fps clip (10.8s gap holds; 5.5s spacing passes).
    const longPlanPath = path.join(dir, "plan_long.json");
    const longReviewPath = path.join(dir, "review_long.json");
    writeFileSync(longPlanPath, JSON.stringify({
      fps: "10", frames: 220, caption_mode: "none", captions: [],
      chapter_mode: "none", chapters: [], speakers: ["Host"], turns: [["Host", 0, 220]],
    }));
    const longInspect = spawnSync("python3", ["-I", "-B", script, longMaster, longPlanPath], { encoding: "utf8" });
    const longHashes = longInspect.stdout.match(/render ([0-9a-f]{64}) plan ([0-9a-f]{64})/);
    assert.ok(longHashes);
    const makeLongReview = (anchors) => ({
      render: longHashes[1], plan: longHashes[2], reviewer: "Test Editor", timeline_checked: true,
      shots: [{ speaker: "Host", camera: "cam_a", kind: "live", watched: true, start: 0, end: 220, mouth: [30, 15, 100, 60], anchors }],
    });
    writeFileSync(longReviewPath, JSON.stringify(makeLongReview([[2, 0], [110, 0], [218, 0]])));
    assert.notEqual(spawnSync("python3", ["-I", "-B", script, longMaster, longPlanPath, longReviewPath], { encoding: "utf8" }).status, 0);
    writeFileSync(longReviewPath, JSON.stringify(makeLongReview([[2, 0], [55, 0], [110, 0], [165, 0], [218, 0]])));
    const longPass = spawnSync("python3", ["-I", "-B", script, longMaster, longPlanPath, longReviewPath], { encoding: "utf8" });
    assert.equal(longPass.status, 0, longPass.stderr || longPass.stdout);

    // 17. Non-integer 30000/1001 fps CFR master also passes cleanly (L6 clean JS split).
    const ntscPlanPath = path.join(dir, "plan_ntsc.json");
    const ntscMeta = spawnSync("python3", ["-I", "-B", script, masterNtsc, planPath], { encoding: "utf8" });
    const ntscFrames = JSON.parse(ntscMeta.stdout.split("\n")[0]).frames;
    writeFileSync(ntscPlanPath, JSON.stringify({
      fps: "30000/1001", frames: ntscFrames, caption_mode: "none", captions: [],
      chapter_mode: "none", chapters: [], speakers: ["Host"], turns: [["Host", 0, ntscFrames]],
    }));
    const ntscInspect = spawnSync("python3", ["-I", "-B", script, masterNtsc, ntscPlanPath], { encoding: "utf8" });
    const ntscHashes = ntscInspect.stdout.match(/render ([0-9a-f]{64}) plan ([0-9a-f]{64})/);
    assert.ok(ntscHashes);
    const ntscReviewPath = path.join(dir, "review_ntsc.json");
    writeFileSync(ntscReviewPath, JSON.stringify({
      render: ntscHashes[1], plan: ntscHashes[2], reviewer: "Test Editor", timeline_checked: true,
      shots: [{
        speaker: "Host", camera: "cam_host", kind: "live", watched: true,
        start: 0, end: ntscFrames, mouth: [20, 10, 80, 60],
        anchors: [[5, 0], [Math.floor(ntscFrames / 2), 0], [ntscFrames - 5, 0]],
      }],
    }));
    const ntscPass = spawnSync("python3", ["-I", "-B", script, masterNtsc, ntscPlanPath, ntscReviewPath], { encoding: "utf8" });
    assert.equal(ntscPass.status, 0, ntscPass.stderr || ntscPass.stdout);

    // 18. Network URL rejected.
    const badUrl = spawnSync("python3", ["-I", "-B", script, "https://example.com/m.mp4", planPath], { encoding: "utf8" });
    assert.notEqual(badUrl.status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("lipsync_check aligns MP4 and TS streams, stays accurate at 60 fps, filters false positives, enforces sandbox, and rejects bad inputs", { skip: !hasFfmpeg && "ffmpeg is not installed" }, () => {
  const script = path.join(KIT, "scripts", "lipsync_check.py");
  const dir = mkdtempSync(path.join(tmpdir(), "yt-lipsync-"));
  try {
    // S1 & R2-S1: Build real MP4 AND MPEG-TS (.ts) clips with speech-like bursts: in-sync, +400ms late video, -400ms late audio.
    const baseV = path.join(dir, "v.mp4");
    const baseA = path.join(dir, "a.m4a");
    const cond = "between(T,1.0,1.4)+between(T,2.2,2.6)+between(T,3.7,4.2)+between(T,5.1,5.5)";
    const acond = "between(t,1.0,1.4)+between(t,2.2,2.6)+between(t,3.7,4.2)+between(t,5.1,5.5)";
    execFileSync("ffmpeg", [
      "-loglevel", "error", "-f", "lavfi",
      "-i", `color=c=black:s=32x18:r=30:d=7,format=gray,geq=lum='20+200*(${cond})'`,
      "-c:v", "libx264", "-pix_fmt", "yuv420p", baseV,
    ]);
    execFileSync("ffmpeg", [
      "-loglevel", "error", "-f", "lavfi",
      "-i", `aevalsrc='sin(2*PI*440*t)*(0.01+0.5*(${acond}))':s=48000:d=7`,
      "-c:a", "aac", "-ar", "48000", baseA,
    ]);
    const mux = (filename, voff, aoff) => {
      const out = path.join(dir, filename);
      const args = ["-loglevel", "error"];
      if (voff) args.push("-itsoffset", String(voff));
      args.push("-i", baseV);
      if (aoff) args.push("-itsoffset", String(aoff));
      args.push("-i", baseA, "-c", "copy", out);
      execFileSync("ffmpeg", args);
      return out;
    };
    const syncClip = mux("sync.mp4", 0, 0);
    const vLate = mux("vlate.mp4", 0.4, 0);
    const aLate = mux("alate.mp4", 0, 0.4);
    const tsVLate = mux("vlate.ts", 0.4, 0);
    const tsALate = mux("alate.ts", 0, 0.4);

    const probe = `
import array, importlib.util, json, math, os, pathlib, random, subprocess, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("lipsync_check", ${JSON.stringify(script)})
mod = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = mod
spec.loader.exec_module(mod)

def speech_like(n, fps, seed):
    rng = random.Random(seed)
    raw = [0.0] * n
    t = 0.0
    while t < n / fps:
        dur = rng.uniform(0.12, 0.35)
        gap = rng.uniform(0.05, 0.45)
        amp = rng.uniform(0.4, 1.0)
        for i in range(int(t * fps), min(n, int((t + dur) * fps))):
            raw[i] = max(raw[i], amp * math.sin(math.pi * (i / fps - t) / dur))
        t += dur + gap
    return raw

# Pure correlation tests on 20s speech-like signal (meets 15s confidence floor)
fps = 25.0
n = 500
sig = speech_like(n, fps, 42)
audio = [math.exp(3.0 * v) for v in sig]
mouth_sync = list(sig)
mouth_late = [0.0, 0.0, 0.0] + sig[:-3]      # +120ms late picture
mouth_early = sig[4:] + [0.0, 0.0, 0.0, 0.0] # -160ms early picture
mouth_occluded = [float("nan") if i % 3 != 0 else v for i, v in enumerate(sig)]

# R2-S3: Short 8s window must NOT return confidence=ok; 20 unrelated 30s pairs must yield 0 false oks.
short_res = mod.estimate_lag(sig[:200], audio[:200], fps=fps)
false_oks = 0
for s in range(20):
    m_u = speech_like(750, fps, 100 + s * 2)
    a_u = [math.exp(3.0 * v) for v in speech_like(750, fps, 101 + s * 2)]
    r_u = mod.estimate_lag(m_u, a_u, fps=fps)
    if r_u and r_u["confidence"] == "ok":
        false_oks += 1

# R2-S2: 40-second 60 fps synthetic PCM buffer catches integer hop truncation (16000 // 60 drifts ~50ms).
fps60 = 60
dur60 = 40
n60 = fps60 * dur60
sig60 = speech_like(n60, fps60, 77)
pcm = array.array("h", [0] * (16000 * dur60))
for idx in range(len(pcm)):
    t = idx / 16000.0
    fi = min(n60 - 1, int(t * fps60))
    amp = 0.01 + 0.5 * sig60[fi]
    pcm[idx] = int(round(30000 * amp * math.sin(2 * math.pi * 440 * t)))
if sys.byteorder != "little":
    pcm.byteswap()
env60 = mod.compute_audio_envelope(pcm.tobytes(), fps60, n60)
res60_long = mod.estimate_lag(sig60[:len(env60)], env60, fps=float(fps60), max_lag_sec=1.0)

# S1 & R2-S1: Real ffmpeg single-process extract_streams on MP4 AND MPEG-TS (.ts) delayed clips.
def probe_clip(clip_path, rate):
    w, h = 16, 9
    raw_v, raw_a = mod.extract_streams(pathlib.Path(clip_path), 0.0, 6.0, rate, None, w, h)
    fb = w * h * 3
    nf = len(raw_v) // fb
    mouth = [sum(raw_v[i * fb : (i + 1) * fb]) / fb for i in range(nf)]
    aenv = mod.compute_audio_envelope(raw_a, rate, nf)
    return mod.estimate_lag(mouth[:len(aenv)], aenv, fps=float(rate), max_lag_sec=1.0)

# M1 & R2-S2/L1/L2: Non-macOS refusal (even with spoofed env), plus real macOS sandbox-exec verification.
orig_platform = sys.platform
orig_env = os.environ.get(mod.SANDBOX_ENV)
sys.platform = "linux"
os.environ[mod.SANDBOX_ENV] = "1"
non_mac_blocked = False
try:
    mod.ensure_network_sandbox(["x.mp4", "--times", "0"], False)
except RuntimeError:
    non_mac_blocked = True
finally:
    sys.platform = orig_platform
    if orig_env is None:
        os.environ.pop(mod.SANDBOX_ENV, None)
    else:
        os.environ[mod.SANDBOX_ENV] = orig_env

mac_sandbox_ok = None
mac_spoof_blocked = None
if sys.platform == "darwin":
    # Spoofed SANDBOX_ENV outside sandbox must raise RuntimeError (cannot bypass macOS sandbox).
    os.environ[mod.SANDBOX_ENV] = "1"
    try:
        mod.ensure_network_sandbox(["x.mp4", "--times", "0"], True)
        mac_spoof_blocked = False
    except RuntimeError:
        mac_spoof_blocked = True
    finally:
        os.environ.pop(mod.SANDBOX_ENV, None)
    # Real sandbox-exec using the script's own SANDBOX_EXEC + SANDBOX_PROFILE must block sockets.
    script_p = ${JSON.stringify(script)}
    out_sb = subprocess.check_output([
        str(mod.SANDBOX_EXEC), "-p", mod.SANDBOX_PROFILE, sys.executable, "-I", "-B", "-c",
        f"import importlib.util, sys; sys.dont_write_bytecode=True; "
        f"s=importlib.util.spec_from_file_location('lc', {script_p!r}); "
        f"m=importlib.util.module_from_spec(s); sys.modules[s.name]=m; s.loader.exec_module(m); "
        f"print('BLOCKED' if m.verify_network_blocked() else 'OPEN')"
    ], text=True).strip()
    mac_sandbox_ok = (out_sb == "BLOCKED") and (not mod.verify_network_blocked())

print(json.dumps({
    "sync": mod.estimate_lag(mouth_sync, audio, fps=fps),
    "late": mod.estimate_lag(mouth_late, audio, fps=fps),
    "early": mod.estimate_lag(mouth_early, audio, fps=fps),
    "occluded": mod.estimate_lag(mouth_occluded, audio, fps=fps),
    "short_conf": short_res["confidence"],
    "false_oks": false_oks,
    "res60_long": res60_long,
    "real_sync_25": probe_clip(${JSON.stringify(syncClip)}, 25),
    "real_vlate_25": probe_clip(${JSON.stringify(vLate)}, 25),
    "real_alate_25": probe_clip(${JSON.stringify(aLate)}, 25),
    "ts_vlate_25": probe_clip(${JSON.stringify(tsVLate)}, 25),
    "ts_alate_25": probe_clip(${JSON.stringify(tsALate)}, 25),
    "non_mac_blocked": non_mac_blocked,
    "mac_sandbox_ok": mac_sandbox_ok,
    "mac_spoof_blocked": mac_spoof_blocked,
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
    assert.equal(out.short_conf, "low", "8s window must be low confidence");
    assert.equal(out.false_oks, 0, `expected 0 false oks on unrelated signals, got ${out.false_oks}`);

    // R2-S2: 40-second 60 fps drift test (tight 15 ms bound catches integer hop truncation).
    assert.equal(out.res60_long.confidence, "ok");
    assert.ok(Math.abs(out.res60_long.lag_ms) <= 15, `60fps 40s drifted to ${out.res60_long.lag_ms} ms`);

    // S1 & R2-S1 assertions on real MP4 and MPEG-TS (.ts) streams:
    assert.ok(Math.abs(out.real_sync_25.lag_ms) <= 40, `sync mp4 got ${out.real_sync_25.lag_ms}`);
    assert.ok(Math.abs(out.real_vlate_25.lag_ms - 400) <= 45, `vlate mp4 got ${out.real_vlate_25.lag_ms}`);
    assert.ok(Math.abs(out.real_alate_25.lag_ms + 400) <= 45, `alate mp4 got ${out.real_alate_25.lag_ms}`);
    assert.ok(Math.abs(out.ts_vlate_25.lag_ms - 400) <= 45, `vlate ts got ${out.ts_vlate_25.lag_ms}`);
    assert.ok(Math.abs(out.ts_alate_25.lag_ms + 400) <= 45, `alate ts got ${out.ts_alate_25.lag_ms}`);
    assert.equal(out.non_mac_blocked, true, "non-macOS must refuse MediaPipe without --allow-mediapipe-network");
    if (process.platform === "darwin") {
      assert.equal(out.mac_sandbox_ok, true, "macOS sandbox-exec profile must block network sockets");
      assert.equal(out.mac_spoof_blocked, true, "spoofed env var or --allow-mediapipe-network must not bypass macOS sandbox");
    }

    // CLI guards reject URLs, malformed/zero crops, and negative times.
    const badUrl = spawnSync("python3", ["-I", "-B", script, "https://example.com/v.mp4", "--times", "0"], { encoding: "utf8" });
    assert.equal(badUrl.status, 2);
    const badCrop = spawnSync("python3", ["-I", "-B", script, script, "--times", "0", "--crop", "0:100:0:0"], { encoding: "utf8" });
    assert.equal(badCrop.status, 2);
    const badTime = spawnSync("python3", ["-I", "-B", script, script, "--times", "-5"], { encoding: "utf8" });
    assert.equal(badTime.status, 2);
    assert.equal(existsSync(path.join(KIT, "scripts", "__pycache__")), false, "tests must never create __pycache__");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
