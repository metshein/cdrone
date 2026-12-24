// Explanations and examples of the blocks for the page "Käsud". The blocks themselves are in blocks.js.
import { ALL, toolbox } from "./blocks.js";
import { plain } from "./docs-panel.js";

// Type of the block: [explanation and, where needed, a warning, in Estonian and English]. The name is needed for the
// blocks that come with Blockly, for the search and until Blockly has loaded.
const LAND_WARNING = ["Droon ei peatu ise takistuse ees.", "The drone does not stop for obstacles by itself."];
const COLOR_WARNING = ["Töötab ainult siis, kui droon seisab maas.", "Works only when the drone stands on the ground."];
const RANGE_WARNING = ["Andur näeb ainult otse ette ja kuni 1,5 meetri kaugusele.", "The sensor sees only straight ahead and up to 1.5 metres."];
export const TEXTS = {
  drone_takeoff: { et: "Droon tõuseb õhku ja jääb hõljuma.", en: "The drone takes off and hovers.", warning: ["Vaata enne, et drooni ümber ja kohal oleks vaba ruumi.", "First check that there is free space around and above the drone."] },
  drone_land: { et: "Droon maandub sujuvalt. Pane see iga lennu lõppu.", en: "The drone lands gently. Put it at the end of every flight." },
  drone_hover: { et: "Droon püsib antud arvu sekundeid paigal.", en: "The drone stays in place for the given number of seconds." },
  drone_emergency_stop: { et: "Mootorid jäävad kohe seisma.", en: "The motors stop at once.", warning: ["Õhus olev droon kukub alla. Kasuta ainult ohu korral, tavaliselt kasuta plokki „maandu“.", "A flying drone falls down. Use it only in danger, normally use the block “land”."] },
  drone_move_distance: { et: "Droon liigub valitud suunas nii mitu sentimeetrit, kui kirjutad.", en: "The drone moves in the chosen direction by the number of centimetres you write.", warning: LAND_WARNING },
  drone_turn: { et: "Droon pöörab kohapeal. 90 kraadi on täisnurk, 360 on terve ring.", en: "The drone turns on the spot. 90 degrees is a right angle, 360 is a full circle." },
  drone_go: { et: "Droon lendab valitud suunas antud aja. Võimsus on 0 kuni 100, mida suurem, seda kiiremini.", en: "The drone flies in the chosen direction for the given time. The power is 0 to 100, more is faster.", warning: LAND_WARNING },
  drone_set_power: { et: "Jätab meelde, kui tugevalt ja kuhu poole liikuda, −100 kuni 100. Droon hakkab liikuma alles plokiga „liigu määratud võimsustega“.", en: "Remembers how strongly and which way to move, −100 to 100. The drone starts moving only with the block “move with the set powers”.", warning: ["Väärtus jääb kehtima ka järgmisteks liikumisteks. Nulli see plokiga „peatu ja nulli võimsused“.", "The value stays set for the next movements too. Clear it with the block “stop and set the powers to zero”."] },
  drone_move: { et: "Droon liigub enne määratud võimsustega. Mitut suunda saab ühendada, näiteks edasi ja samal ajal pöörates.", en: "The drone moves with the powers set before. Directions can be combined, for example forward while turning.", warning: LAND_WARNING },
  drone_reset_powers: { et: "Seab kõik võimsused nulli ja peatab drooni.", en: "Sets all powers to zero and stops the drone." },
  drone_shape: { et: "Droon lendab valitud kujundi. Võimsus määrab kiiruse ja ka kujundi suuruse.", en: "The drone flies the chosen shape. The power sets the speed and also the size of the shape.", warning: ["Droon ei väldi takistusi. Alusta väikese võimsusega.", "The drone does not avoid obstacles. Start with a low power."] },
  drone_flip: { et: "Droon teeb õhus salto. Aku peab olema vähemalt 50%.", en: "The drone does a flip in the air. The battery must be at least 50%.", warning: ["Hoia inimesed eemal ja vaata, et drooni kohal ja all oleks vaba ruumi.", "Keep people away and make sure there is free space above and below the drone."] },

  drone_front_range: { et: "Kaugus drooni ees oleva esemeni.", en: "The distance to the object in front of the drone.", warning: RANGE_WARNING },
  drone_height: { et: "Drooni kõrgus põrandast. Uueneb ainult lennu ajal.", en: "The height of the drone above the floor. Updates only while flying." },
  drone_wall: { et: "Vastab „jah“, kui drooni ees on midagi antud kaugusest lähemal. Pane see tingimusse.", en: "Answers “yes” if something in front of the drone is closer than the given distance. Put it in a condition.", warning: RANGE_WARNING },
  drone_position: { et: "Kui kaugel on droon stardikohast.", en: "How far the drone is from the place where it took off." },
  drone_angle: { et: "Kui palju on droon pööranud või kaldus, kraadides.", en: "How much the drone has turned or tilted, in degrees." },
  drone_color: { et: "Värvi nimi inglise keeles, näiteks „red“.", en: "The name of the colour, for example “red”.", warning: COLOR_WARNING },
  drone_color_is: { et: "Vastab „jah“, kui andur näeb valitud värvi. Pane see tingimusse.", en: "Answers “yes” if the sensor sees the chosen colour. Put it in a condition.", warning: COLOR_WARNING },
  drone_battery: { et: "Drooni aku tase, 0 kuni 100.", en: "The battery level of the drone, 0 to 100." },
  drone_temperature: { et: "Temperatuur drooni sees. See on toast soojem, sest droon läheb töötades soojaks.", en: "The temperature inside the drone. It is warmer than the room, because the drone heats up while working." },

  drone_light: { et: "Drooni või puldi tuli läheb valitud värviga põlema.", en: "The light of the drone or the controller turns on in the chosen colour." },
  drone_light_effect: { et: "Tuli hakkab vilkuma või muutuma.", en: "The light starts to blink or change." },
  drone_light_off: { et: "Tuli kustub.", en: "The light goes out." },
  drone_note: { et: "Droon või pult mängib ühe noodi. C4 kuni B4 on madalam ja C5 kuni B5 kõrgem oktav.", en: "The drone or the controller plays one note. C4 to B4 is the lower and C5 to B5 the higher octave." },
  drone_sound: { et: "Droon või pult mängib valmis heli.", en: "The drone or the controller plays a ready-made sound." },

  drone_button: { et: "Vastab „jah“, kui puldi nupp on praegu all.", en: "Answers “yes” if the button on the controller is down right now.", warning: ["Vastus kehtib ainult küsimise hetkel. Nupu ootamiseks küsi seda korduse sees.", "The answer is only about this moment. To wait for a button, ask in a loop."] },
  drone_joystick: { et: "Juhtkangi asend, −100 kuni 100. Keskel on 0.", en: "The position of the joystick, −100 to 100. The middle is 0." },

  drone_wait: { et: "Programm ootab. Õhus olev droon jääb samal ajal hõljuma.", en: "The program waits. A flying drone keeps hovering meanwhile." },
  controls_repeat_ext: { name: ["korda 4 korda", "repeat 4 times"], et: "Teeb sees olevad plokid läbi antud arv kordi.", en: "Does the blocks inside the given number of times." },
  drone_forever: { name: ["korda lõputult", "repeat forever"], et: "Kordab sees olevaid plokke, kuni programm peatatakse.", en: "Repeats the blocks inside until the program is stopped.", warning: ["Plokid selle all ei käivitu kunagi. Droon ei maandu ise, vajuta „Maandu“.", "The blocks below it never run. The drone does not land by itself, press “Maandu” (land)."] },
  controls_whileUntil: { name: ["korda niikaua kui, kuni", "repeat while, until"], et: "Kordab sees olevaid plokke, kas niikaua kui tingimus kehtib või kuni see hakkab kehtima.", en: "Repeats the blocks inside, either while the condition is true or until it becomes true." },
  controls_for: { name: ["loenda 1 kuni 10", "count from 1 to 10"], et: "Kordab ja loendab samal ajal. Muutujas on iga kord järgmine arv.", en: "Repeats and counts at the same time. The variable has the next number each time." },
  controls_flow_statements: { name: ["välju kordusest, jätka", "break out of loop, continue"], et: "Lõpetab korduse või läheb kohe järgmise korra juurde. Käib ainult korduse sisse.", en: "Ends the loop or goes on to its next round at once. Fits only inside a loop." },

  controls_if: { name: ["kui, täida", "if, do"], et: "Teeb sees olevad plokid ainult siis, kui tingimus kehtib.", en: "Does the blocks inside only if the condition is true." },
  "controls_if else": { name: ["kui, muidu", "if, else"], et: "Kui tingimus kehtib, teeb ühed plokid, muidu teised.", en: "Does one set of blocks if the condition is true and the other set if not." },
  logic_compare: { name: ["võrdle = ≠ < >", "compare = ≠ < >"], et: "Võrdleb kahte väärtust, näiteks kas kõrgus on suurem kui 100.", en: "Compares two values, for example if the height is more than 100." },
  logic_operation: { name: ["ja, või", "and, or"], et: "Ühendab kaks tingimust. „Ja“ puhul peavad kehtima mõlemad, „või“ puhul piisab ühest.", en: "Joins two conditions. With “and” both must be true, with “or” one is enough." },
  logic_negate: { name: ["ei", "not"], et: "Pöörab vastuse ümber, näiteks „ees ei ole seina“.", en: "Turns the answer around, for example “there is no wall in front”." },
  logic_boolean: { name: ["tõene, väär", "true, false"], et: "Kindel vastus „jah“ või „ei“.", en: "A fixed answer, “yes” or “no”." },

  math_number: { name: ["arv", "number"], et: "Üks arv. Komakoht kirjuta punktiga, näiteks 0.5.", en: "One number. Write decimals with a point, for example 0.5." },
  math_arithmetic: { name: ["arvuta + − × ÷", "calculate + − × ÷"], et: "Liidab, lahutab, korrutab, jagab või astendab.", en: "Adds, subtracts, multiplies, divides or raises to a power." },
  math_random_int: { name: ["juhuslik täisarv", "random whole number"], et: "Iga kord uus arv nende kahe arvu vahelt. Ka otspunktid võivad tulla.", en: "A new number between these two each time, the ends included." },
  math_round: { name: ["ümarda", "round"], et: "Teeb arvust täisarvu, kas lähima, suurema või väiksema.", en: "Makes a whole number, the nearest, the next higher or the next lower." },

  text_print: { name: ["trüki", "print"], et: "Näitab teksti või väärtust konsoolis. Nii saad vaadata, mida andurid mõõdavad.", en: "Shows a text or a value in the console. Use it to see what the sensors measure." },
  text: { name: ["tekst", "text"], et: "Tekst, mille ise kirjutad.", en: "A text that you write." },
  text_join: { name: ["ühenda tekst", "join text"], et: "Paneb mitu teksti või väärtust ritta. Hammasrattast saad kohti lisada.", en: "Puts several texts or values in a row. Use the gear to add places." },

  variables_set: { name: ["määra muutuja", "set a variable"], et: "Jätab väärtuse antud nime all meelde.", en: "Remembers a value under the given name." },
  variables_get: { name: ["muutuja väärtus", "value of a variable"], et: "Annab meelde jäetud väärtuse.", en: "Gives the remembered value." },
  math_change: { name: ["muuda muutujat", "change a variable"], et: "Liidab muutujale arvu. Miinusega arv teeb selle väiksemaks.", en: "Adds a number to the variable. A negative number makes it smaller." },

  procedures_defnoreturn: { name: ["funktsioon, et teha midagi", "function to do something"], et: "Paneb plokkidele oma nime, et neid saaks mitu korda kasutada. Üksi ta midagi ei tee.", en: "Gives your own name to some blocks, so that you can use them many times. Does nothing alone." },
  procedures_callnoreturn: { name: ["käivita funktsioon", "run a function"], et: "Teeb funktsiooni plokid läbi. Ilmub menüüsse, kui funktsioon on tehtud.", en: "Does the blocks of the function. Appears in the menu when the function has been made." },
  procedures_defreturn: { name: ["funktsioon, mis tagastab väärtuse", "function that returns a value"], et: "Funktsioon, mis arvutab midagi ja annab vastuse tagasi.", en: "A function that calculates something and gives back the answer." },
};

