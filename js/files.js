// The student's programs, kept in the browser's localStorage (one key per file).
const PREFIX = "cdrone.file.";
const CURRENT = "cdrone.current";
const OLD_PROGRAM = "cdrone.program"; // the single program of the first version

export const DEFAULT_NAME = "programm.py";

export const PYTHON = ".py";
export const BLOCKS = ".plokid"; // a block program, saved as JSON

export const extensionOf = (name) => (name.toLowerCase().endsWith(BLOCKS) ? BLOCKS : PYTHON);

// Turns user input into a safe file name with the extension, or "" if nothing is left.
export function cleanName(input, extension = PYTHON) {
  const base = input.replace(/[\\/:*?"<>|\x00-\x1f]/g, "").trim().replace(/\.(py|plokid)$/i, "").trim().slice(0, 60);
  return base ? base + extension : "";
}

export class FileStore {
  #storage;
  #current; // kept here too, because another tab may have another program open

  constructor(storage, example) {
    this.#storage = storage;
    this.#current = storage.getItem(CURRENT);
    if (!this.names().length) {
      this.write(DEFAULT_NAME, storage.getItem(OLD_PROGRAM) ?? example);
      storage.removeItem(OLD_PROGRAM);
    }
    if (!this.has(this.current)) this.current = this.names()[0];
  }

  get current() { return this.#current; }
  set current(name) {
    this.#current = name;
    this.#storage.setItem(CURRENT, name); // opened first the next time
  }

  names() {
    const keys = Array.from({ length: this.#storage.length }, (_, i) => this.#storage.key(i));
    return keys.filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length))
      .sort((a, b) => a.localeCompare(b, "et", { numeric: true }));
  }

  has(name) { return this.#storage.getItem(PREFIX + name) !== null; }
  read(name) { return this.#storage.getItem(PREFIX + name) ?? ""; }
  write(name, code) { this.#storage.setItem(PREFIX + name, code); }

  // Adds a file without overwriting: a taken name gets a number.
  add(name, code) {
    const extension = extensionOf(name);
    const base = name.slice(0, -extension.length);
    let free = name;
    for (let i = 2; this.has(free); i++) free = `${base} ${i}${extension}`;
    this.write(free, code);
    this.current = free;
    return free;
  }

  // Returns false if the new name is taken.
  rename(from, to) {
    if (from === to) return true;
    if (this.has(to)) return false;
    this.write(to, this.read(from));
    this.#storage.removeItem(PREFIX + from);
    if (this.current === from) this.current = to;
    return true;
  }

  // Deletes a file; there is always at least one file left.
  remove(name) {
    this.#storage.removeItem(PREFIX + name);
    if (!this.names().length) this.write(DEFAULT_NAME, "");
    if (!this.has(this.current)) this.current = this.names()[0];
  }
}
