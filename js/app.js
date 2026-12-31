// Page logic: connects the editor, the buttons, the Python runner and the controller.
import { ControllerLink } from "./link.js";
import { Flight, packets } from "./packet.js";
import { PythonRunner } from "./runner.js";
import { SimulatedPort } from "./simulator.js";
import { FlightModel } from "./flight-model.js";
import { FlightView } from "./flight-view.js";
import { DroneView } from "./drone-view.js";
import { BLOCKS, cleanName, extensionOf, FileStore, PYTHON } from "./files.js";
import { makeBlockList } from "./block-list.js";
import { BlocksEditor } from "./blocks-editor.js";
import { setUpFileBar } from "./file-bar.js";
import { versionText } from "./library.js";
import { setUpTheme } from "./theme.js";
import { setUpCommands } from "./commands-page.js";
import { setUpDocs } from "./docs-panel.js";
import { setUpHelp } from "./help.js";

const USB_FILTERS = [{ usbVendorId: 1155 }]; // CoDrone EDU controller
const LANGUAGE_KEY = "cdrone.language";
const CLOSED_KEY = "cdrone.closed."; // + panel name
const CONNECTED_KEY = "cdrone.connected"; // kept per tab, for connecting again after a reload
const ASK_INTERVAL = 2000; // ms between questions to the drone on the front page
const MAX_OUTPUT = 50000; // characters kept on the page
const EXAMPLE = `from codrone_edu.drone import *

drone = Drone()
drone.pair()
print("Aku:", drone.get_battery(), "%")

drone.takeoff()
drone.hover(3)
drone.land()

drone.close()
`;

const $ = (id) => document.getElementById(id);
const simulated = new URLSearchParams(location.search).has("sim"); // the whole page is a simulator, no real drone
let link = null; // the controller
let simulation = null; // the simulated controller of the "Proovi simulaatoris" button
let target = null; // the one of these two that the program uses
let programSentData = false;

const runner = new PythonRunner((bytes) => { programSentData = true; return target?.write(bytes); }, () => Boolean(target?.connected));

// Editor. If the CDN is unavailable, the plain text area still works.
const textarea = $("code");
const editor = window.CodeMirror?.fromTextArea(textarea, { mode: "python", lineNumbers: true, indentUnit: 4 });
editor?.setOption("extraKeys", { Tab: (cm) => cm.execCommand(cm.somethingSelected() ? "indentMore" : "insertSoftTab") });
const isBlocks = () => extensionOf(store.current) === BLOCKS;
const getCode = () => (isBlocks() ? blocks.code() : editor ? editor.getValue() : textarea.value);

const store = new FileStore(localStorage, EXAMPLE);
const blocks = new BlocksEditor($("blocks"), $("blocks-form"), () => { save(); showMadeCode(); }, fail);

setUpTheme($("theme"), () => blocks.updateTheme());

// Read-only view of the Python code made from blocks.
const madeCode = window.CodeMirror?.fromTextArea($("made-code-text"), { mode: "python", lineNumbers: true, readOnly: true });
function showMadeCode() {
  const code = blocks.code();
  if (madeCode) madeCode.setValue(code);
  else $("made-code-text").value = code;
}

// Shows a Python program; the undo history does not carry over from the previous one.
function showCode(code) {
  if (editor) editor.swapDoc(window.CodeMirror.Doc(code, "python"));
  else textarea.value = code;
}

async function showBlocks() {
  $("blocks").hidden = true;
  $("blocks-status").hidden = false;
  $("blocks-status").textContent = "Plokid laadivad...";
  try {
    const opened = blocks.open(store.read(store.current));
    refresh(); // Run is not possible until the blocks are open
    $("blocks").hidden = false; // Blockly measures the box
    if (!(await opened)) return;
    $("blocks-status").hidden = true;
    blocks.resize(); // the message is gone, so there is more room
    showMadeCode();
  } catch (error) {
    $("blocks").hidden = true;
    $("blocks-status").textContent = "Plokiprogrammi ei saanud avada.";
    fail(`Plokiprogrammi ei saanud avada: ${error.message}`);
  }
  refresh();
}

