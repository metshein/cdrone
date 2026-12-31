// Tests of the library version shown on the page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isNewer, VERSION, versionText } from "../js/library.js";

test("the shown version is the installed one", async () => {
  const shim = await readFile(new URL("../py/shim.py", import.meta.url), "utf8");
  assert.ok(shim.includes(`"codrone-edu==${VERSION}"`));
});

test("versions are compared by number", () => {
  assert.equal(isNewer("2.12", "2.11"), true);
  assert.equal(isNewer("2.11.1", "2.11"), true);
  assert.equal(isNewer("3.0", "2.11"), true);
  assert.equal(isNewer("2.9", "2.11"), false);
  assert.equal(isNewer("2.11", "2.11"), false);
});

test("a newer version is mentioned, no answer is not a problem", async (t) => {
  const answer = (body) => t.mock.method(globalThis, "fetch", body);
  answer(async () => Response.json({ info: { version: "99.1" } }));
  assert.equal(await versionText(), `Teek codrone-edu ${VERSION} (uuem versioon 99.1 on väljas)`);
  answer(async () => Response.json({ info: { version: VERSION } }));
  assert.equal(await versionText(), `Teek codrone-edu ${VERSION}`);
  answer(async () => { throw new Error("no internet"); });
  assert.equal(await versionText(), `Teek codrone-edu ${VERSION}`);
});
