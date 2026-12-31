// End-to-end tests: the real page, real Python and library, simulated controller.
import { blockSections } from "../js/block-docs.js";
import { DOCS } from "../js/docs.js";
import { FULL, nameOf } from "../js/docs-panel.js";
import { exampleOf } from "../js/examples.js";
import { OMITTED } from "../js/reference.js";
import { SimulatedPort } from "../js/simulator.js";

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

test("joysticks, sensors, distance moves and turns work", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
drone.takeoff()
print("WAIT")
while drone.get_right_joystick_y() == 0: pass
print("STICK", drone.get_right_joystick_y())
print("FRONT", drone.get_front_range("cm"), drone.detect_wall(50))
drone.move_forward(20, units="cm", speed=0.5)
drone.turn_left(90)
print("LEFT", drone.get_angle_z())
drone.turn_right(90)
print("RIGHT", drone.get_angle_z())
drone.land()
print("END")`);
  await until(() => output().includes("WAIT"), "wait");
  app().port.moveJoysticks(0, 0, 0, -40);
  await finished(40000);
  assert(/STICK -40\nFRONT 999.0 False/.test(output()) && output().includes("END"), output());
  const left = Number(output().match(/LEFT (-?\d+)/)[1]);
  const right = Number(output().match(/RIGHT (-?\d+)/)[1]);
  assert(left > 80 && left < 130 && Math.abs(right) < 45, output());
});

test("every documented command exists in the library with the same arguments", async () => {
  const items = [...DOCS, ...FULL].flatMap((s) => s.items);
  const calls = items.map(([call]) => call);
  const alsoNamed = items.flatMap(([, et]) => et.match(/\w+_pressed/g) ?? []).map((name) => name + "()");
  const examples = [...[...DOCS, ...FULL].map((s) => s.example), ...items.map((i) => exampleOf(nameOf(i)))].filter(Boolean);
  await start(IMPORT + `import ast, inspect, json, re
calls, examples = json.loads(${JSON.stringify(JSON.stringify([[...calls, ...alsoNamed], examples]))})
bad = []
for call in calls:
    node = ast.parse(call).body[0].value
    params = inspect.signature(getattr(Drone, node.func.id)).parameters
    names = list(params)[1:]
    given = [a.id for a in node.args] + [k.arg for k in node.keywords]
    if given != names[:len(given)]: bad.append(call)
    for k in node.keywords:
        if params[k.arg].default != eval(ast.unparse(k.value)): bad.append(call)
    for n in names[len(given):]:
        if params[n].default is inspect.Parameter.empty: bad.append(call)
for example in examples: compile(example, "example", "exec")
known = {call.split("(")[0] for call in calls}
omitted = re.compile(${JSON.stringify(OMITTED.source)})
public = [n for n, f in inspect.getmembers(Drone, inspect.isfunction) if not n.startswith("_")]
print("MISSING", [n for n in public if n not in known and not omitted.match(n)])
print("CHECKED", len(calls), "BAD", bad)`);
  await finished();
  assert(output().includes(`CHECKED ${calls.length + alsoNamed.length} BAD []`) && output().includes("MISSING []"), output());
});

test("the examples of the commands run", async () => {
  // The flying ones would take minutes; those with sleep and drawing are slow too.
  const slow = /takeoff|sleep|canvas|set_motor_speed|\.(close|disconnect|pair|connect)\(/;
  const examples = [...new Set(FULL.flatMap((s) => s.items).map((i) => exampleOf(nameOf(i))).filter((e) => e && !slow.test(e)))];
  await start(IMPORT + `import json, time
drone = Drone()
drone.pair()
bad = []
for example in json.loads(${JSON.stringify(JSON.stringify(examples))}):
    try: exec(example, {**globals()})
    except Exception as error: bad.append((example, repr(error)))
print("EXAMPLES", bad)`);
  await finished(60000);
  assert(examples.length > 70 && output().includes("EXAMPLES []"), examples.length + output().slice(-800));
});

test("programs run without the 3D view", async () => {
  const { flight } = app();
  const load = flight.load;
  await until(() => !el("run").disabled, "Run is enabled", 60000);
  el("tab-flight").click();
  await until(() => flight.ready, "3D view");
  flight.load = () => Promise.reject(new Error("no internet"));
  el("flight-view").querySelector("canvas").dispatchEvent(new Event("webglcontextlost"));
  assert(!flight.ready && el("flight-status").textContent.includes("ei saanud avada"), "lost graphics");
  await start("print('HELLO')");
  await finished();
  assert(output().includes("HELLO") && !el("flight-status").hidden && el("flight-status").textContent.includes("no internet"), el("flight-status").textContent);
  flight.load = load;
  await start("print('AGAIN')");
  await until(() => flight.ready && el("flight-status").hidden, "3D view again");
  await finished();
});

test("a flight is shown in the flight tab and the sensors match it", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
drone.set_drone_LED(0, 0, 255, 255)
drone.takeoff()
print("HEIGHT", drone.get_height())
drone.move_forward(200, speed=2)
print("PLACE", drone.get_pos_x(), drone.get_pos_y(), drone.get_front_range())
drone.turn_left(90)
drone.move_forward(50, speed=1)
print("TURNED", drone.get_pos_y(), drone.get_angle_z())
raise ValueError("visible")`);
  assert(el("tab-flight").getAttribute("aria-selected") === "true" && !el("flight").hidden && el("flight-reset").disabled, "the flight tab did not open");
  await until(() => app().flight.ready, "3D view");
  const frames = app().flight.frames;
  await finished(60000);
  assert(app().flight.frames > frames + 20, `only ${app().flight.frames - frames} pictures`);
  assert(el("flight-view").querySelector("canvas").clientHeight > 100 && el("flight-status").hidden, "no picture");
  const [, height] = output().match(/HEIGHT ([\d.]+)/).map(Number);
  const [, x, y, front] = output().match(/PLACE (\S+) (\S+) (\S+)/).map(Number);
  const [, side, angle] = output().match(/TURNED (\S+) (\S+)/).map(Number);
  const near = (value, expected, tolerance) => Math.abs(value - expected) <= tolerance;
  assert(near(height, 80, 2) && near(x, 200, 2) && near(y, 0, 2) && near(front, 91, 2), output());
  assert(near(side, 50, 15) && near(angle, 90, 40), output());
  assert(!el("output").hidden && output().includes("ValueError: visible"), "the error is not visible");
  const { model } = app().port;
  assert(model.light.color.join() === "0,0,255" && model.path.length > 100, `${model.light.color} ${model.path.length}`);
  await until(() => app().port.flight === 0x10, "on the ground");
  el("flight-reset").click();
  assert(model.x === 0 && model.heading === 0 && model.path.length === 1, "the drone is not at the start");
  el("tab-console").click();
  assert(el("flight").hidden && !el("output").hidden, "console");
});