// Shows the current program in the editor of its kind.
function showFile() {
  const withBlocks = isBlocks();
  (editor?.getWrapperElement() ?? textarea).hidden = withBlocks;
  $("tab-code").hidden = !withBlocks;
  docs.open(withBlocks);
  if (withBlocks) return showBlocks();
  blocks.close();
  $("blocks").hidden = $("blocks-status").hidden = true;
  if (!$("made-code").hidden) showTab("console");
  showCode(store.read(store.current));
  refresh();
}

function save() {
  try {
    store.write(store.current, isBlocks() ? blocks.content() : getCode());
  } catch (error) {
    fail(`Programmi ei saanud brauserisse salvestada. Salvesta see arvutisse. (${error.message})`);
  }
}
editor ? editor.on("change", save) : textarea.addEventListener("input", save);
const files = setUpFileBar(store, showFile, (text) => fail(text));
$("make-python").addEventListener("click", () => { if (blocks.ready) files.add(cleanName(store.current), blocks.code()); });

// The panels on both sides of the editor can be closed.
function showPanel(name, open) {
  $(name + "-panel").hidden = !open;
  $("toggle-" + name).setAttribute("aria-expanded", open);
  editor?.refresh(); // the width of the editor changed
  blocks.resize();
}
for (const name of ["files", "side"]) {
  showPanel(name, localStorage.getItem(CLOSED_KEY + name) === null);
  $("toggle-" + name).addEventListener("click", () => {
    const open = $(name + "-panel").hidden;
    showPanel(name, open);
    if (open) localStorage.removeItem(CLOSED_KEY + name);
    else localStorage.setItem(CLOSED_KEY + name, "1");
  });
}

// The 3D view of the simulated flight. A real flight is never drawn, so drawing cannot delay its commands.
const model = new FlightModel();
const flight = new FlightView($("flight-view"), $("flight-status"), model);
$("flight-reset").addEventListener("click", () => {
  model.reset();
  target?.write(packets.requestState()); // the page must know that the drone is on the ground
});

// Side panel: console, flight and help.
const blockList = makeBlockList((items) => blocks.draw(items));
const docs = setUpDocs(blockList);
const commands = setUpCommands(blockList, () => isBlocks());
const showHelp = setUpHelp();
function showTab(name) {
  showPanel("side", true);
  for (const [tab, panel] of [["console", "output"], ["flight", "flight"], ["docs", "docs"], ["code", "made-code"]]) {
    $("tab-" + tab).setAttribute("aria-selected", tab === name);
    $(panel).hidden = tab !== name;
  }
  if (name === "flight") {
    $("output").hidden = false; // the output and errors stay visible below the drone
    flight.open();
  }
  if (name === "docs") docs.refresh();
  $("languages").hidden = name === "console" || name === "flight";
  madeCode?.refresh();
}

function setLanguage(language) {
  localStorage.setItem(LANGUAGE_KEY, language);
  for (const button of document.querySelectorAll("[data-language]")) button.setAttribute("aria-pressed", button.dataset.language === language);
  blocks.language = language;
  docs.show(language);
  commands.show(language);
  showHelp(language);
  if (isBlocks() && blocks.ready) showBlocks(); // the blocks change their language too
}
$("tab-console").addEventListener("click", () => showTab("console"));
$("tab-flight").addEventListener("click", () => showTab("flight"));
$("tab-docs").addEventListener("click", () => showTab("docs"));
$("tab-code").addEventListener("click", () => showTab("code"));
for (const button of document.querySelectorAll("[data-language]")) button.addEventListener("click", () => setLanguage(button.dataset.language));
setLanguage(localStorage.getItem(LANGUAGE_KEY) === "en" ? "en" : "et");

function print(text, kind = "") {
  const box = $("output");
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  const span = document.createElement("span");
  span.className = kind;
  span.textContent = text;
  box.append(span);
  while (box.textContent.length > MAX_OUTPUT && box.childNodes.length > 1) box.firstChild.remove();
  if (atEnd) box.scrollTop = box.scrollHeight;
}
const info = (text) => print(text + "\n", "info");
// Errors on the pages where the console is not visible.
function showMessage(text) {
  for (const box of document.querySelectorAll(".message")) box.textContent = text;
}
function fail(text) {
  showMessage(text);
  if ($("output").hidden || $("side-panel").hidden) showTab("console"); // errors must not stay hidden behind the documentation
  print(text + "\n", "error");
}

