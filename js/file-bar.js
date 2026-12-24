// The file panel: a list of programs and buttons to create, rename, delete, open and download them.
import { BLOCKS, cleanName, DEFAULT_NAME, extensionOf, PYTHON } from "./files.js";
import { EXAMPLE_BLOCKS, parseBlocks } from "./blocks.js";
import { setUpQuestion } from "./question.js";

const MAX_SIZE = 200000; // characters; localStorage is small
const NEW_PYTHON = "from codrone_edu.drone import *\n\ndrone = Drone()\ndrone.pair()\n\n\ndrone.close()\n";
const $ = (id) => document.getElementById(id);

// showFile shows the current program in the editor. Returns functions that add a program
// and that open a program of the given kind, for the front page.
export function setUpFileBar(store, showFile, fail) {
  const { ask, close } = setUpQuestion($("file-form"), {
    onOpen: () => { $("file-bar").hidden = true; },
    onClose: () => { $("file-bar").hidden = false; },
  });

  function refresh() {
    $("file-title").textContent = store.current;
    $("files").replaceChildren(...store.names().map((name) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = name;
      button.setAttribute("aria-current", name === store.current);
      button.addEventListener("click", () => open(name));
      item.append(button);
      return item;
    }));
    $("files").querySelector("[aria-current=true]").scrollIntoView({ block: "nearest" });
  }

  function select() {
    showFile();
    refresh();
  }

  function open(name) {
    close(); // an unanswered question was about the previous program
    store.current = name;
    select();
    $("files").querySelector("[aria-current=true]").focus();
  }

  // Suggests a name that is not in use yet.
  function askNew(question, base, extension, content) {
    let number = 1;
    while (store.has(`${base} ${number}${extension}`)) number++;
    ask(question, `${base} ${number}`, "Loo", (answer) => {
      const name = cleanName(answer, extension);
      if (!name) return "Kirjuta nimi.";
      if (store.has(name)) return "Selline nimi on juba olemas.";
      store.add(name, content);
      select();
    });
  }
  $("file-new-blocks").addEventListener("click", () => askNew("Uue plokiprogrammi nimi", "Plokid", BLOCKS, EXAMPLE_BLOCKS));
  $("file-new").addEventListener("click", () => askNew("Uue Pythoni programmi nimi", "Programm", PYTHON, NEW_PYTHON));

  $("file-rename").addEventListener("click", () => {
    const old = store.current;
    ask("Uus nimi", old, "Nimeta ümber", (answer) => {
      const name = cleanName(answer, extensionOf(old));
      if (!name) return "Kirjuta nimi.";
      if (!store.rename(old, name)) return "Selline nimi on juba olemas.";
      refresh();
    });
  });

  $("file-delete").addEventListener("click", () => {
    const name = store.current;
    ask(`Kas kustutada „${name}“? Seda ei saa tagasi võtta.`, null, "Kustuta", () => {
      store.remove(name);
      select();
    });
  });

  $("file-open").addEventListener("click", () => $("file-input").click());
  $("file-input").addEventListener("change", async () => {
    const files = [...$("file-input").files];
    $("file-input").value = ""; // the same file can be opened again
    for (const file of files) {
      if (file.size > MAX_SIZE) {
        fail(`„${file.name}“ on liiga suur.`);
        continue;
      }
      try {
        const content = await file.text();
        const extension = extensionOf(file.name);
        if (extension === BLOCKS) parseBlocks(content); // an error stops a broken file here
        store.add(cleanName(file.name.replace(/\.txt$/i, ""), extension) || DEFAULT_NAME, content);
      } catch (error) {
        fail(`„${file.name}“ avamine ebaõnnestus: ${error.message}`);
      }
    }
    select();
  });

  $("file-download").addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([store.read(store.current)], { type: "text/x-python" }));
    link.download = store.current;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  function add(name, content) {
    store.add(name, content);
    select();
  }

  // Opens the current program if it is of this kind, otherwise the first one, or makes a new one.
  // Returns false if the current program was right already, so that its undo history stays.
  function openKind(extension) {
    if (extensionOf(store.current) === extension) return false;
    const name = store.names().find((n) => extensionOf(n) === extension);
    if (name) {
      store.current = name;
      select();
    } else if (extension === BLOCKS) add("Plokid 1" + BLOCKS, EXAMPLE_BLOCKS);
    else add("Programm 1" + PYTHON, NEW_PYTHON);
    return true;
  }

  refresh();
  return { add, openKind };
}