// Short ways to write the examples.
const number = (value) => ({ shadow: { type: "math_number", fields: { NUM: value } } });
const make = (type, fields = {}, inputs = {}, more = {}) => ({ type, fields,
  inputs: Object.fromEntries(Object.entries(inputs).map(([name, value]) => [name, typeof value === "number" ? number(value) : { block: value }])), ...more });
const chain = (first, ...rest) => (rest.length ? { ...first, next: { block: chain(...rest) } } : first);
const [up, down] = [make("drone_takeoff"), make("drone_land")];
const moveBy = (direction, distance) => make("drone_move_distance", { DIRECTION: direction }, { DISTANCE: distance });
const turn = (degrees) => make("drone_turn", { DIRECTION: "right" }, { DEGREES: degrees });
const repeat = (times, ...blocks) => make("controls_repeat_ext", {}, { TIMES: times, DO: chain(...blocks) });
const wait = (seconds) => make("drone_wait", {}, { SECONDS: seconds });
const print = (value) => make("text_print", {}, { TEXT: value });
const light = (color) => make("drone_light", { DEVICE: "drone", COLOR: color });
const variable = (et) => ({ VAR: { id: "example", name: et ? "kaugus" : "distance" } });

// One example for each category of the menu, in the same order.
const examples = (et) => [
  { text: ["Tõuse õhku, püsi 3 sekundit paigal ja maandu.", "Take off, stay in place for 3 seconds and land."],
    blocks: [chain(up, make("drone_hover", {}, { SECONDS: 3 }), down)] },
  { text: ["Lenda ruut.", "Fly a square."], blocks: [chain(up, repeat(4, moveBy("forward", 50), turn(90)), down)] },
  { text: ["Näita 10 korda, kui kaugel on ese drooni ees. Liiguta kätt anduri ees.", "Show 10 times how far the object in front is. Move your hand in front of the sensor."],
    blocks: [repeat(10, print(make("drone_front_range")), wait(1))] },
  { text: ["Roheline tuli, üks noot ja tuli kustub.", "Green light, one note and the light goes out."],
    blocks: [chain(light("0, 255, 0"), make("drone_note", { DEVICE: "drone", NOTE: "C5" }, { SECONDS: 0.5 }), wait(1), make("drone_light_off", { DEVICE: "drone" }))] },
  { text: ["Oota, kuni puldil vajutatakse L1, ja tõuse siis õhku.", "Wait until L1 is pressed on the controller and then take off."],
    blocks: [chain(make("controls_whileUntil", { MODE: "UNTIL" }, { BOOL: make("drone_button", { BUTTON: "l1" }), DO: wait(0.1) }), up, down)] },
  { text: ["Lenda edasi, kuni ees on sein.", "Fly forward until there is a wall in front."],
    blocks: [chain(up, make("controls_whileUntil", { MODE: "UNTIL" }, { BOOL: make("drone_wall", {}, { DISTANCE: 60 }), DO: moveBy("forward", 20) }), down)] },
  { text: ["Kui aku on piisavalt täis, lenda. Muidu pane punane tuli põlema.", "Fly if the battery is full enough. Otherwise turn on the red light."],
    blocks: [make("controls_if", {}, { IF0: make("logic_compare", { OP: "GT" }, { A: make("drone_battery"), B: 30 }), DO0: chain(up, down), ELSE: light("255, 0, 0") }, { extraState: { hasElse: true } })] },
  { text: ["Liigu iga kord eri kaugusele.", "Move a different distance each time."],
    blocks: [chain(up, moveBy("forward", make("math_random_int", {}, { FROM: 30, TO: 80 })), down)] },
  { text: ["Näita aku taset koos selgitusega.", "Show the battery level with a label."],
    blocks: [print(make("text_join", {}, { ADD0: make("text", { TEXT: et ? "Aku: " : "Battery: " }), ADD1: make("drone_battery") }, { extraState: { itemCount: 2 } }))] },
  { text: ["Liigu 3 korda, iga kord 20 cm rohkem.", "Move 3 times, each time 20 cm more."],
    blocks: [chain(make("variables_set", variable(et), { VALUE: 30 }), up, repeat(3, moveBy("forward", make("variables_get", variable(et))), make("math_change", variable(et), { DELTA: 20 })), down)] },
  { text: ["Tee funktsioon „nurk“ ja kasuta seda kaks korda.", "Make the function “corner” and use it twice."],
    blocks: [make("procedures_defnoreturn", { NAME: et ? "nurk" : "corner" }, { STACK: chain(moveBy("forward", 50), turn(90)) }),
      chain(up, ...[1, 2].map(() => make("procedures_callnoreturn", {}, {}, { extraState: { name: et ? "nurk" : "corner" } })), down)] },
];

