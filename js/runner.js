// Starts, runs and kills the Python worker.
// Chrome refuses module workers from blob: URLs in a sandboxed frame, data: URLs work.
// Errors use their own port, because the main port is handed over to the worker.
const FRAME = `<script>
onmessage = ({ data, ports: [port, errors] }) => {
  const url = "data:text/javascript;charset=utf-8," + encodeURIComponent(data.worker);
  const worker = new Worker(url, { type: "module" });
  worker.onerror = (e) => errors.postMessage({ type: "failed", text: e.message || "the worker did not start" });
  worker.postMessage({ shim: data.shim, port }, [port]);
};
<\/script>`;

const loadText = async (path) => {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
};

// Events: ready, failed (detail: text), output (detail: text), done (detail: error text or null).
export class PythonRunner extends EventTarget {
  ready = false;
  running = false;
  #write;
  #isConnected;
  #sources;
  #frame;
  #port;

  // write(bytes) sends bytes to the controller and resolves when they are written.
  constructor(write, isConnected) {
    super();
    this.#write = write;
    this.#isConnected = isConnected;
  }

  async start() {
    try {
      this.#sources ??= await Promise.all([loadText("python-worker.js"), loadText("../py/shim.py")]);
    } catch (error) {
      this.#emit("failed", String(error));
      return;
    }
    const [worker, shim] = this.#sources;
    const frame = document.createElement("iframe");
    // Without allow-same-origin the frame and its worker have no access to this website.
    frame.sandbox = "allow-scripts";
    frame.hidden = true;
    frame.srcdoc = FRAME;
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => this.#onMessage(port1, data);
    const errors = new MessageChannel();
    errors.port1.onmessage = port1.onmessage;
    frame.onload = () => frame.contentWindow.postMessage({ worker, shim }, "*", [port2, errors.port2]);
    this.#frame = frame;
    this.#port = port1;
    document.body.append(frame);
  }

  run(code) {
    this.running = true;
    this.#port.postMessage({ type: "run", code });
  }

  // Ends the program at once, even in an infinite loop, and prepares a new worker.
  kill() {
    this.#port?.close();
    this.#port = null;
    this.#frame?.remove();
    this.ready = false;
    this.running = false;
    return this.start();
  }

  received(bytes) { this.#port?.postMessage({ type: "received", bytes }); }
  connectionChanged() { this.#port?.postMessage({ type: "connected", value: this.#isConnected() }); }

  async #onMessage(port, message) {
    if (port !== this.#port) return; // left over from a killed worker
    if (message.type === "write") {
      await this.#write(message.bytes);
      if (port === this.#port) port.postMessage({ type: "written" });
      return;
    }
    if (message.type === "ready") {
      this.ready = true;
      this.connectionChanged();
    }
    if (message.type === "done") this.running = false;
    this.#emit(message.type, message.text ?? message.error);
  }

  #emit(type, detail = null) { this.dispatchEvent(new CustomEvent(type, { detail })); }
}
