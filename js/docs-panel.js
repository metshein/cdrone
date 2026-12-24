// The help panel: the beginner guide, the complete reference and search over both.
import { DOCS } from "./docs.js";
import { PARAMS, REFERENCE } from "./reference.js";

const TEXTS = {
  et: { search: "Otsi, näiteks kõrgus", basic: "Algajale", full: "Kõik käsud", none: "Midagi ei leitud. Proovi lühemat sõna.", found: (n) => `Leitud: ${n}` },
  en: { search: "Search, for example height", basic: "Basics", full: "All commands", none: "Nothing found. Try a shorter word.", found: (n) => `Found: ${n}` },
};
const $ = (id) => document.getElementById(id);
const nameOf = (item) => item[0].split("(")[0];

// The reference with the commands shared with the beginner guide filled in.
const basicItems = new Map(DOCS.flatMap((s) => s.items).map((item) => [nameOf(item), item]));
export const FULL = REFERENCE.map((s) => ({ ...s, items: s.items.map((i) => (typeof i === "string" ? basicItems.get(i) : i)) }));

// Lower case without accents, so that "korgus" also finds "kõrgus".
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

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

function add(parent, tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  parent.append(element);
  return element;
}

function addItem(list, item, language, withArguments) {
  const index = language === "et" ? 0 : 1;
  add(list, "dt", "drone." + item[0]);
  const description = add(list, "dd", item[1 + index]);
  const names = withArguments ? argumentsOf(item) : [];
  if (!names.length) return;
  const box = add(description, "ul");
  for (const name of names) {
    const line = add(box, "li");
    add(line, "code", name);
    line.append(": " + PARAMS[item[3]?.[name] ?? name][index]);
  }
}

// Returns a function that shows the panel in the given language.
export function setUpDocs() {
  let language = "et";
  let full = false;

  function render() {
    const texts = TEXTS[language];
    const query = $("docs-search").value.trim();
    const sections = query ? search(query) : full ? FULL : DOCS;
    const folded = full && !query; // the complete reference is long, so it starts as a list of topics
    $("docs-text").replaceChildren();
    for (const section of sections) {
      const box = add($("docs-text"), folded ? "details" : "section");
      add(folded ? add(box, "summary") : box, "h2", section.title[language]);
      if (section.text) add(box, "p", section.text[language]);
      if (section.items.length) {
        const list = add(box, "dl");
        for (const item of section.items) addItem(list, item, language, full || query);
      }
      if (section.example) add(box, "pre", section.example, "example");
    }
    const count = sections.reduce((sum, s) => sum + (s.items.length || 1), 0);
    $("docs-count").textContent = !query ? "" : count ? texts.found(count) : texts.none;
    $("docs-text").scrollTop = 0;
    $("docs-basic").setAttribute("aria-pressed", !full && !query);
    $("docs-full").setAttribute("aria-pressed", full && !query);
  }

  function choose(value) {
    full = value;
    $("docs-search").value = "";
    render();
  }
  $("docs-search").addEventListener("input", render);
  $("docs-basic").addEventListener("click", () => choose(false));
  $("docs-full").addEventListener("click", () => choose(true));

  return (newLanguage) => {
    language = newLanguage;
    const texts = TEXTS[language];
    $("docs").lang = language;
    $("docs-search").placeholder = texts.search;
    $("docs-search").setAttribute("aria-label", texts.search);
    $("docs-basic").textContent = texts.basic;
    $("docs-full").textContent = texts.full;
    render();
  };
}
