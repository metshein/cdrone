// Shows the blocks with pictures, explanations and their Python code, on the page "Käsud" and in the side panel.
import { blockSections, searchBlocks } from "./block-docs.js";
import { add, TEXTS } from "./docs-panel.js";

const WORDS = {
  et: { choices: "Valikud: ", python: "Pythonis", example: "Näide", failed: "Plokkide pilte ei saanud laadida. Kontrolli internetiühendust." },
  en: { choices: "Choices: ", python: "In Python", example: "Example", failed: "The pictures of the blocks could not be loaded. Check the internet connection." },
};

// draw(items) of BlocksEditor makes the pictures. Returns a function that fills a box with the blocks that match the
// query, or with all of them, and returns their sections. A long list can start folded.
export function makeBlockList(draw) {
  const drawn = new Map(); // language and block -> { picture, code }

  function addSection(box, section, language, folded) {
    const words = WORDS[language];
    const waiting = []; // places for the pictures and the code
    const part = add(box, folded ? "details" : "section");
    add(folded ? add(part, "summary") : part, "h2", section.title);
    const list = add(part, "dl");
    const place = (parent, blocks, name) => {
      const picture = add(parent, "div", "", "block-picture");
      picture.setAttribute("role", "img");
      picture.setAttribute("aria-label", name);
      add(picture, "span", name);
      return { blocks, picture };
    };
    for (const item of section.items) {
      const placed = place(add(list, "dt"), [item.block], item.name);
      const description = add(list, "dd", item.text);
      for (const choice of item.choices) add(description, "p", words.choices + (choice.length > 12 ? `${choice[0]} ... ${choice.at(-1)}` : choice.join(", ")), "choices");
      if (item.warning) {
        const line = add(description, "p", "", "warning");
        add(line, "strong", TEXTS[language].warning);
        line.append(item.warning);
      }
      waiting.push({ ...placed, code: add(add(description, "p", words.python + ": ", "in-python"), "code") });
    }
    if (section.example) {
      const example = add(part, "div", "", "block-example");
      add(example, "h3", words.example);
      add(example, "p", section.example.text);
      waiting.push({ ...place(example, section.example.blocks, section.example.text), code: add(example, "pre", "", "example") });
    }
    return waiting;
  }

  async function addPictures(box, waiting, language) {
    const key = ({ blocks }) => language + JSON.stringify(blocks);
    try {
      const missing = waiting.filter((w) => !drawn.has(key(w)));
      if (missing.length) (await draw(missing.map((w) => w.blocks))).forEach((result, i) => drawn.set(key(missing[i]), result));
      for (const w of waiting) {
        const { picture, code } = drawn.get(key(w));
        w.picture.replaceChildren(picture.cloneNode(true));
        w.code.textContent = code;
      }
    } catch (error) {
      console.warn("The blocks are not drawn:", error);
      // Not when something else is shown by now.
      if (waiting[0].picture.isConnected) box.prepend(Object.assign(document.createElement("p"), { textContent: WORDS[language].failed, className: "warning" }));
    }
  }

  return (box, query, language, folded = false) => {
    const sections = query ? searchBlocks(query, language) : blockSections(language);
    box.replaceChildren();
    const waiting = sections.flatMap((section) => addSection(box, section, language, folded && !query));
    if (waiting.length) addPictures(box, waiting, language);
    return sections;
  };
}