test("programs can be created, switched, renamed, opened, downloaded and deleted", async () => {
  const names = () => [...el("files").querySelectorAll("button")].map((b) => b.textContent);
  const current = () => el("files").querySelector("[aria-current=true]").textContent;
  const submit = (name) => { el("file-name").value = name; el("file-ok").click(); };
  app().setCode("first = 1");
  const first = current();
  el("file-new").click();
  submit(first);
  assert(el("file-error").textContent !== "", "a taken name was accepted");
  submit("Harjutus 1");
  assert(current() === "Harjutus 1.py" && el("file-title").textContent === "Harjutus 1.py" && !el("file-bar").hidden, names().join());
  app().setCode("second = 2");
  [...el("files").querySelectorAll("button")].find((b) => b.textContent === first).click();
  assert(app().getCode() === "first = 1", app().getCode());
  el("file-rename").click();
  submit("ruut.py");
  assert(names().join() === "Harjutus 1.py,ruut.py" && current() === "ruut.py", names().join());

  const transfer = new DataTransfer();
  transfer.items.add(new File(["third = 3"], "ruut.py"));
  el("file-input").files = transfer.files;
  el("file-input").dispatchEvent(new Event("change"));
  await until(() => names().includes("ruut 2.py"), "opened file", 2000);
  assert(app().getCode() === "third = 3", app().getCode());

  let downloaded;
  const page = frame.contentWindow;
  const click = page.HTMLAnchorElement.prototype.click;
  page.HTMLAnchorElement.prototype.click = function () { downloaded = [this.download, fetch(this.href).then((r) => r.text())]; };
  el("file-download").click();
  page.HTMLAnchorElement.prototype.click = click;
  assert(downloaded[0] === "ruut 2.py" && (await downloaded[1]) === "third = 3", "wrong download");

  el("file-delete").click();
  el("file-ok").click();
  assert(names().join() === "Harjutus 1.py,ruut.py", names().join());
});

