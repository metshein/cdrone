// File store tests with an in-memory localStorage.
import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, FileStore, cleanName } from "../js/files.js";
import { EXAMPLE_BLOCKS, parseBlocks } from "../js/blocks.js";

function memory(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("names are made safe", () => {
  assert.equal(cleanName(" ruut "), "ruut.py");
  assert.equal(cleanName("ruut.PY"), "ruut.py");
  assert.equal(cleanName("../a<b>"), "..ab.py");
  assert.equal(cleanName(" .py"), "");
  assert.equal(cleanName("ruut.py", BLOCKS), "ruut.plokid");
  assert.equal(cleanName("ruut.plokid"), "ruut.py");
});

test("the program of the first version is kept", () => {
  const store = new FileStore(memory({ "cdrone.program": "old" }), "example");
  assert.deepEqual([store.names(), store.read(store.current)], [["programm.py"], "old"]);
});

test("adding never overwrites and removing leaves one file", () => {
  const store = new FileStore(memory(), "example");
  assert.equal(store.add("a.py", "1"), "a.py");
  assert.equal(store.add("a.py", "2"), "a 2.py");
  assert.equal(store.read("a.py"), "1");
  store.add("b.plokid", "1");
  assert.equal(store.add("b.plokid", "2"), "b 2.plokid");
  assert.equal(store.rename("a.py", "a 2.py"), false);
  for (const name of store.names()) store.remove(name);
  assert.equal(store.names().length, 1);
  assert.equal(store.current, store.names()[0]);
});

test("only block programs are read as blocks", () => {
  assert.equal(parseBlocks(EXAMPLE_BLOCKS).blocks.blocks[0].type, "drone_start");
  for (const bad of ["print(1)", "{}", "null", '{"blocks":{"blocks":[]}}']) assert.throws(() => parseBlocks(bad), bad);
});

test("another tab does not change which program this tab saves", () => {
  const storage = memory();
  const one = new FileStore(storage, "example");
  const two = new FileStore(storage, "example");
  two.add("b.py", "2");
  assert.deepEqual([one.current, two.current, new FileStore(storage, "example").current], ["programm.py", "b.py", "b.py"]);
});
