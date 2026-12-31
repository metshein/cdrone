// The block editor. Blockly is downloaded only when the first block program is opened.
import { defineBlocks, makeCode, parseBlocks, toolbox } from "./blocks.js";
import { setUpQuestion } from "./question.js";
import { isDark } from "./theme.js";

const BLOCKLY = "https://cdn.jsdelivr.net/npm/blockly@13.5.1/";
const MARGIN = 24; // px between the menu and the program
const FILES = [
  ["blockly_compressed.js", "sha384-3IUsBI3aaL4jYfB08od972bVrD9ZJgUnc4rWGEYXirloU9etWVRkuCW2e9rHMKe5"],
  ["blocks_compressed.js", "sha384-/bZNcwcNE+hClLWOVqdvfw2RkJyKfcL8Sd3ZRJl6v6GiTHeVrGaPIwO9opQ+Gh0a"],
  ["python_compressed.js", "sha384-TPobytc+Q0lsaquwkvkP1w8uKY9k7LBohfDZny0Ojc4H65PWR6GQ/BUtvQHplKaY"],
];
const SCALE = 0.8; // of the blocks in the editor and in the pictures
const DARK = {
  workspaceBackgroundColour: "#1c252f", toolboxBackgroundColour: "#12181f", toolboxForegroundColour: "#e3e9ef",
  flyoutBackgroundColour: "#28343f", flyoutForegroundColour: "#e3e9ef", flyoutOpacity: 1, scrollbarColour: "#5d6d7d",
};
// The blocks keep their colours, only the surroundings change.
function theme() {
  const { Theme, Themes } = window.Blockly;
  return isDark() ? Theme.defineTheme("dark", { name: "dark", base: Themes.Classic, componentStyles: DARK }) : Themes.Classic;
}
const LANGUAGES = {
  et: ["msg/et.js", "sha384-XJJGG/EAmjiv2+cejW3HnnMFwiClWgFKlIPVu94oNfUe89vHDCxNuC7SjyMM4YNm"],
  en: ["msg/en.js", "sha384-RxSxD+y3gjetElJbkHGWBuumPyPcd2F/HAQxc+3+8h+twD28e2Zu6b1h7Jmz5bp8"],
};

function loadScript([file, integrity]) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    Object.assign(script, { src: BLOCKLY + file, integrity, crossOrigin: "anonymous", onload: resolve });
    script.onerror = () => { script.remove(); reject(new Error(`${file} ei laadinud`)); };
    document.head.append(script);
  });
}

// A copy of the drawn blocks that does not depend on the workspace. The classes on the box are those of Blockly's own styles.
function picture(workspace) {
  const blocks = workspace.getCanvas();
  const { x, y, width, height } = blocks.getBBox();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "blocklySvg");
  svg.setAttribute("viewBox", [x - 1, y - 1, width + 2, height + 2].join(" "));
  svg.setAttribute("width", (width + 2) * SCALE);
  const copy = blocks.cloneNode(true);
  copy.removeAttribute("transform");
  for (const element of [copy, ...copy.querySelectorAll("*")]) for (const name of ["id", "tabindex", "role", "aria-label"]) element.removeAttribute(name);
  svg.append(copy);
  const box = document.createElement("div");
  box.className = workspace.getInjectionDiv().className;
  box.setAttribute("aria-hidden", "true"); // the page has its own text for the picture
  box.append(svg);
  return box;
}

function codeOf(generator, workspace, blocks) {
  generator.init(workspace);
  const code = blocks.map((block) => {
    const made = generator.blockToCode(block);
    // The code of a function is kept aside by Blockly.
    if (block.type.startsWith("procedures_def")) return generator.definitions_["%" + generator.getProcedureName(block.getFieldValue("NAME"))];
    return Array.isArray(made) ? made[0] : made;
  });
  return code.map((c) => c.trim()).join("\n\n");
}

export class BlocksEditor {
  #box;
  #onChange;
  #fail;
  #question;
  #language = "et";
  #loadedLanguage = null;
  #workspace = null;
  #library = null; // promise
  #loading = null; // the last { language, promise } of #load
  #opening = 0;
  #placed = true; // the program is beside the menu
  ready = false; // a program is open and can be saved and run