test("documentation opens in both languages and Run returns to the console", async () => {
  el("tab-docs").click();
  assert(!el("docs").hidden && el("output").hidden && el("docs").textContent.includes("Tõuseb õhku"), "Estonian");
  frame.contentDocument.querySelector("[data-language=en]").click();
  assert(el("docs").textContent.includes("Takes off") && el("docs").lang === "en", "English");
  const shown = () => el("docs-text").querySelectorAll("dt").length;
  const basic = shown();
  el("docs-full").click();
  assert(shown() > basic * 2 && el("docs-text").querySelector("details:not([open])"), "full reference");
  el("docs-search").value = "korgus";
  el("docs-search").dispatchEvent(new Event("input"));
  assert(shown() < basic && el("docs-text").textContent.includes("get_height"), "search");
  el("docs-search").value = "qqqq";
  el("docs-search").dispatchEvent(new Event("input"));
  assert(shown() === 0 && el("docs-count").textContent.includes("Nothing"), "no results");
  el("docs-basic").click();
  assert(shown() === basic && el("docs-search").value === "", "back to the basics");
  await start("print('HELLO')");
  await finished();
  assert(!el("output").hidden && output().includes("HELLO"), output());
});

test("the side panel explains the blocks while a block program is open", async () => {
  await newBlocks("Seletused");
  el("tab-docs").click();
  const pictures = () => el("docs-text").querySelectorAll(".block-picture svg").length;
  const all = blockSections("et").reduce((sum, s) => sum + s.items.length + 1, 0);
  await until(() => pictures() === all, "pictures in the panel", 15000);
  assert(!el("docs-blocks").hidden && el("docs-text").querySelector("details:not([open])") && app().blocks.ready, "folded blocks");
  el("docs-search").value = "korgus";
  el("docs-search").dispatchEvent(new Event("input"));
  await until(() => pictures() > 0 && pictures() < all, "search of the blocks", 3000);
  el("docs-full").click();
  assert(el("docs-text").textContent.includes("drone.get_height("), "Python commands");
  openPython();
  assert(el("docs-blocks").hidden && el("docs-text").textContent.includes("drone.takeoff()"), "Python program");
});

test("the documented distance moves and waypoints run", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
drone.takeoff()
drone.move_upward(5, speed=1)
drone.move_downward(5, speed=1)
drone.move_distance(0.1, 0.1, 0, 1)
drone.sendControlPosition(0.1, 0, 0, 1, 0, 0)
drone.set_waypoint()
drone.goto_waypoint(drone.waypoint_data[0], 1)
drone.send_absolute_position(0.1, 0, 0, 1, 0, 0)
drone.reset_previous_land()
drone.land()
print("END")`);
  await finished(60000);
  assert(output().includes("END"), output());
});

test("the documented light, sound and settings commands run", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
drone.set_drone_LED(1, 2, 3, 4)
drone.set_controller_LED(1, 2, 3, 4)
for mode in ("dimming", "fade_in", "fade_out", "blink", "double_blink", "rainbow"):
    drone.set_drone_LED_mode(1, 2, 3, mode, 5)
    drone.set_controller_LED_mode(1, 2, 3, mode, 5)
drone.drone_LED_off()
drone.controller_LED_off()
drone.drone_buzzer(440, 10)
drone.controller_buzzer(Note.CS5, 10)
drone.start_drone_buzzer(Note.C5)
drone.stop_drone_buzzer()
drone.start_controller_buzzer(440)
drone.stop_controller_buzzer()
drone.drone_buzzer_sequence("success")
drone.controller_buzzer_sequence("error")
drone.ping()
drone.sendVibrator(100, 100, 400)
drone.speed_change(2)
drone.set_trim(1, 1)
drone.reset_trim()
drone.control_change(ModeControlFlight.Position)
drone.headless_change(Headless.Normal)
drone.reset_gyro()
drone.set_motor_speed(0, 0, 0, 0)
print("END")`);
  await finished(60000);
  assert(output().includes("END"), output());
});

