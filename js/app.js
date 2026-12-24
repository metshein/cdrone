// Page logic: connects the editor, the buttons, the Python runner and the controller.
import { ControllerLink } from "./link.js";
import { packets } from "./packet.js";
import { PythonRunner } from "./runner.js";
import { SimulatedPort } from "./simulator.js";
import { FlightModel } from "./flight-model.js";
import { FlightView } from "./flight-view.js";
import { BLOCKS, cleanName, extensionOf, FileStore } from "./files.js";
import { BlocksEditor } from "./blocks-editor.js";
import { setUpFileBar } from "./file-bar.js";
import { setUpDocs } from "./docs-panel.js";

const USB_FILTERS = [{ usbVendorId: 1155 }]; // CoDrone EDU controller
const LANGUAGE_KEY = "cdrone.language";
const CLOSED_KEY = "cdrone.closed."; // + panel name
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
const simulated = new URLSearchParams(location.search).has("sim");
let link = null;
let programSentData = false;

const runner = new PythonRunner((bytes) => { programSentData = true; return link?.write(bytes); }, () => Boolean(link?.connected));

// Editor. If the CDN is unavailable, the plain text area still works.
const textarea = $("code");
const editor = window.CodeMirror?.fromTextArea(textarea, { mode: "python", lineNumbers: true, indentUnit: 4 });
editor?.setOption("extraKeys", { Tab: (cm) => cm.execCommand(cm.somethingSelected() ? "indentMore" : "insertSoftTab") });
const isBlocks = () => extensionOf(store.current) === BLOCKS;
const getCode = () => (isBlocks() ? blocks.code() : editor ? editor.getValue() : textarea.value);

const store = new FileStore(localStorage, EXAMPLE);
const blocks = new BlocksEditor($("blocks"), $("blocks-form"), () => { save(); showMadeCode(); }, fail);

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
const addFile = setUpFileBar(store, showFile, (text) => fail(text));
$("make-python").addEventListener("click", () => { if (blocks.ready) addFile(cleanName(store.current), blocks.code()); });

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

// The 3D view of the simulated drone. A real drone is never drawn, so drawing cannot delay its commands.
const model = simulated ? new FlightModel() : null;
const flight = simulated ? new FlightView($("flight-view"), $("flight-status"), model) : null;
$("tab-flight").hidden = !simulated;
$("flight-reset").addEventListener("click", () => {
  model.reset();
  link?.write(packets.requestState()); // the page must know that the drone is on the ground
});

// Side panel: console, flight and help.
const showDocs = setUpDocs();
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
  $("languages").hidden = name === "console" || name === "flight";
  madeCode?.refresh();
}

function setLanguage(language) {
  localStorage.setItem(LANGUAGE_KEY, language);
  for (const button of $("languages").children) button.setAttribute("aria-pressed", button.dataset.language === language);
  showDocs(language);
  blocks.language = language;
  if (isBlocks() && blocks.ready) showBlocks(); // the blocks change their language too
}
$("tab-console").addEventListener("click", () => showTab("console"));
$("tab-flight").addEventListener("click", () => showTab("flight"));
$("tab-docs").addEventListener("click", () => showTab("docs"));
$("tab-code").addEventListener("click", () => showTab("code"));
$("languages").addEventListener("click", (e) => { if (e.target.dataset.language) setLanguage(e.target.dataset.language); });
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
function fail(text) {
  if ($("output").hidden || $("side-panel").hidden) showTab("console"); // errors must not stay hidden behind the documentation
  print(text + "\n", "error");
}

function refresh() {
  const connected = Boolean(link?.connected);
  $("connect").querySelector("span").textContent = connected ? "Katkesta ühendus" : "Ühenda pult";
  $("connect").disabled = runner.running;
  $("run").disabled = !runner.ready || !connected || runner.running || (isBlocks() && !blocks.ready);
  $("land").disabled = $("stop").disabled = !connected;
  $("flight-reset").disabled = runner.running;
  $("python").textContent = runner.running ? "Programm töötab" : runner.ready ? "Python valmis" : "Python laadib...";
  $("battery").textContent = connected && link.state ? `Aku ${link.state.battery}%` : "";
}

// Ends the running program. The worker is replaced only if a program was running.
function endProgram(reason) {
  if (!runner.running) return;
  runner.kill();
  info(reason);
}

async function land(reason = "Programm katkestati, droon maandub.") {
  if (!link?.connected) return;
  const landing = link.land(); // the first packets go out before anything else happens
  endProgram(reason);
  refresh();
  await landing;
}

