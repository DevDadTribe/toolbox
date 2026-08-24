import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { ROOT } from "./helpers.mjs";

async function loadJson(rel) {
  return JSON.parse(await readFile(path.join(ROOT, rel), "utf8"));
}

function frontmatter(markdown, label) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, `${label}: missing YAML frontmatter`);
  return match[1];
}

function field(block, key) {
  const match = block.match(new RegExp(`^${key}:[ \\t]*(.*)$`, "m"));
  return match ? match[1].trim() : null;
}

async function skillDirs() {
  const entries = await readdir(path.join(ROOT, "skills"), { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

test("every skill directory has a SKILL.md whose name matches the directory", async () => {
  const dirs = await skillDirs();
  assert.ok(dirs.length >= 1, "no skills found");
  for (const dir of dirs) {
    const file = path.join(ROOT, "skills", dir, "SKILL.md");
    await stat(file);
    const block = frontmatter(await readFile(file, "utf8"), `skills/${dir}/SKILL.md`);
    assert.equal(field(block, "name"), dir, `skills/${dir}: frontmatter name must equal the directory name`);
    assert.ok((field(block, "description") ?? "").length > 20, `skills/${dir}: description is missing or too short`);
  }
});

test("every output style has a name and description", async () => {
  const files = (await readdir(path.join(ROOT, "output-styles"))).filter((f) => f.endsWith(".md")).sort();
  assert.ok(files.length >= 1, "no output styles found");
  for (const file of files) {
    const block = frontmatter(await readFile(path.join(ROOT, "output-styles", file), "utf8"), `output-styles/${file}`);
    assert.ok(field(block, "name"), `output-styles/${file}: missing name`);
    assert.ok(field(block, "description"), `output-styles/${file}: missing description`);
  }
});

test("every derived skill declares source, licence, and pin, and its upstream is in THIRD_PARTY_NOTICES.md", async () => {
  const notices = await readFile(path.join(ROOT, "THIRD_PARTY_NOTICES.md"), "utf8");
  let derived = 0;
  for (const dir of await skillDirs()) {
    const block = frontmatter(await readFile(path.join(ROOT, "skills", dir, "SKILL.md"), "utf8"), dir);
    const source = block.match(/^\s+source:\s*(\S+)/m)?.[1];
    if (!source) continue;
    derived += 1;
    assert.ok(block.match(/^\s+license:\s*\S+/m), `skills/${dir}: derived skill has source but no license`);
    assert.ok(block.match(/^\s+pinned:\s*\S+/m), `skills/${dir}: derived skill has source but no pinned commit/date`);
    const slug = source.match(/github\.com\/([^/\s)]+\/[^/\s)]+)/)?.[1];
    assert.ok(slug, `skills/${dir}: source is not a GitHub URL: ${source}`);
    assert.ok(notices.includes(slug), `THIRD_PARTY_NOTICES.md does not mention ${slug} (used by skills/${dir})`);
    assert.ok(notices.includes(`skills/${dir}/SKILL.md`), `THIRD_PARTY_NOTICES.md does not list skills/${dir}/SKILL.md`);
  }
  assert.ok(derived >= 1, "expected at least one derived skill");
});

test("Claude and Codex manifests agree, and both marketplaces point at this plugin", async () => {
  const claude = await loadJson(".claude-plugin/plugin.json");
  const codex = await loadJson(".codex-plugin/plugin.json");
  const claudeMarket = await loadJson(".claude-plugin/marketplace.json");
  const codexMarket = await loadJson(".agents/plugins/marketplace.json");
  const pkg = await loadJson("package.json");

  for (const key of ["name", "version", "description", "license", "repository", "homepage"]) {
    assert.equal(codex[key], claude[key], `plugin manifests disagree on ${key}`);
  }
  assert.equal(claude.skills, "./skills/");
  assert.equal(codex.skills, "./skills/");
  assert.equal(pkg.version, claude.version, "package.json version must match the plugin version");

  assert.equal(claudeMarket.plugins.length, 1);
  assert.equal(claudeMarket.plugins[0].name, claude.name);
  assert.equal(claudeMarket.plugins[0].source, "./");
  assert.equal(claudeMarket.plugins[0].version, claude.version);

  assert.equal(codexMarket.plugins.length, 1);
  assert.equal(codexMarket.plugins[0].name, codex.name);
  assert.equal(codexMarket.plugins[0].source.source, "url");
  assert.ok(codexMarket.plugins[0].source.url.startsWith(claude.repository), "Codex marketplace URL must be this repository");
  assert.equal(codexMarket.name, claudeMarket.name, "marketplace names must match across providers");
});

test("README documents every shipped skill and output style", async () => {
  const readme = await readFile(path.join(ROOT, "README.md"), "utf8");
  for (const dir of await skillDirs()) {
    assert.ok(readme.includes(`\`${dir}\``), `README.md does not mention skill ${dir}`);
  }
  for (const file of (await readdir(path.join(ROOT, "output-styles"))).filter((f) => f.endsWith(".md"))) {
    const block = frontmatter(await readFile(path.join(ROOT, "output-styles", file), "utf8"), file);
    const name = field(block, "name");
    assert.ok(readme.includes(`\`${name}\``), `README.md does not mention output style ${name}`);
  }
});
