// The Python commands: their search and the side panel with the beginner guide and the complete reference.
// The page with all commands (commands-page.js) uses the same list.
import { DOCS } from "./docs.js";
import { exampleOf, warningOf } from "./examples.js";
import { PARAMS, REFERENCE } from "./reference.js";

export const TEXTS = {
  et: { warning: "Hoiatus: ", search: "Otsi, näiteks kõrgus", blocks: "Plokid", basic: "Algajale", full: "Kõik käsud", none: "Midagi ei leitud. Proovi lühemat sõna.", found: (n) => `Leitud: ${n}` },
  en: { warning: "Warning: ", search: "Search, for example height", blocks: "Blocks", basic: "Basics", full: "All commands", none: "Nothing found. Try a shorter word.", found: (n) => `Found: ${n}` },
};
const $ = (id) => document.getElementById(id);
export const nameOf = (item) => item[0].split("(")[0];

// The reference with the commands shared with the beginner guide filled in.
const basicItems = new Map(DOCS.flatMap((s) => s.items).map((item) => [nameOf(item), item]));
export const FULL = REFERENCE.map((s) => ({ ...s, items: s.items.map((i) => (typeof i === "string" ? basicItems.get(i) : i)) }));

// Lower case without accents, so that "korgus" also finds "kõrgus".
export const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Names of the arguments in "move(duration=None)".
export const argumentsOf = (item) => [...item[0].slice(nameOf(item).length + 1, -1).replace(/"[^"]*"/g, "").matchAll(/(\w+)(?:=[^,]*)?(?:,|$)/g)].map((m) => m[1]);

// Sections with only the matching commands. Every word must match, in either language.
export function search(query) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const matches = (...texts) => { const text = plain(texts.join(" ")); return words.every((w) => text.includes(w)); };
  return FULL.map((section) => {
    const { et, en } = section.title;
    if (!section.items.length) return matches(et, en, section.text.et, section.text.en) ? section : null;
    const items = section.items.filter((item) => matches(et, en, ...item.slice(0, 3)));
    return items.length ? { ...section, items, example: null } : null;
  }).filter(Boolean);
}

export function add(parent, tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  parent.append(element);
  return element;
}

function addItem(list, item, language, { withArguments, withExamples }) {
  const index = language === "et" ? 0 : 1;
  add(list, "dt", "drone." + item[0]);
  const description = add(list, "dd", item[1 + index]);
  const names = withArguments ? argumentsOf(item) : [];
  const box = names.length ? add(description, "ul") : null;
  for (const name of names) {
    const line = add(box, "li");
    add(line, "code", name);
    line.append(": " + PARAMS[item[3]?.[name] ?? name][index]);
  }
  if (!withExamples) return;
  const warning = warningOf(nameOf(item));
  if (warning) {
    const line = add(description, "p", "", "warning");
    add(line, "strong", TEXTS[language].warning);
    line.append(warning[index]);
  }
  const example = exampleOf(nameOf(item));
  if (example) add(description, "pre", example, "example");
}

// Fills the box with sections of commands and returns the number of commands. A long list can start folded.
export function showSections(box, sections, language, { folded, ...options }) {
  box.replaceChildren();
  for (const section of sections) {
    const part = add(box, folded ? "details" : "section");
    add(folded ? add(part, "summary") : part, "h2", section.title[language]);
    if (section.text) add(part, "p", section.text[language]);
    if (section.items.length) {
      const list = add(part, "dl");
      for (const item of section.items) addItem(list, item, language, options);
    }
    if (section.example) add(part, "pre", section.example, "example");
  }
  return sections.reduce((sum, s) => sum + (s.items.length || 1), 0);
}

// The side panel. showBlocks is made by makeBlockList(). Returns { show(language), open(withBlocks), refresh() }: open is
// called with the kind of the open program and refresh when the panel becomes visible.
export function setUpDocs(showBlocks) {
  let language = "et";
  let withBlocks = false;
  let choice = "basic"; // or "full" or "blocks"
  let old = false; // the blocks are drawn only when they are seen

  function render() {
    const texts = TEXTS[language];
    const query = $("docs-search").value.trim();
    old = choice === "blocks" && $("docs").hidden;
    if (!old) {
      const count = choice === "blocks" ? showBlocks($("docs-text"), query, language, true).reduce((sum, s) => sum + s.items.length, 0)
        : showSections($("docs-text"), query ? search(query) : choice === "full" ? FULL : DOCS, language, { folded: choice === "full" && !query, withArguments: choice === "full" || query });
      $("docs-count").textContent = !query ? "" : count ? texts.found(count) : texts.none;
      $("docs-text").scrollTop = 0;
    }
    $("docs-blocks").hidden = !withBlocks;
    for (const name of ["blocks", "basic", "full"]) $("docs-" + name).setAttribute("aria-pressed", name === choice && (!query || name === "blocks"));
  }

  function choose(value) {
    choice = value;
    $("docs-search").value = "";
    render();
  }
  $("docs-search").addEventListener("input", render);
  for (const name of ["blocks", "basic", "full"]) $("docs-" + name).addEventListener("click", () => choose(name));

  return {
    show(newLanguage) {
      language = newLanguage;
      const texts = TEXTS[language];
      $("docs").lang = language;
      $("docs-search").placeholder = texts.search;
      $("docs-search").setAttribute("aria-label", texts.search);
      for (const name of ["blocks", "basic", "full"]) $("docs-" + name).textContent = texts[name];
      render();
    },
    open(value) {
      if (value === withBlocks) return;
      withBlocks = value;
      choose(withBlocks ? "blocks" : "basic");
    },
    refresh() { if (old) render(); },
  };
}
