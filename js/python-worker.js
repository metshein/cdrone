// Runs the user's Python in a Web Worker. The page creates it from source text inside
// a sandboxed iframe (see runner.js), so the code cannot use the website's cookies.
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.6/full/pyodide.mjs";

const OUTPUT_INTERVAL = 50; // ms between output messages
const OUTPUT_LIMIT = 20000; // characters per message; a print loop must not flood the page

let port;
let pyodide;
let connected = false;
let received = [];
let confirmWrite = null;
let output = "";
let lastFlush = 0;
let flushTimer = null;

// Functions used by py/shim.py.
globalThis.isConnected = () => connected;
globalThis.takeBytes = () => {
  const bytes = new Uint8Array(received);
  received = [];
  return bytes;
};
globalThis.sendBytes = (bytes) => new Promise((resolve) => {
  confirmWrite = resolve;
  port.postMessage({ type: "write", bytes });
});

function flush() {
  clearTimeout(flushTimer);
  flushTimer = null;
  lastFlush = performance.now();
  if (output) port.postMessage({ type: "output", text: output });
  output = "";
}

function print(line) {
  if (output.length < OUTPUT_LIMIT) output += line + "\n";
  if (performance.now() - lastFlush > OUTPUT_INTERVAL) flush();
  else flushTimer ??= setTimeout(flush, OUTPUT_INTERVAL);
}

// Hides Pyodide's own frames; the user only needs the lines from their program.
function cleanError(error) {
  const lines = String(error.message ?? error).trimEnd().split("\n");
  const first = lines.findIndex((line) => line.includes('File "program.py"'));
  return first > 0 ? ["Traceback (most recent call last):", ...lines.slice(first)].join("\n") : lines.join("\n");
}

async function setup(shim) {
  try {
    pyodide = await loadPyodide({ stdout: print, stderr: print });
    await pyodide.loadPackage("micropip", { messageCallback() {} });
    await pyodide.runPythonAsync(shim);
    port.postMessage({ type: "ready" });
  } catch (error) {
    port.postMessage({ type: "failed", text: String(error.message ?? error) });
  }
}

async function run(code) {
  let error = null;
  const globals = pyodide.toPy({ __name__: "__main__" });
  try {
    pyodide.runPython("reset()");
    await pyodide.runPythonAsync(code, { globals, filename: "program.py" });
  } catch (e) {
    if (e.type !== "SystemExit") error = cleanError(e);
  }
  flush();
  port.postMessage({ type: "done", error });
}

function onMessage({ data }) {
  if (data.type === "received") {
    received.push(...data.bytes);
    if (received.length > 65536) received = received.slice(-4096); // the program is not reading
  }
  if (data.type === "written") confirmWrite?.();
  if (data.type === "connected") {
    connected = data.value;
    received = []; // may come from another drone, real or simulated
  }
  if (data.type === "run") run(data.code);
}

self.onmessage = ({ data }) => {
  port = data.port;
  port.onmessage = onMessage;
  setup(data.shim);
};