// Blockly fills these two categories of the menu by itself.
const own = (et) => ({
  VARIABLE: [make("variables_set", variable(et), { VALUE: 30 }), make("math_change", variable(et), { DELTA: 1 }), make("variables_get", variable(et))],
  PROCEDURE: [make("procedures_defnoreturn", { NAME: et ? "nurk" : "corner" }), make("procedures_callnoreturn", {}, {}, { extraState: { name: et ? "nurk" : "corner" } }),
    make("procedures_defreturn", { NAME: et ? "arvuta" : "calculate" }, { RETURN: 1 })],
});

// The categories of the block menu: [{ title, example: { text, blocks }, items: [{ type, name, text, warning, choices, block }] }].
export function blockSections(language) {
  const index = language === "et" ? 0 : 1;
  return toolbox(language).contents.map((category, i) => ({
    title: category.name,
    example: { text: examples(index === 0)[i].text[index], blocks: examples(index === 0)[i].blocks },
    items: (category.contents ?? own(index === 0)[category.custom]).map(({ kind, ...block }) => {
      const type = block.type + (block.extraState?.hasElse ? " else" : "");
      const text = TEXTS[type];
      const definition = ALL.find((b) => b.type === type);
      const lists = (definition?.args ?? []).filter((a) => a.options);
      const first = (a) => (a.options ? a.options[0][1 + index] : a.value);
      return {
        type, block, text: text[language], warning: text.warning?.[index],
        name: text.name?.[index] ?? definition[language].replace(/%(\d)/g, (_, n) => first(definition.args[n - 1])).replace("%%", "%"),
        choices: lists.map((a) => a.options.map((o) => o[1 + index])),
      };
    }),
  }));
}

// The categories with only the matching blocks. Every word must match.
export function searchBlocks(query, language) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return blockSections(language).map((section) => ({ ...section, example: null, items: section.items.filter((item) => {
    const text = plain([section.title, item.name, item.text, ...item.choices.flat()].join(" "));
    return words.every((word) => text.includes(word));
  }) })).filter((section) => section.items.length);
}