  constructor(box, form, onChange, fail) {
    this.#box = box;
    this.#onChange = onChange;
    this.#fail = fail;
    this.#question = setUpQuestion(form);
    // A page opened in a hidden window has no width. The program is placed when there is room.
    new ResizeObserver(() => { if (this.ready && !this.#placed) this.#place(); }).observe(box);
  }

  // The editor and the page of commands may ask at the same time, so they share one promise.
  #load() {
    if (this.#loading?.language !== this.#language) {
      const loading = { language: this.#language };
      loading.promise = Promise.resolve(this.#loading?.promise).catch(() => {}).then(() => this.#loadLanguage(loading.language));
      loading.promise.catch(() => { if (this.#loading === loading) this.#loading = null; }); // the next attempt starts again
      this.#loading = loading;
    }
    return this.#loading.promise;
  }

  async #loadLanguage(language) {
    this.#library ??= (async () => { for (const file of FILES) await loadScript(file); })();
    try {
      await this.#library;
    } catch (error) {
      this.#library = null; // the next attempt downloads again
      throw error;
    }
    if (this.#loadedLanguage === language) return;
    await loadScript(LANGUAGES[language]);
    this.#loadedLanguage = language;
    const { Blockly } = window;
    defineBlocks(Blockly, language);
    const ok = language === "et" ? "Valmis" : "OK";
    Blockly.dialog.setPrompt((text, value, done) => this.#question.ask(text, value, ok, (answer) => { done(answer); }, () => done(null)));
    Blockly.dialog.setConfirm((text, done) => this.#question.ask(text, null, ok, () => { done(true); }, () => done(false)));
    Blockly.dialog.setAlert((text, done) => { this.#fail(text); done?.(); });
    this.#dispose(); // the menu must be made again in the new language
  }

  #dispose() {
    this.#workspace?.dispose();
    this.#workspace = null;
  }

  // Pictures of blocks and their Python code for the page of commands. Each item is a list of saved blocks.
  async draw(items) {
    await this.#load();
    const { Blockly } = window;
    const main = Blockly.getMainWorkspace();
    const box = document.createElement("div");
    box.className = "drawing";
    document.body.append(box);
    const workspace = Blockly.inject(box, { readOnly: true, renderer: "zelos", theme: Blockly.Themes.Classic, media: BLOCKLY + "media/", sounds: false });
    try {
      return items.map((blocks) => {
        workspace.clear();
        let y = 0;
        const made = blocks.map((state) => {
          const block = Blockly.serialization.blocks.append(state, workspace);
          Blockly.renderManagement.triggerQueuedRenders(workspace);
          block.moveBy(0, y);
          y += block.getHeightWidth().height + 24;
          return block;
        });
        return { picture: picture(workspace), code: codeOf(Blockly.Python, workspace, made) };
      });
    } finally {
      workspace.dispose();
      box.remove();
      if (main) Blockly.common.setMainWorkspace(main);
    }
  }

  // Shows a program. Resolves to true if it is open, false if something else was opened meanwhile.
  async open(content) {
    const opening = ++this.#opening;
    this.ready = false;
    this.#question.close();
    const state = parseBlocks(content);
    await this.#load();
    if (opening !== this.#opening) return false;
    const { Blockly } = window;
    this.#workspace ??= this.#create(Blockly);
    try {
      Blockly.serialization.workspaces.load(state, this.#workspace);
    } catch (error) {
      this.#dispose();
      throw error;
    }
    this.#workspace.clearUndo();
    this.ready = true;
    this.#place();
    return true;
  }

  // Scrolls the program beside the menu. Blockly limits the scrolling if the window is too narrow.
  #place() {
    this.resize();
    const workspace = this.#workspace;
    const { left, top } = workspace.getBlocksBoundingBox();
    const x = Math.round(MARGIN - left * workspace.scale);
    workspace.scroll(x, MARGIN - top * workspace.scale);
    this.#placed = workspace.scrollX === x;
  }

  #create(Blockly) {
    const workspace = Blockly.inject(this.#box, {
      toolbox: toolbox(this.#language), renderer: "zelos", theme: theme(), media: BLOCKLY + "media/", sounds: false, trashcan: true,
      zoom: { controls: true, wheel: false, startScale: SCALE }, maxInstances: { drone_start: 1 },
    });
    workspace.addChangeListener(Blockly.Events.disableOrphans); // blocks that are not connected to the start do not run
    workspace.addChangeListener((event) => { if (this.ready && !event.isUiEvent) this.#onChange(); });
    return workspace;
  }

  close() {
    this.#opening++;
    this.ready = false;
    this.#question.close();
    window.Blockly?.hideChaff();
  }

  updateTheme() { this.#workspace?.setTheme(theme()); }
  content() { return JSON.stringify(window.Blockly.serialization.workspaces.save(this.#workspace)); }
  code() { return makeCode(window.Blockly, this.#workspace); }
  resize() { if (this.#workspace) window.Blockly.svgResize(this.#workspace); }
  set language(value) { this.#language = value; }
}