const canConnect = () => simulated || "serial" in navigator;
const canStart = () => runner.ready && !runner.running && (!isBlocks() || blocks.ready);
const openLinks = () => [link, simulation].filter((l) => l?.connected);

// Chooses the drone that the program uses. Never called while a program is running.
function use(next) {
  target = next;
  runner.connectionChanged();
  refresh();
}

function refresh() {
  const connected = Boolean(link?.connected);
  for (const button of [$("connect"), $("home-connect")]) {
    button.querySelector("span").textContent = connected ? "Katkesta ühendus" : "Ühenda pult";
    button.disabled = runner.running || !canConnect();
    button.classList.toggle("on", connected);
  }
  $("run").disabled = !canStart() || !connected;
  $("simulate").disabled = !canStart();
  $("land").disabled = $("stop").disabled = !openLinks().length;
  // Shown when there is something to land: a connected controller or a simulated flight.
  const simulating = simulation !== null && ((runner.running && target === simulation) || simulation.airborne);
  $("safety").hidden = !connected && !simulating;
  $("flight-reset").disabled = runner.running;
  $("tab-flight").disabled = !simulated && target === link && (runner.running || Boolean(link?.airborne)); // a real flight is not drawn
  $("python").textContent = runner.running ? "Programm töötab" : runner.ready ? "Python valmis" : "Python laadib...";
  $("battery").textContent = connected && link.state ? `Aku ${link.state.battery}%` : "";
  showDrone();
}

