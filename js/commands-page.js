// The page "Käsud": all blocks and all Python commands, one or the other. #kasud-plokid and #kasud-python choose,
// #kasud alone opens the kind of the open program.
import { add, FULL, search, showSections, TEXTS } from "./docs-panel.js";

const WORDS = {
  et: { title: "Käsud",
    blocks: "Iga programm algab plokiga „programmi algus“. Pane teised plokid selle alla. Ümara või kuusnurkse otsaga plokid annavad väärtuse ja käivad teiste plokkide aukudesse.",
    commands: "Iga programm algab nende ridadega. Näited käivad nende järele, lõppu pane drone.close()." },
  en: { title: "Commands",
    blocks: "Every program starts with the block “program start”. Put the other blocks below it. Blocks with round or pointed ends give a value and fit into the holes of other blocks.",
    commands: "Every program starts with these lines. The examples go after them, with drone.close() at the end." },
};
const $ = (id) => document.getElementById(id);

// showBlocks is made by makeBlockList(). isBlocks() tells if the open program is made of blocks.
// Returns { show(language), open(address) }; open is called when the page comes into view.
export function setUpCommands(showBlocks, isBlocks) {
  let language = "et";
  let withBlocks = null; // not opened yet

  function render() {
    const query = $("commands-search").value.trim();
    const texts = TEXTS[language];
    let sections;
    let count;
    if (withBlocks) {
      sections = showBlocks($("commands-text"), query, language);
      count = sections.reduce((sum, s) => sum + s.items.length, 0);
    } else {
      sections = query ? search(query) : FULL;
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
      $("commands-blocks").textContent = TEXTS[language].blocks;
      $("commands-search").placeholder = TEXTS[language].search;
      $("commands-search").setAttribute("aria-label", TEXTS[language].search);
      if (withBlocks !== null) render();
    },
  };
}
