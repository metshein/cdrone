// Tests of the help texts and their search. The browser tests compare them with the library.
import test from "node:test";
import assert from "node:assert/strict";
import { blockSections, searchBlocks, TEXTS } from "../js/block-docs.js";
import { argumentsOf, FULL, nameOf, search } from "../js/docs-panel.js";
import { exampleOf, NAMES, warningOf } from "../js/examples.js";
import { DOCS } from "../js/docs.js";
import { PARAMS } from "../js/reference.js";

const names = (sections) => sections.flatMap((s) => s.items.map((i) => i[0].split("(")[0]));

test("every command has both languages and an explanation for each argument", () => {
  for (const item of FULL.flatMap((s) => s.items)) {
    assert.ok(item?.[1] && item[2], String(item));
    for (const name of argumentsOf(item)) assert.equal(PARAMS[item[3]?.[name] ?? name]?.length, 2, `${item[0]}: ${name}`);
  }
});

test("the full reference has no duplicates and contains the beginner guide", () => {
  const full = names(FULL);
  assert.equal(new Set(full).size, full.length);
  assert.deepEqual(names(DOCS).filter((n) => !full.includes(n)), []);
});

test("every command that is not an old name has an example that uses it", () => {
  const items = FULL.flatMap((s) => s.items);
  for (const item of items) {
    const name = nameOf(item);
    if (!item[1].startsWith("Vana nimi")) assert.ok(exampleOf(name)?.includes(`.${name}(`), name);
    assert.ok(!warningOf(name) || warningOf(name).length === 2, name);
  }
  assert.deepEqual(NAMES.filter((n) => !items.some((i) => nameOf(i) === n)), []);
});

test("arguments are read from the call", () => {
  assert.deepEqual(argumentsOf(['f(a, b="x, y", c=0.5, d=None)']), ["a", "b", "c", "d"]);
  assert.deepEqual(argumentsOf(["f()"]), []);
});

test("search finds names and words in both languages, with or without accents", () => {
  assert.deepEqual(names(search("get_height")), ["get_height"]);
  assert.ok(names(search("kõrgus")).includes("get_height"));
  assert.deepEqual(names(search("KORGUS")), names(search("kõrgus")));
  assert.ok(names(search("temperature")).includes("get_drone_temperature"));
  assert.ok(names(search("puldi tule")).includes("set_controller_LED"));
  assert.equal(search("swarm").length, 1);
  assert.deepEqual(search("qqqq"), []);
});

test("every block in the menu has a name and an explanation in both languages", () => {
  for (const language of ["et", "en"]) {
    const items = blockSections(language).flatMap((s) => s.items);
    assert.deepEqual(items.map((i) => i.type).sort(), Object.keys(TEXTS).sort());
    for (const item of items) assert.ok(item.name && !item.name.includes("%1") && item.text, item.type);
  }
  for (const [type, text] of Object.entries(TEXTS)) assert.ok(!text.warning || text.warning.length === 2, type);
});

test("search finds blocks by their words and choices", () => {
  const types = (query) => searchBlocks(query, "et").flatMap((s) => s.items.map((i) => i.type));
  assert.ok(types("korgus").includes("drone_height"));
  assert.ok(types("vikerkaar").includes("drone_light_effect"));
  assert.deepEqual(types("qqqq"), []);
});