// The front page, the editor, the commands and the help are views of one page, so that the connection and Python stay loaded.
const droneView = new DroneView($("drone-view"), $("drone-place"), () => runner.running || openLinks().some((l) => l.airborne));
const atHome = () => !$("home").hidden;
let fileShown = false;
function showView() {
  // The commands and the help also have addresses for their topics, for example #abi-ohutus.
  const view = ["programm", "kasud", "abi"].find((name) => location.hash.startsWith("#" + name)) ?? "avaleht";
  const home = view === "avaleht";
  const reading = view === "kasud" || view === "abi";
  $("home").hidden = !home;
  $("commands").hidden = view !== "kasud";
  $("help").hidden = view !== "abi";
  document.body.classList.toggle("home", home);
  document.body.classList.toggle("reading", reading);
  $("editor").hidden = $("run").hidden = $("connect").hidden = $("safety-note").hidden = home || reading;
  $("simulate").hidden = home || reading || simulated; // on the simulator page Run does the same
  for (const a of document.querySelectorAll("header nav a")) {
    if (a.hash === "#" + view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (home) {
    droneView.open();
    askDrone();
  } else if (reading) {
    if (view === "kasud") commands.open(location.hash);
    // Hidden topics cannot be scrolled to by the browser itself.
    (document.getElementById(location.hash.slice(1)) ?? $(view === "abi" ? "help-title" : "commands-title")).scrollIntoView();
  } else if (!fileShown) {
    fileShown = true;
    showFile(); // Blockly is downloaded only when it is needed
  } else {
    editor?.refresh(); // it could not measure itself while hidden
    madeCode?.refresh();
    blocks.resize();
  }
  showDrone();
}

function showDrone() {
  const connected = Boolean(link?.connected);
  const active = Boolean(link?.answering);
  droneView.active = active;
  const [status, hint] = active ? ["Droon on valmis!", "Vali, kuidas soovid programmeerida."]
    : connected ? ["Pult on ühendatud.", "Lülita droon sisse ja oota, kuni puldi ekraanil on LINK."]
    : ["Tere tulemast!", "Ühenda oma CoDrone EDU pult arvutiga."];
  if ($("drone-status").textContent !== status) { // the same text again would be read aloud again
    $("drone-status").textContent = status;
    $("drone-hint").textContent = hint;
  }
  $("skip").hidden = connected;
  $("how").hidden = active;
  const { counts, state } = active ? link : {};
  $("drone-code").textContent = (active && link.code) || "–";
  $("drone-battery").textContent = state ? `${state.battery}%` : "–";
  $("drone-time").textContent = !counts ? "–" : counts.flightTime < 60 ? `${counts.flightTime} s` : `${Math.floor(counts.flightTime / 60)} min`;
  for (const name of ["takeoffs", "landings", "accidents"]) $("drone-" + name).textContent = counts?.[name] ?? "–";
}

// Only on the front page and never during a program, which has the connection for itself.
async function askDrone() {
  if (!atHome() || !link?.connected || runner.running) return;
  // The state is asked last, because its answer updates the page.
  for (const kind of ["requestAddress", "requestCounts", "requestState"]) await link?.write(packets[kind]());
}
setInterval(() => {
  askDrone();
  if (atHome()) showDrone();
  if (runner.running) return;
  for (const l of openLinks()) if (l.airborne) l.write(packets.requestState()); // to notice that it has landed
}, ASK_INTERVAL);
addEventListener("hashchange", showView);
for (const [id, extension] of [["choose-blocks", BLOCKS], ["choose-python", PYTHON]]) {
  $(id).addEventListener("click", () => {
    const first = !fileShown;
    fileShown = true;
    location.hash = "programm";
    showView(); // the editor must be visible before it shows a program
    if (!files.openKind(extension) && first) showFile();
  });
}

// Ends the running program. The worker is replaced only if a program was running.
function endProgram(reason) {
  if (!runner.running) return;
  runner.kill();
  info(reason);
}

// Land and Stop always reach the real drone too, also when the program runs in the simulator.
async function land(reason = "Programm katkestati, droon maandub.") {
  const landing = openLinks().map((l) => l.land()); // the first packets go out before anything else happens
  endProgram(reason);
  refresh();
  await Promise.all(landing);
}

async function stop() {
  const stopping = openLinks().map((l) => l.stop());
  endProgram("Programm katkestati, mootorid seisatati.");
  refresh();
  await Promise.all(stopping);
}

function newLink(port) {
  const next = new ControllerLink(port);
  next.addEventListener("data", (e) => { if (next === target) runner.received(e.detail); });
  next.addEventListener("state", refresh);
  return next;
}

async function connect() {
  if (link?.connected) {
    if (link.airborne) await land();
    await link.close();
    link = null;
    sessionStorage.removeItem(CONNECTED_KEY);
    use(null);
    info("Ühendus katkestatud.");
    return;
  }
  let port;
  try {
    port = simulated ? new SimulatedPort(model) : await navigator.serial.requestPort({ filters: USB_FILTERS });
  } catch (error) {
    if (error.name !== "NotFoundError") fail(`Pulti ei saanud valida: ${error.message}`);
    return; // NotFoundError: the user closed the dialog
  }
  try {
    await openPort(port);
  } catch (error) {
    fail(`Pordi avamine ebaõnnestus. Kas mõni teine leht või programm kasutab pulti? (${error.message})`);
  }
}

// Connects again after a reload. The browser remembers which devices the user has allowed.
async function reconnect() {
  if (simulated || !sessionStorage.getItem(CONNECTED_KEY)) return;
  try {
    const ports = await navigator.serial.getPorts();
    const port = ports.find((p) => p.getInfo().usbVendorId === USB_FILTERS[0].usbVendorId);
    if (port && !link) await openPort(port);
  } catch {
    // The user can still press the button.
  }
}

async function openPort(port) {
  const next = newLink(port);
  next.addEventListener("lost", () => {
    if (target === next) {
      endProgram("Programm katkestati.");
      runner.connectionChanged();
    }
    fail("Ühendus puldiga katkes. Kui droon on õhus, hoia puldil L1 all ja tõmba vasak juhtkang alla.");
    refresh();
  });
  await next.open();
  link = next;
  if (!simulated) sessionStorage.setItem(CONNECTED_KEY, "1");
  showMessage("");
  app.port = port;
  use(link);
  askDrone();
  info("Pult on ühendatud. Kontrolli, et puldi ekraanil on LINK.");
}

function run() {
  if ($("run").disabled) return;
  use(link);
  startProgram(simulated);
}

// Runs the program with the simulated drone. The controller stays connected, but the program cannot reach it.
async function simulate() {
  if ($("simulate").disabled) return;
  $("simulate").disabled = true;
  if (link?.connected) {
    await link.write(packets.requestState());
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (link.airborne) {
      fail("Päris droon on õhus. Maanda see enne, kui kasutad simulaatorit.");
      return refresh();
    }
  }
  if (!simulation) {
    simulation = newLink(new SimulatedPort(model));
    await simulation.open();
  }
  if (!canStart()) return refresh(); // something else was started meanwhile
  model.reset(); // every try begins from the same place
  simulation.write(packets.requestState());
  use(simulation);
  startProgram(true);
}

function startProgram(simulating) {
  $("output").replaceChildren();
  model.clearPath();
  showTab(simulating ? "flight" : "console");
  if (simulating) info("Simulatsioon: päris droon ei liigu.");
  target.cancelSequence();
  programSentData = false;
  runner.run(getCode());
  refresh();
}

runner.addEventListener("ready", refresh);
runner.addEventListener("output", (e) => print(e.detail));
runner.addEventListener("failed", (e) => fail(`Pythoni laadimine ebaõnnestus: ${e.detail}`));
runner.addEventListener("done", async (e) => {
  refresh();
  if (e.detail) {
    fail(e.detail);
    if (!programSentData) return;
    // The last control command may still be moving the drone.
    info("Programmis tekkis viga, saadan maandumiskäsu.");
    target?.land();
  } else {
    await target?.write(packets.requestState()); // the last known state is from the time before landing
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (runner.running) return; // the next program has cleared the console
    const flying = target?.airborne && target.state.flight !== Flight.Landing;
    info(flying ? "Programm lõppes. Droon võib olla veel õhus, vajuta Maandu." : "Programm lõppes.");
  }
});

for (const id of ["connect", "home-connect"]) $(id).addEventListener("click", connect);
$("run").addEventListener("click", run);
$("simulate").addEventListener("click", simulate);
$("land").addEventListener("click", () => land());
$("stop").addEventListener("click", stop);

// Nobody can press Land on a page that is not visible.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && (runner.running || openLinks().some((l) => l.airborne))) land("Leht ei olnud enam nähtav: programm katkestati, droon maandub.");
});
addEventListener("pagehide", () => { if ((runner.running && target === link) || link?.airborne) link.land(); });