test("the documented data and screen commands run", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
drone.connect()
assert drone.isOpen() and not drone.isConnected()
getters = [n for n in dir(Drone) if n.startswith("get_") and n not in ("get_image_data", "get_cpu_id_data", "get_address_data")]
for n in getters: getattr(drone, n)()
drone.set_initial_pressure()
print("PRESSURE", drone.get_pressure("kPa"), drone.height_from_pressure())
for kind in ("name", "rgb", "hsv", "hsl"): drone.get_colors(kind)
for name in ("a", "b"): drone.new_color_data(name, [drone.get_color_data()[0:9] for i in range(5)], "cards")
drone.append_color_data("a", [drone.get_color_data()[0:9]], "cards")
drone.append_color_data("b", [drone.get_color_data()[0:9]], "cards")
print("SAMPLES", drone.print_num_data("a", "cards"))
drone.load_color_data("cards")
print("COLORS", drone.predict_colors(drone.get_color_data()))
drone.reset_classifier()
print("UNITS", drone.convert_meter(1), drone.convert_millimeter(10))
canvas = drone.controller_create_canvas()
drone.controller_draw_point(1, 1, canvas)
drone.controller_draw_line(1, 1, 9, 9, canvas)
drone.controller_draw_rectangle(5, 5, 50, 30, canvas)
drone.controller_draw_square(5, 5, 20, canvas, fill_in="white")
drone.controller_draw_polygon([(10, 10), (50, 10), (30, 40)], canvas)
drone.controller_draw_ellipse([(10, 10), (50, 40)], canvas)
drone.controller_draw_arc([(10, 10), (50, 40)], 0, 90, canvas)
drone.controller_draw_chord([(10, 10), (50, 40)], 0, 90, canvas)
drone.controller_draw_string(10, 50, "Tere!", canvas)
drone.controller_draw_string_align(0, 126, 20, "Tere!", canvas, alignment="center")
drone.controller_draw_canvas(canvas)
drone.controller_clear_screen()
print("END")`);
  await finished(60000);
  assert(/PRESSURE 101.33 0.0[\s\S]*SAMPLES 6[\s\S]*COLORS \[[\s\S]*UNITS 100 1.0[\s\S]*END/.test(output()), output());
  assert(app().port.received.filter((p) => p.type === 0x82).length > 100, "nothing was drawn on the controller");
});

test("the documented power moves and shapes run", async () => {
  await start(IMPORT + `drone = Drone()
drone.pair()
drone.takeoff()
drone.go("up", 30, 0.1)
drone.set_pitch(10)
drone.move(0.1)
drone.move()
print("VALUES", drone.get_move_values())
drone.sendControlWhile(0, 0, 0, 10, 50)
drone.turn(20, 0.1)
drone.turn_direction(-20)
drone.turn_degree(0, timeout=0.5)
drone.square(20, 0.1)
drone.triangle(20, 0.1)
drone.triangle_turn(20, 0.1)
drone.sway(20, 0.1)
drone.spiral(20, 0.1)
drone.circle(20)
drone.circle_turn(20)
drone.avoid_wall(0.3, 70)
drone.keep_distance(0.3, 50)
drone.flip("left")
drone.stop_motors()
drone.disconnect()
print("END")`);
  await finished(60000);
  assert(/VALUES \[0, 10, 0, 0\][\s\S]*END/.test(output()), output());
  assert(commands().includes("7,22") && commands().includes(STOP), commands().join(" "));
});

const editorBlocks = () => frame.contentWindow.Blockly.getMainWorkspace();
async function newBlocks(name) {
  el("file-new-blocks").click();
  assert(el("file-name").value.startsWith("Plokid "), "no suggested name");
  el("file-name").value = name;
  el("file-ok").click();
  await until(() => app().blocks.ready, "block editor");
}
const openPython = () => [...el("files").querySelectorAll("button")].find((b) => b.textContent.endsWith(".py")).click();
function append(state, connection = null) {
  const block = frame.contentWindow.Blockly.serialization.blocks.append(state, editorBlocks());
  connection?.connect(block.previousConnection);
  return block;
}

test("every block and choice makes correct code in both languages", async () => {
  await newBlocks("Kõik");
  const codes = {};
  for (const language of ["et", "en"]) {
    frame.contentDocument.querySelector(`[data-language=${language}]`).click();
    await until(() => app().blocks.ready, "block editor in " + language);
    const { Blockly } = frame.contentWindow;
    const workspace = editorBlocks();
    codes[language] = [];
    const collect = (category) => (category.contents ?? []).flatMap((c) => (c.kind === "category" ? collect(c) : [c]));
    const { toolbox } = await import("../js/blocks.js");
    for (const { kind, ...state } of collect(toolbox(language))) {
      const block = Blockly.serialization.blocks.append(state, workspace);
      if (state.type.startsWith("drone_")) assert(!/%|undefined/.test(block.toString().replace("(%)", "")), block.toString());
      const fields = [...block.getFields()].filter((f) => f.name && f.getOptions);
      const choices = fields.flatMap((f) => f.getOptions(false).map(([, value]) => [f, value]));
      for (const [field, value] of choices.length ? choices : [[null]]) {
        field?.setValue(value);
        const made = Blockly.Python.blockToCode(block);
        codes[language].push(Array.isArray(made) ? made[0] : made);
      }
      block.dispose();
    }
  }
  assert(codes.et.length > 100 && codes.en.length === codes.et.length, `${codes.et.length} ${codes.en.length}`);
  frame.contentDocument.querySelector("[data-language=et]").click();
  await until(() => app().blocks.ready, "block editor");
  el("file-delete").click();
  el("file-ok").click();
  openPython();
  await start(IMPORT + `import ast, inspect, json, textwrap
bad, calls = [], 0
for code in json.loads(${JSON.stringify(JSON.stringify([...codes.et, ...codes.en]))}):
    if code.strip() in ("break", "continue"): continue
    try:
        tree = ast.parse(code)
    except SyntaxError:
        bad.append(code)
        continue
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and ast.unparse(node.value) == "Note": getattr(Note, node.attr)
        if isinstance(node, ast.Call) and ast.unparse(node.func).startswith("drone."):
            calls += 1
            try:
                inspect.signature(getattr(Drone, node.func.attr)).bind(None, *node.args)
            except (AttributeError, TypeError):
                bad.append(code)
print("CALLS", calls, "BAD", bad)`);
  await finished();
  assert(Number(output().match(/CALLS (\d+) BAD \[\]/)?.[1]) > 150, output());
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

test("a block program flies, is saved and becomes a Python program", async () => {
  await newBlocks("Lend");
  const box = el("blocks").getBoundingClientRect();
  const area = el("blocks").querySelector("svg.blocklySvg").getBoundingClientRect();
  assert(Math.abs(area.height - box.height) < 5, `the block area is ${area.height} high, the box ${box.height}`);
  const drawn = editorBlocks().getAllBlocks().find((b) => b.type === "drone_hover").getSvgRoot();
  const spot = drawn.getBoundingClientRect();
  const top = frame.contentDocument.elementFromPoint(spot.x + 10, spot.y + spot.height / 4);
  assert(spot.width > 80 && spot.right < box.right && drawn.contains(top), "the blocks are not visible");
  assert( !el("tab-code").hidden, "block editor is not visible");
  const land = editorBlocks().getAllBlocks().find((b) => b.type === "drone_land");
  append({ type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 2 } } },
    DO: { block: { type: "drone_turn", fields: { DIRECTION: "right" }, inputs: { DEGREES: { shadow: { type: "math_number", fields: { NUM: 30 } } } } } } } }, land.previousConnection.targetConnection);
  append({ type: "drone_emergency_stop", x: 300, y: 300 }); // not connected, must not run
  await until(() => el("made-code-text").nextElementSibling.CodeMirror.getValue().includes("range(2)"), "code view", 2000);
  await until(() => !app().getCode().includes("emergency"), "loose block is off", 2000);
  const code = app().getCode();
  assert(/takeoff\(\)[\s\S]*hover\(2\)[\s\S]*range\(2\):\n    drone.turn_right\(30\)[\s\S]*land\(\)[\s\S]*close\(\)/.test(code), code);

  await until(() => !el("run").disabled, "Run is enabled", 60000);
  app().port.received.length = 0;
  el("run").click();
  await finished(40000);
  assert(commands().includes(TAKEOFF) && commands().includes(LAND) && !commands().includes(STOP), commands().join(" "));
  await until(() => output().includes("Programm lõppes."), "message after the program", 2000);

  const home = [editorBlocks().scrollX, editorBlocks().scrollY];
  editorBlocks().scroll(home[0] - 200, home[1] - 100);
  el("make-python").click();
  assert(el("file-title").textContent === "Lend.py" && app().getCode() === code && el("tab-code").hidden, "Python copy");
  [...el("files").querySelectorAll("button")].find((b) => b.textContent === "Lend.plokid").click();
  await until(() => app().blocks.ready, "block editor");
  const beside = () => {
    const menu = el("blocks").querySelector(".blocklyToolbox, .blocklyToolboxDiv").getBoundingClientRect();
    const first = editorBlocks().getAllBlocks().find((b) => b.type === "drone_start").getSvgRoot().getBoundingClientRect();
    return first.left >= menu.right;
  };
  assert(beside(), "the program is behind the menu");
  assert(Math.hypot(editorBlocks().scrollX - home[0], editorBlocks().scrollY - home[1]) < 1, "opened in the old scroll position");
  assert(app().getCode() === code, "the saved program is different: " + app().getCode());
  // Opened while the window has no width, shown later.
  frame.style.width = "0";
  openPython();
  [...el("files").querySelectorAll("button")].find((b) => b.textContent === "Lend.plokid").click();
  await until(() => app().blocks.ready, "block editor");
  frame.style.width = "";
  await until(beside, "the program beside the menu", 2000);
  openPython();
});

test("variables are asked inside the page and a broken block file is not overwritten", async () => {
  await newBlocks("Muutuja");
  const { Blockly } = frame.contentWindow;
  Blockly.Variables.createVariableButtonHandler(editorBlocks());
  assert(!el("blocks-form").hidden, "no question");
  el("blocks-answer").value = "kõrgus 1";
  el("blocks-form").querySelector("[type=submit]").click();
  const [variable] = editorBlocks().getVariableMap().getAllVariables();
  const start = editorBlocks().getAllBlocks().find((b) => b.type === "drone_start");
  append({ type: "math_change", fields: { VAR: { id: variable.getId() } }, inputs: { DELTA: { shadow: { type: "math_number", fields: { NUM: 5 } } } } }, start.nextConnection);
  assert(app().getCode().includes("\nkõrgus_1 = 0\n") && app().getCode().includes("\nkõrgus_1 += 5\n"), app().getCode());

  const broken = '{"blocks":{"blocks":[{"type":"drone_start"},{"type":"no_such_block"}]}}';
  const transfer = new DataTransfer();
  transfer.items.add(new File([broken], "Katki.plokid"));
  el("file-input").files = transfer.files;
  el("file-input").dispatchEvent(new Event("change"));
  await until(() => el("blocks-status").textContent.includes("ei saanud avada"), "error message", 3000);
  await sleep(200);
  assert(el("file-title").textContent === "Katki.plokid" && el("run").disabled, "wrong program");
  assert(frame.contentWindow.localStorage.getItem("cdrone.file.Katki.plokid") === broken, "the broken file was overwritten");
  openPython();
});

test("side panels close and open, and Run and errors open the console", async () => {
  const width = () => frame.contentDocument.querySelector(".CodeMirror").offsetWidth;
  const before = width();
  el("toggle-files").click();
  const withoutFiles = width();
  el("toggle-side").click();
  assert(el("files-panel").hidden && el("side-panel").hidden, "panels are still open");
  assert(withoutFiles > before && width() > withoutFiles, "the editor did not grow");
  await start("print(missing)");
  await finished();
  assert(!el("side-panel").hidden && !el("output").hidden && output().includes("NameError"), "console is not visible");
  assert(el("files-panel").hidden, "the file panel opened by itself");
  el("toggle-files").click();
  assert(!el("files-panel").hidden && el("toggle-files").getAttribute("aria-expanded") === "true", "file panel");
});

test("a program is tried in the simulator while the controller stays connected", async () => {
  const page = document.createElement("iframe");
  page.src = "../index.html#programm";
  page.width = 1000;
  page.height = 600;
  document.body.append(page);
  await new Promise((resolve) => { page.onload = resolve; });
  const get = (id) => page.contentDocument.getElementById(id);
  const text = () => get("output").textContent;
  const wait = (check, what, ms = 30000) => until(check, `${what}: ${text()}`, ms);
  const port = new SimulatedPort(); // stands for the real controller and drone
  Object.defineProperty(page.contentWindow.navigator, "serial", { value: { requestPort: async () => port }, configurable: true });
  const flown = () => port.received.filter((p) => p.type === 0x11 || p.type === 0x10).length;
  const simulating = () => !get("flight").hidden && text().includes("Simulatsioon: päris droon ei liigu.");
  const loaded3d = () => page.contentWindow.performance.getEntriesByType("resource").some((e) => e.name.includes("/three"));
  page.contentDocument.querySelector(".CodeMirror").CodeMirror.setValue(IMPORT + "drone = Drone()\ndrone.pair()\ndrone.takeoff()\nprint('UP', drone.get_height())");

  await wait(() => !get("simulate").disabled, "simulator without a controller", 60000);
  assert(get("run").disabled && !simulating() && !loaded3d() && !get("land").offsetWidth, "wrong start");
  get("connect").click();
  await wait(() => get("battery").textContent === "Aku 87%" && !get("run").disabled, "connection");
  const before = flown();
  get("simulate").click();
  await wait(() => /UP \d/.test(text()), "simulated flight");
  assert(simulating() && loaded3d(), "the simulated flight is not shown");
  assert(get("battery").textContent === "Aku 87%" && get("simulated").hidden, "the page around the flight changed");
  assert(flown() === before && port.flight === 0x10, "the program reached the real drone");
  get("land").click();
  await wait(() => port.commands.some((c) => c.join() === LAND), "Land reaches the real drone too", 1000);

  await wait(() => !get("run").disabled, "Run", 60000);
  get("run").click();
  await wait(() => port.commands.some((c) => c.join() === TAKEOFF), "real flight");
  assert(!simulating() && get("flight").hidden && get("tab-flight").disabled, "a real flight looks like a simulation");
  await wait(() => text().includes("Droon võib olla veel õhus"), "end of the real flight");
  get("simulate").click();
  await wait(() => text().includes("Päris droon on õhus"), "refusal", 2000);
  assert(get("land").offsetWidth && get("stop").offsetWidth, "Land and Stop are not visible");
  assert(!simulating(), "the simulator started while the real drone was in the air");
  page.remove();
});

test("the front page shows the drone, opens programs and connects again after a reload", async () => {
  const page = document.createElement("iframe");
  page.width = 1000;
  page.height = 600;
  document.body.append(page);
  const get = (id) => page.contentDocument.getElementById(id);
  const wait = (check, what, ms = 15000) => until(check, `${what}: ${get("drone-status")?.textContent}`, ms);
  let port; // stands for the real controller
  const plugIn = async () => {
    port = new SimulatedPort();
    port.getInfo = () => ({ usbVendorId: 1155 });
    return port;
  };
  const serial = { requestPort: plugIn, getPorts: async () => [await plugIn()] };
  // Loads the page and replaces its serial interface before its scripts run.
  async function load(begin) {
    const old = page.contentDocument;
    const loaded = new Promise((resolve) => { page.onload = resolve; });
    begin();
    while (page.contentDocument === old || page.contentWindow.location.href === "about:blank") await sleep(1);
    Object.defineProperty(page.contentWindow.navigator, "serial", { value: serial, configurable: true });
    await loaded;
  }

  await load(() => { page.src = "../index.html"; });
  assert(!get("home").hidden && get("editor").hidden && get("drone-status").textContent === "Tere tulemast!" && get("skip").offsetWidth && get("how").offsetWidth, "wrong start");
  assert(!port && get("drone-battery").textContent === "–" && get("home-connect").offsetWidth, "numbers or connect button");
  await wait(() => get("drone-view").querySelector("canvas"), "3D drone");
  await wait(() => get("callout").classList.contains("on"), "text about a part of the drone", 20000);
  assert(get("callout").textContent.includes("Eesmine kaugusandur") && !get("callout").querySelector("path").getAttribute("d").includes("NaN"), get("callout").textContent);
  get("home-connect").click();
  await wait(() => get("drone-time").textContent === "12 min", "drone numbers");
  const numbers = ["battery", "code", "takeoffs", "landings", "accidents"].map((name) => get("drone-" + name).textContent).join();
  assert(numbers === "87%,A37B,12,11,1" && get("drone-status").textContent === "Droon on valmis!" && get("skip").hidden && get("how").hidden, numbers);
  assert(get("land").offsetWidth && get("stop").offsetWidth, "Land and Stop are not visible");

  get("choose-blocks").click();
  await wait(() => get("blocks").querySelector(".blocklySvg"), "blocks", 30000);
  assert(get("home").hidden && get("file-title").textContent.endsWith(".plokid"), "the block editor is not open");
  assert(get("battery").textContent === "Aku 87%", "the connection was lost");
  const before = port;
  await load(() => page.contentWindow.location.reload());
  await wait(() => get("battery").textContent === "Aku 87%", "connection after a reload");
  assert(port !== before && !get("editor").hidden, "the editor is not open after a reload");

  page.contentDocument.querySelector("h1 a").click();
  await wait(() => !get("home").hidden, "front page");
  get("choose-python").click();
  await wait(() => get("file-title").textContent.endsWith(".py") && get("blocks").hidden, "Python editor");
  get("connect").click();
  await wait(() => get("connect").textContent.includes("Ühenda pult"), "disconnection");
  port = null;
  await load(() => page.contentWindow.location.reload());
  await sleep(200);
  assert(!port, "connected by itself after the user disconnected");
  page.remove();
});

test("unplugging the cable ends the program", async () => {
  await start("import time\nprint('LOOP')\nwhile True: time.sleep(0.1)");
  await until(() => output().includes("LOOP"), "loop");
  app().port.unplug();
  await until(() => output().includes("Ühendus puldiga katkes"), "message", 1000);
  assert(!app().runner.running && el("land").disabled, "page still looks connected");
});

test("the help and the commands are pages of their own, in both languages", async () => {
  const page = frame.contentWindow;
  const go = async (hash, id) => { page.location.hash = hash; await until(() => !el(id).hidden, hash, 2000); };
  const choose = (id, language) => el(id).querySelector(`[data-language=${language}]`).click();
  const type = (query) => { el("commands-search").value = query; el("commands-search").dispatchEvent(new Event("input")); };

  await go("abi-kontakt", "help");
  assert(el("editor").hidden && el("home").hidden && el("commands").hidden && el("help").scrollTop > 100, "not at the topic");
  assert(el("help-topics").children.length === el("help-text").children.length, "help topics");
  const pictures = [...el("help-text").querySelectorAll("img")];
  await Promise.all(pictures.map((image) => image.decode()));
  assert(pictures.length > 15 && pictures.every((i) => i.naturalWidth === Number(i.getAttribute("width")) && i.naturalHeight === Number(i.getAttribute("height"))), "pictures or their sizes");
  const mail = el("abi-kontakt").querySelector("a");
  assert(mail.href === `mailto:${mail.textContent}`, mail.href);
  choose("help", "en");
  assert(el("help-title").textContent === "Help" && el("help").lang === "en" && el("commands-title").textContent === "Commands", "English");
  choose("help", "et");

  await go("kasud-python", "commands");
  assert(el("help").hidden && el("commands-title").textContent === "Käsud", "commands page");
  const shown = () => el("commands-text").querySelectorAll("dt").length;
  const all = shown();
  assert(all === FULL.flatMap((s) => s.items).length && el("commands-topics").children.length === FULL.length, "all commands");
  assert(el("commands-text").querySelectorAll("dd .example").length > 150 && el("commands-text").querySelector(".warning"), "examples and warnings");
  type("korgus");
  assert(shown() < all && el("commands-text").textContent.includes("get_height") && el("commands-count").textContent.startsWith("Leitud"), "search");
  type("");
  assert(shown() === all, "all commands again");

  await go("kasud-plokid", "commands");
  const blockPictures = () => [...el("commands-text").querySelectorAll(".block-picture svg")];
  const sections = blockSections("et");
  const blocksShown = sections.reduce((sum, s) => sum + s.items.length, 0);
  await until(() => blockPictures().length === blocksShown + sections.length, "pictures of the blocks", 30000);
  assert(blockPictures().every((svg) => svg.getBoundingClientRect().height > 15 && svg.getBoundingClientRect().width > 15), "empty picture");
  const codes = [...el("commands-text").querySelectorAll(".in-python code, .block-example .example")].map((c) => c.textContent);
  assert(codes.length === blockPictures().length && codes.every((c) => c && !/undefined|null/.test(c)), codes.join("|"));
  assert(el("commands-text").textContent.includes("drone.move_forward(50)") && el("commands-start").hidden, "code of the blocks");
  type("korgus");
  await until(() => blockPictures().length === shown() && shown() > 0 && shown() < blocksShown, "search of the blocks", 3000);
  type("");
  choose("commands", "en");
  await until(() => blockPictures().length > blocksShown && blockPictures()[0].textContent.replace(/\s/g, " ") === "take off", "English blocks", 15000);
  choose("commands", "et");
  // The examples made from the blocks are valid Python.
  await go("programm", "editor");
  await start(IMPORT + `import json
for code in json.loads(${JSON.stringify(JSON.stringify(codes))}):
    if code not in ("break", "continue"): compile(code, code, "exec")
print("COMPILED")`);
  await finished();
  assert(output().includes("COMPILED"), output());
  await go("programm", "editor");
});

test("the dark look can be chosen and is remembered", async () => {
  await newBlocks("Tume");
  const root = frame.contentDocument.documentElement;
  const colour = (selector, name) => frame.contentWindow.getComputedStyle(frame.contentDocument.querySelector(selector))[name];
  const colours = () => [colour("body", "backgroundColor"), colour("#docs-text", "backgroundColor"), colour("#blocks .blocklySvg", "backgroundColor"), colour("#stop", "backgroundColor")];
  const first = root.dataset.theme;
  const before = colours();
  el("theme").click();
  const after = colours();
  assert(root.dataset.theme !== first && frame.contentWindow.localStorage.getItem("cdrone.theme") === root.dataset.theme, "not remembered");
  assert([0, 1, 2].every((i) => before[i] !== after[i]) && before[3] === after[3], `${before} / ${after}`);
  el("theme").click();
  assert(root.dataset.theme === first && colours().join() === before.join(), "the first look did not return");
  openPython();
});

// The runner splits the tests into parts that run at the same time. Every part connects first.
// Test number n goes to part n % 5, so the order of the tests keeps the parts equally long.
const query = new URLSearchParams(location.search);
const browser = query.get("browser");
const part = query.get("part");
const selected = tests.filter((_, i) => part === null || i === 0 || i % Number(query.get("parts")) === Number(part));
const report = (message) => fetch("/result", { method: "POST", body: JSON.stringify({ browser, ...message }) }).catch(() => {});
await report({ agent: navigator.userAgent });
for (const { name, body } of selected) {
  let error = null;
  const begun = performance.now();
  try { await body(); } catch (e) { error = e.message; }
  document.getElementById("log").textContent += `${error ? "FAIL" : "ok"} ${name} ${error ?? ""}\n`;
  await report({ test: `${name} (${Math.round((performance.now() - begun) / 1000)} s)`, error });
}
await report({ complete: true });