async function stop() {
  if (!link?.connected) return;
  const stopping = link.stop();
  endProgram("Programm katkestati, mootorid seisatati.");
  refresh();
  await stopping;
}

async function connect() {
  if (link?.connected) {
    if (link.airborne) await land();
    await link.close();
    link = null;
    runner.connectionChanged();
    info("Ühendus katkestatud.");
    return refresh();
  }
  let port;
  try {
    port = simulated ? new SimulatedPort(model) : await navigator.serial.requestPort({ filters: USB_FILTERS });
  } catch (error) {
    if (error.name !== "NotFoundError") fail(`Pulti ei saanud valida: ${error.message}`);
    return; // NotFoundError: the user closed the dialog
  }
  const next = new ControllerLink(port);
  next.addEventListener("data", (e) => runner.received(e.detail));
  next.addEventListener("state", refresh);
  next.addEventListener("lost", () => {
    endProgram("Programm katkestati.");
    runner.connectionChanged();
    fail("Ühendus puldiga katkes. Kui droon on õhus, hoia puldil L1 all ja tõmba vasak juhtkang alla.");
    refresh();
  });
  try {
    await next.open();
  } catch (error) {
    fail(`Pordi avamine ebaõnnestus. Kas mõni teine leht või programm kasutab pulti? (${error.message})`);
    return;
  }
  link = next;
  app.port = port;
  runner.connectionChanged();
  info("Pult on ühendatud. Kontrolli, et puldi ekraanil on LINK.");
  refresh();
}

function run() {
  if ($("run").disabled) return;
  $("output").replaceChildren();
  model?.clearPath();
  showTab(simulated ? "flight" : "console");
  link.cancelSequence();
  programSentData = false;
  runner.run(getCode());
  refresh();
}

runner.addEventListener("ready", refresh);
runner.addEventListener("output", (e) => print(e.detail));
runner.addEventListener("failed", (e) => fail(`Pythoni laadimine ebaõnnestus: ${e.detail}`));
runner.addEventListener("done", (e) => {
  refresh();
  if (e.detail) {
    fail(e.detail);
    if (!programSentData) return;
    // The last control command may still be moving the drone.
    info("Programmis tekkis viga, saadan maandumiskäsu.");
    link?.land();
  } else {
    info(link?.airborne ? "Programm lõppes. Droon võib olla veel õhus, vajuta Maandu." : "Programm lõppes.");
  }
});

$("connect").addEventListener("click", connect);
$("run").addEventListener("click", run);
$("land").addEventListener("click", () => land());
$("stop").addEventListener("click", stop);

// Nobody can press Land on a page that is not visible.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && (runner.running || link?.airborne)) land("Leht ei olnud enam nähtav: programm katkestati, droon maandub.");
});
addEventListener("pagehide", () => { if (runner.running || link?.airborne) link.land(); });

const app = { runner, connect, blocks, flight, get link() { return link; }, port: null, setCode: (code) => { editor ? editor.setValue(code) : textarea.value = code; }, getCode };
if (simulated) {
  window.app = app; // for the automated tests
  $("simulated").hidden = false;
  document.body.classList.add("simulated");
}

showFile();

const NO_SERIAL = "See brauser ei toeta pultiga ühendumist. Kasuta arvutis Chrome'i, Edge'i või uut Firefoxi.";
// Firefox turns Web Serial off by default on computers that have a Firefox policy, for example from ID card software.
const FIREFOX_SERIAL_OFF = `Pultiga ühendumine on selles Firefoxis välja lülitatud. Kasuta Chrome'i või Edge'i või lülita see sisse:
1. Ava uus vahekaart, kirjuta aadressireale about:config ja kinnita hoiatus.
2. Otsi dom.webserial.enabled
3. Tee sellel topeltklõps, et väärtuseks saaks true.
4. Värskenda seda lehte.
Kooli arvutis võib see olla lukustatud. Küsi siis abi arvutite haldajalt.`;
const newFirefox = /Firefox\//.test(navigator.userAgent) && !/Android|Mobile/.test(navigator.userAgent) && "Suspending" in WebAssembly;

const problem = !isSecureContext ? "Ava leht HTTPS-aadressilt või localhostist. Muidu ei luba brauser USB-ühendust."
  : !("serial" in navigator) && !simulated ? (newFirefox ? FIREFOX_SERIAL_OFF : NO_SERIAL)
  : !("Suspending" in WebAssembly) ? "Brauser on liiga vana. Vaja on vähemalt Chrome 137, Edge 137 või Firefox 153."
  : null;
if (problem) {
  fail(problem);
  $("connect").disabled = true;
  $("python").textContent = "";
} else {
  runner.start();
  refresh();
}
