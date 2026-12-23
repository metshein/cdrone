// End-to-end tests: the real page, real Python and library, simulated controller.
const frame = document.getElementById("page");
const tests = [];
const test = (name, body) => tests.push({ name, body });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (ok, message) => { if (!ok) throw new Error(message); };

async function until(check, what, ms = 20000) {
  const end = performance.now() + ms;
  while (!check()) {
    if (performance.now() > end) throw new Error(`Timed out: ${what}. Output: ${el("output").textContent.slice(-600)}`);
    await sleep(20);
  }
}

const app = () => frame.contentWindow.app;
const el = (id) => frame.contentDocument.getElementById(id);
const output = () => el("output").textContent;
const commands = () => app().port.commands.map((c) => c.join(","));
const LAND = "7,18", TAKEOFF = "7,17", STOP = "1,0";
const IMPORT = "from codrone_edu.drone import *\n";

async function start(code) {
  await until(() => !el("run").disabled, "Run is enabled", 60000);
  app().port.received.length = 0;
  app().setCode(code);
  el("run").click();
}
const finished = (ms) => until(() => !app().runner.running, "program end", ms);

test("connect shows the battery", async () => {
  await until(() => frame.contentWindow.app && !el("connect").disabled, "page load");
  el("connect").click();
  await until(() => el("battery").textContent === "Aku 87%", "battery");
});

test("example flight sends the correct commands", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
print("BATTERY", drone.get_battery())
drone.takeoff()
drone.hover(3)
print("HOVERED")
drone.land()
drone.close()
print("END")`);
  await finished(40000);
  assert(/BATTERY 87[\s\S]*HOVERED[\s\S]*END/.test(output()), output());
  const c = commands();
  assert(c.includes(TAKEOFF) && c.lastIndexOf(LAND) > c.lastIndexOf(TAKEOFF), c.join(" "));
  const r = app().port.received;
  const takeoff = r.findLast((p) => p.type === 0x11 && p.data[1] === 0x11);
  const landing = r.find((p) => p.type === 0x11 && p.data[1] === 0x12);
  assert(landing.time - takeoff.time > 6900, `only ${landing.time - takeoff.time} ms between takeoff and landing`);
});

test("Python has no access to the website", async () => {
  await start(`import js
print("ORIGIN", js.location.origin, js.self.origin)
try:
    r = await js.fetch("${location.origin}/index.html")
    print("LEAK", r.status)
except Exception as e:
    print("BLOCKED")`);
  await finished();
  assert(output().includes("BLOCKED") && !output().includes("LEAK"), output());
});

test("Land interrupts an infinite loop", async () => {
  await start(IMPORT + "drone = Drone()\ndrone.pair()\ndrone.takeoff()\nprint('LOOP')\nwhile True: pass");
  await until(() => output().includes("LOOP"), "loop");
  await sleep(300);
  const clicked = performance.now();
  el("land").click();
  await until(() => commands().includes(LAND), "landing command", 1000);
  assert(performance.now() - clicked < 300, `took ${performance.now() - clicked} ms`);
  assert(!app().runner.running, "still running");
  await until(() => app().port.flight === 0x10, "on the ground");
});

test("Stop is not delayed by a program that floods commands and output", async () => {
  await start(IMPORT + "drone = Drone()\ndrone.pair()\nprint('LOOP')\nwhile True:\n    drone.sendControl(10, 0, 0, 0)\n    print('x' * 50)");
  await until(() => output().includes("LOOP"), "loop");
  await sleep(1000);
  const clicked = performance.now();
  el("stop").click();
  await until(() => commands().includes(STOP), "stop command", 1000);
  assert(performance.now() - clicked < 300, `took ${performance.now() - clicked} ms`);
  await sleep(500);
  const last = app().port.received.filter((p) => p.type === 0x11 || p.type === 0x10).at(-1);
  assert(last.type === 0x11 && last.data[0] === 1, "a control packet was sent after Stop");
});

test("an error in the program is shown and the drone lands", async () => {
  await start(IMPORT + "drone = Drone()\ndrone.pair()\ndrone.takeoff()\nprint(missing)");
  await finished();
  await until(() => commands().includes(LAND), "landing command", 1000);
  assert(output().includes('File "program.py", line 5') && output().includes("NameError"), output());
  assert(!output().includes("_pyodide"), "Pyodide frames are visible");
  await until(() => app().port.flight === 0x10, "on the ground");
});

test("controller buttons reach a loop without sleep", async () => {
  await start(IMPORT + "drone = Drone()\ndrone.pair()\nprint('WAIT')\nwhile not drone.l1_pressed(): pass\nprint('PRESSED')");
  await until(() => output().includes("WAIT"), "wait");
  app().port.press(1);
  await until(() => output().includes("PRESSED"), "button", 3000);
  await finished();
});

test("hiding the page lands the drone", async () => {
  await start(IMPORT + "drone = Drone()\ndrone.pair()\ndrone.takeoff()\nprint('LOOP')\nwhile True: pass");
  await until(() => output().includes("LOOP"), "loop");
  const doc = frame.contentDocument;
  Object.defineProperty(doc, "hidden", { value: true, configurable: true });
  doc.dispatchEvent(new Event("visibilitychange"));
  delete doc.hidden;
  await until(() => commands().includes(LAND), "landing command", 1000);
  assert(!app().runner.running, "still running");
});

test("unplugging the cable ends the program", async () => {
  await start("import time\nprint('LOOP')\nwhile True: time.sleep(0.1)");
  await until(() => output().includes("LOOP"), "loop");
  app().port.unplug();
  await until(() => output().includes("Ühendus puldiga katkes"), "message", 1000);
  assert(!app().runner.running && el("land").disabled, "page still looks connected");
});

const browser = new URLSearchParams(location.search).get("browser");
const report = (message) => fetch("/result", { method: "POST", body: JSON.stringify({ browser, ...message }) }).catch(() => {});
await report({ agent: navigator.userAgent });
for (const { name, body } of tests) {
  let error = null;
  try { await body(); } catch (e) { error = e.message; }
  document.getElementById("log").textContent += `${error ? "FAIL" : "ok"} ${name} ${error ?? ""}\n`;
  await report({ test: name, error });
}
await report({ complete: true });