const app = { runner, connect, blocks, flight, get link() { return link; }, port: null, setCode: (code) => { editor ? editor.setValue(code) : textarea.value = code; }, getCode };
if (simulated) {
  window.app = app; // for the automated tests
  $("simulated").hidden = false;
}
use(null);

showView();
versionText().then((text) => { $("version").textContent = text; });

const NO_SERIAL = "See brauser ei toeta puldiga ühendumist. Kasuta arvutis Chrome'i, Edge'i või uut Firefoxi.";
// Firefox turns Web Serial off by default on computers that have a Firefox policy, for example from ID card software.
const FIREFOX_SERIAL_OFF = `Puldiga ühendumine on selles Firefoxis välja lülitatud. Kasuta Chrome'i või Edge'i või lülita see sisse:
1. Ava uus vahekaart, kirjuta aadressireale about:config ja kinnita hoiatus.
2. Otsi üles dom.webserial.enabled.
3. Tee sellel topeltklõps, et väärtuseks saaks true.
4. Värskenda seda lehte.
Kooli arvutis võib see olla lukustatud. Küsi siis abi kooli IT-toelt.`;
const newFirefox = /Firefox\//.test(navigator.userAgent) && !/Android|Mobile/.test(navigator.userAgent) && "Suspending" in WebAssembly;

const problem = !isSecureContext ? "Ava leht HTTPS-aadressilt või localhostist. Muidu ei luba brauser USB-ühendust."
  : !("Suspending" in WebAssembly) ? "Brauser on liiga vana. Vaja on vähemalt Chrome 137, Edge 137 või Firefox 153."
  : null;
if (problem) {
  fail(problem);
  $("connect").disabled = $("home-connect").disabled = true;
  $("python").textContent = "";
} else {
  if (canConnect()) reconnect();
  else fail((newFirefox ? FIREFOX_SERIAL_OFF : NO_SERIAL) + "\nProgrammi saad proovida ka selles brauseris: vajuta „Proovi simulaatoris“.");
  runner.start();
  refresh();
}
