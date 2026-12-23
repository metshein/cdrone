// Page logic: connects the editor, the buttons, the Python runner and the controller.
import { ControllerLink } from "./link.js";
import { PythonRunner } from "./runner.js";
import { SimulatedPort } from "./simulator.js";

const USB_FILTERS = [{ usbVendorId: 1155 }]; // CoDrone EDU controller
const STORAGE_KEY = "cdrone.program";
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
textarea.value = localStorage.getItem(STORAGE_KEY) ?? EXAMPLE;
const editor = window.CodeMirror?.fromTextArea(textarea, { mode: "python", lineNumbers: true, indentUnit: 4 });
editor?.setOption("extraKeys", { Tab: (cm) => cm.execCommand(cm.somethingSelected() ? "indentMore" : "insertSoftTab") });
const getCode = () => (editor ?? { getValue: () => textarea.value }).getValue();
const save = () => localStorage.setItem(STORAGE_KEY, getCode());
editor ? editor.on("change", save) : textarea.addEventListener("input", save);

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
const fail = (text) => print(text + "\n", "error");

function refresh() {
  const connected = Boolean(link?.connected);
  $("connect").textContent = connected ? "Katkesta ühendus" : "Ühenda pult";
  $("connect").disabled = runner.running;
  $("run").disabled = !runner.ready || !connected || runner.running;
  $("land").disabled = $("stop").disabled = !connected;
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
    port = simulated ? new SimulatedPort() : await navigator.serial.requestPort({ filters: USB_FILTERS });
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

const app = { runner, connect, get link() { return link; }, port: null, setCode: (code) => { editor ? editor.setValue(code) : textarea.value = code; } };
if (simulated) {
  window.app = app; // for the automated tests
  $("simulated").hidden = false;
}

const problem = !isSecureContext ? "Ava leht HTTPS-aadressilt või localhostist. Muidu ei luba brauser USB-ühendust."
  : !("serial" in navigator) && !simulated ? "See brauser ei toeta pultiga ühendumist. Kasuta arvutis Chrome'i, Edge'i või uut Firefoxi."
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
