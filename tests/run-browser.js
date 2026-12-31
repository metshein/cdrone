// Runs tests/browser.html in headless Chrome and Firefox. Needs an internet connection.
// Usage: node tests/run-browser.js [chrome] [firefox]
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { once } from "node:events";
import os from "node:os";
import path from "node:path";
import { startServer } from "./server.js";

const BROWSERS = {
  chrome: { exe: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
    args: (dir, url) => ["--headless=new", "--no-first-run", `--user-data-dir=${dir}`, url] },
  firefox: { exe: process.env.FIREFOX_PATH ?? "C:/Program Files/Mozilla Firefox/firefox.exe",
    args: (dir, url) => ["--headless", "--no-remote", "--profile", dir, url] },
};
const PARTS = 5; // the tests are divided between browsers that run at the same time
const TIMEOUT = 120000;
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BROWSERS);
const reports = {}; // browser and part -> function that receives its messages
const server = await startServer(0, (message) => reports[message.browser]?.(message));

async function runIn(name, part) {
  const id = `${name}-${part}`;
  const dir = await mkdtemp(path.join(os.tmpdir(), "cdrone-"));
  const url = `http://localhost:${server.address().port}/tests/browser.html?browser=${id}&part=${part}&parts=${PARTS}`;
  const lines = [];
  const started = performance.now();
  let failed = false;
  let complete = false;
  const finished = new Promise((resolve) => {
    setTimeout(resolve, TIMEOUT).unref();
    reports[id] = (message) => {
      if (message.agent) lines.push(`  ${message.agent}`);
      if (message.test) lines.push(`  ${message.error ? "FAIL" : "ok  "} ${message.test}${message.error ? `\n       ${message.error}` : ""}`);
      failed ||= Boolean(message.error);
      if (message.complete) { complete = true; resolve(); }
    };
  });
  const browser = spawn(BROWSERS[name].exe, BROWSERS[name].args(dir, url), { stdio: "ignore" });
  await finished;
  if (!complete) lines.push(`  FAIL not finished in ${TIMEOUT / 1000} s`);
  console.log(`\n${name}, part ${part + 1}, ${Math.round((performance.now() - started) / 1000)} s\n${lines.join("\n")}`);
  browser.kill();
  await Promise.race([once(browser, "exit"), new Promise((r) => setTimeout(r, 3000))]);
  await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});
  return complete && !failed;
}

const passed = await Promise.all(names.flatMap((name) => Array.from({ length: PARTS }, (_, part) => runIn(name, part))));
process.exit(passed.every(Boolean) ? 0 : 1);
