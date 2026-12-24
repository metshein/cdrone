// The page "Käsud": all blocks and all Python commands, one or the other. #kasud-plokid and #kasud-python choose,
// #kasud alone opens the kind of the open program.
import { blockSections, searchBlocks } from "./block-docs.js";
import { add, FULL, search, showSections, TEXTS } from "./docs-panel.js";

const WORDS = {
  et: { title: "Käsud", choices: "Valikud: ", python: "Pythonis", example: "Näide",
    blocks: "Iga programm algab plokiga „programmi algus“. Pane teised plokid selle alla. Ümara või kuusnurkse otsaga plokid annavad väärtuse ja käivad teiste plokkide aukudesse.",
    commands: "Iga programm algab nende ridadega. Näited käivad nende järele, lõppu pane drone.close().",
    failed: "Plokkide pilte ei saanud laadida. Kontrolli internetiühendust." },
  en: { title: "Commands", choices: "Choices: ", python: "In Python", example: "Example",
    blocks: "Every program starts with the block “program start”. Put the other blocks below it. Blocks with round or pointed ends give a value and fit into the holes of other blocks.",
    commands: "Every program starts with these lines. The examples go after them, with drone.close() at the end.",
    failed: "The pictures of the blocks could not be loaded. Check the internet connection." },
};
const $ = (id) => document.getElementById(id);

// draw(blocks) of BlocksEditor makes the pictures. isBlocks() tells if the open program is made of blocks.
// Returns { show(language), open(address) }; open is called when the page comes into view.
export function setUpCommands(draw, isBlocks) {
  let language = "et";
  let withBlocks = null; // not opened yet
  let drawing = 0;
  const drawn = new Map(); // language and block -> { picture, code }

  function addBlockSection(section, waiting) {
    const words = WORDS[language];
    const part = add($("commands-text"), "section");
    add(part, "h2", section.title);
    const list = add(part, "dl");
    const place = (parent, blocks, name) => {
      const box = add(parent, "div", "", "block-picture");
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", name);
      add(box, "span", name);
      return { blocks, box };
    };
    for (const item of section.items) {
      const picture = place(add(list, "dt"), [item.block], item.name);
      const description = add(list, "dd", item.text);
      for (const choice of item.choices) add(description, "p", words.choices + (choice.length > 12 ? `${choice[0]} ... ${choice.at(-1)}` : choice.join(", ")), "choices");
      if (item.warning) {
        const line = add(description, "p", "", "warning");
        add(line, "strong", TEXTS[language].warning);
        line.append(item.warning);
      }
      const code = add(description, "p", words.python + ": ", "in-python");
      waiting.push({ ...picture, code: add(code, "code") });
    }
    if (!section.example) return;
    const example = add(part, "div", "", "block-example");
    add(example, "h3", words.example);
    add(example, "p", section.example.text);
    const picture = place(example, section.example.blocks, section.example.text);
    waiting.push({ ...picture, code: add(example, "pre", "", "example") });
  }

  async function addPictures(waiting) {
    const mine = ++drawing;
    const key = ({ blocks }) => language + JSON.stringify(blocks);
    try {
      const missing = waiting.filter((w) => !drawn.has(key(w)));
      const keys = missing.map(key);
      if (missing.length) (await draw(missing.map((w) => w.blocks))).forEach((result, i) => drawn.set(keys[i], result));
      if (mine !== drawing) return; // something else is shown by now
      for (const w of waiting) {
        const { picture, code } = drawn.get(key(w));
        w.box.replaceChildren(picture.cloneNode(true));
        w.code.textContent = code;
      }
    } catch (error) {
      console.warn("The blocks are not drawn:", error);
      if (mine === drawing) $("commands-count").textContent = WORDS[language].failed;
    }
  }

  function render() {
    const query = $("commands-search").value.trim();
    const texts = TEXTS[language];
    const sections = withBlocks ? (query ? searchBlocks(query, language) : blockSections(language)) : query ? search(query) : FULL;
    let count;
    drawing++;
    if (withBlocks) {
      const waiting = [];
      $("commands-text").replaceChildren();
      for (const section of sections) addBlockSection(section, waiting);
      count = sections.reduce((sum, s) => sum + s.items.length, 0);
      addPictures(waiting);
    } else {
      count = showSections($("commands-text"), sections, language, { folded: false, withArguments: true, withExamples: true });
    }
    $("commands-count").textContent = !query ? "" : count ? texts.found(count) : texts.none;
    $("commands-topics").replaceChildren();
    sections.forEach((section, i) => {
      const id = `kasud-${withBlocks ? "plokid" : "python"}-${i + 1}`;
      $("commands-text").children[i].id = id;
      add($("commands-topics"), "a", withBlocks ? section.title : section.title[language]).href = "#" + id;
    });
    $("commands-note").textContent = WORDS[language][withBlocks ? "blocks" : "commands"];
    $("commands-start").hidden = withBlocks;
    $("commands-blocks").setAttribute("aria-current", withBlocks);
    $("commands-python").setAttribute("aria-current", !withBlocks);
  }
  $("commands-search").addEventListener("input", render);

  return {
    open(address) {
      const wanted = address.startsWith("#kasud-plokid") || (!address.startsWith("#kasud-python") && (withBlocks ?? isBlocks()));
      if (wanted === withBlocks) return;
      withBlocks = wanted;
      render();
    },
    show(newLanguage) {
      language = newLanguage;
      $("commands").lang = language;
      $("commands-title").textContent = WORDS[language].title;
      $("commands-blocks").textContent = language === "et" ? "Plokid" : "Blocks";
      $("commands-search").placeholder = TEXTS[language].search;
      $("commands-search").setAttribute("aria-label", TEXTS[language].search);
      if (withBlocks !== null) render();
    },
  };
}
