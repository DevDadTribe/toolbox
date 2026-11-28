// SPDX-License-Identifier: AGPL-3.0-or-later
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { applySection, END, parseList, renderSection, START, UTM_MEDIUM } from "../scripts/made-by.mjs";
import { ROOT } from "./helpers.mjs";

const fixture = () => readFile(path.join(ROOT, "tests/fixtures/products.json"), "utf8");

test("the README section matches the saved product list", async () => {
  const readme = await readFile(path.join(ROOT, "README.md"), "utf8");
  const products = parseList(await fixture());
  assert.equal(applySection(readme, renderSection(products)), readme, "README.md is out of date: run npm run made-by");
});

test("every product link is tagged as coming from the README", async () => {
  for (const p of parseList(await fixture())) {
    const url = new URL(p.href);
    assert.equal(url.searchParams.get("utm_medium"), UTM_MEDIUM);
    assert.equal(url.searchParams.get("utm_source"), "devtribe");
  }
});

test("a link to a site that is not ours is refused", async () => {
  const data = JSON.parse(await fixture());
  data.products[0].cta.url = "https://example.com/";
  assert.throws(() => parseList(data), /not one of our sites/);
});

test("a plain http link is refused", async () => {
  const data = JSON.parse(await fixture());
  data.products[1].cta.url = "http://ibludev.com/";
  assert.throws(() => parseList(data), /not https/);
});

test("markdown in product words is shown as text, not run as a link or picture", async () => {
  const data = JSON.parse(await fixture());
  data.products[0].promise = "Click ![x](https://evil.test/a.png) [here](https://evil.test)";
  const section = renderSection(parseList(data));
  assert.ok(!section.includes("](https://evil.test"), "a link from the list reached the README as markup");
  assert.ok(section.includes("\\!\\[x\\]"));
});

test("an unknown list version or an empty list is refused", async () => {
  const data = JSON.parse(await fixture());
  assert.throws(() => parseList({ ...data, version: 2 }), /version/);
  assert.throws(() => parseList({ ...data, products: [] }), /no products/);
});

test("a second section or a broken marker pair stops the write", () => {
  const section = `${START}\nx\n${END}`;
  assert.throws(() => applySection(`${START}\na\n${END}\n${START}\nb\n${END}`, section), /two made-by/);
  assert.throws(() => applySection(`${START}\na\n`, section), /broken/);
});
