// The drone blocks: texts in Estonian and English, the Python code they make, and the block menu.
import { FULL } from "./docs-panel.js";

// Arguments of blocks. A number can be replaced by any block that gives a value.
const number = (name, value) => ({ name, value });
// Blockly moves words shared by all options out of the menu, so (+) and (−) are written without a space.
const choice = (name, ...options) => ({ name, options }); // options: [value in the code, Estonian, English]

const whole = (code) => (/^-?\d+$/.test(code) ? code : `int(${code})`); // some commands accept only whole numbers
const milliseconds = (code) => (Number.isFinite(Number(code)) ? String(Math.round(code * 1000)) : `int((${code}) * 1000)`);

const DEVICE = choice("DEVICE", ["drone", "drooni", "drone"], ["controller", "puldi", "controller"]);
const SPEAKER = choice("DEVICE", ["drone", "droonil", "drone"], ["controller", "puldil", "controller"]);
const COLORS = [["red", "punane", "red"], ["yellow", "kollane", "yellow"], ["green", "roheline", "green"], ["light blue", "helesinine", "light blue"],
  ["blue", "sinine", "blue"], ["purple", "lilla", "purple"], ["white", "valge", "white"], ["black", "must", "black"]];
const RGB = [["255, 0, 0", "punane", "red"], ["255, 100, 0", "oranž", "orange"], ["255, 255, 0", "kollane", "yellow"], ["0, 255, 0", "roheline", "green"],
  ["0, 255, 255", "helesinine", "light blue"], ["0, 0, 255", "sinine", "blue"], ["160, 0, 255", "lilla", "purple"], ["255, 255, 255", "valge", "white"]];
const NOTES = [4, 5].flatMap((octave) => ["C", "CS", "D", "DS", "E", "F", "FS", "G", "GS", "A", "AS", "B"].map((note) => {
  const label = note.replace("S", "#") + octave;
  return [note + octave, label, label];
}));
const SENSOR = choice("SENSOR", ["front", "eesmine", "front"], ["back", "tagumine", "back"]);

// Each block: type, texts with %1, %2 for the arguments, arguments, a function that makes the code,
// the command whose help text is the tooltip, and the type of the value if the block gives one.
const block = (type, et, en, args, code, help, output) => ({ type, et, en, args, code, help, output });

export const CATEGORIES = [
  { et: "Lendamine", en: "Flying", hue: 210, blocks: [
    block("drone_takeoff", "tõuse õhku", "take off", [], () => "drone.takeoff()", "takeoff"),
    block("drone_land", "maandu", "land", [], () => "drone.land()", "land"),
    block("drone_hover", "hõlju %1 sekundit", "hover for %1 seconds", [number("SECONDS", 2)], (a) => `drone.hover(${a.SECONDS})`, "hover"),
    block("drone_emergency_stop", "seiska mootorid kohe (droon kukub)", "stop the motors at once (the drone falls)", [], () => "drone.emergency_stop()", "emergency_stop"),
  ] },
  { et: "Liikumine", en: "Movement", hue: 190, blocks: [
    block("drone_move_distance", "liigu %1 %2 cm", "move %1 %2 cm",
      [choice("DIRECTION", ["forward", "edasi", "forward"], ["backward", "tagasi", "backward"], ["left", "vasakule", "left"], ["right", "paremale", "right"], ["upward", "üles", "up"], ["downward", "alla", "down"]), number("DISTANCE", 50)],
      (a) => `drone.move_${a.DIRECTION}(${a.DISTANCE})`, "move_forward"),
    block("drone_turn", "pööra %1 %2 kraadi", "turn %1 %2 degrees",
      [choice("DIRECTION", ["left", "vasakule", "left"], ["right", "paremale", "right"]), number("DEGREES", 90)],
      (a) => `drone.turn_${a.DIRECTION}(${a.DEGREES})`, "turn_left"),
    block("drone_go", "lenda %1 võimsusega %2 %3 sekundit", "fly %1 with power %2 for %3 seconds",
      [choice("DIRECTION", ["forward", "edasi", "forward"], ["backward", "tagasi", "backward"], ["left", "vasakule", "left"], ["right", "paremale", "right"], ["up", "üles", "up"], ["down", "alla", "down"]), number("POWER", 30), number("SECONDS", 1)],
      (a) => `drone.go("${a.DIRECTION}", ${a.POWER}, ${a.SECONDS})`, "go"),
    block("drone_set_power", "määra %1 võimsuseks %2", "set %1 power to %2",
      [choice("AXIS", ["pitch", "edasi(+) tagasi(−)", "forward(+) backward(−)"], ["roll", "paremale(+) vasakule(−)", "right(+) left(−)"], ["yaw", "pööre vasakule(+) paremale(−)", "turn left(+) right(−)"], ["throttle", "üles(+) alla(−)", "up(+) down(−)"]), number("POWER", 30)],
      (a) => `drone.set_${a.AXIS}(${a.POWER})`, "set_pitch"),
    block("drone_move", "liigu määratud võimsustega %1 sekundit", "move with the set powers for %1 seconds", [number("SECONDS", 1)], (a) => `drone.move(${a.SECONDS})`, "move"),
    block("drone_reset_powers", "peatu ja nulli võimsused", "stop and set the powers to zero", [], () => "drone.reset_move_values()\ndrone.hover(1)", "reset_move_values"),
    block("drone_shape", "lenda %1 võimsusega %2", "fly a %1 with power %2",
      [choice("SHAPE", ["square", "ruut", "square"], ["triangle", "kolmnurk", "triangle"], ["circle", "ring", "circle"], ["spiral", "spiraal alla", "spiral down"], ["sway", "küljelt küljele", "sway"]), number("POWER", 30)],
      (a) => `drone.${a.SHAPE}(${whole(a.POWER)})\ndrone.hover(1)`, "square"),
    block("drone_flip", "tee salto %1", "flip %1",
      [choice("DIRECTION", ["back", "taha", "back"], ["front", "ette", "front"], ["left", "vasakule", "left"], ["right", "paremale", "right"])],
      (a) => `drone.flip("${a.DIRECTION}")\ndrone.hover(3)`, "flip"),
  ] },
  { et: "Andurid", en: "Sensors", hue: 40, blocks: [
    block("drone_front_range", "kaugus ees (cm)", "distance in front (cm)", [], () => "drone.get_front_range()", "get_front_range", "Number"),
    block("drone_height", "kõrgus (cm)", "height (cm)", [], () => "drone.get_height()", "get_height", "Number"),
    block("drone_wall", "ees on midagi lähemal kui %1 cm", "something in front is closer than %1 cm", [number("DISTANCE", 50)], (a) => `drone.detect_wall(${a.DISTANCE})`, "detect_wall", "Boolean"),
    block("drone_position", "asukoht %1 (cm)", "position %1 (cm)",
      [choice("AXIS", ["x", "edasi(+) tagasi(−)", "forward(+) backward(−)"], ["y", "vasakule(+) paremale(−)", "left(+) right(−)"], ["z", "üles", "up"])],
      (a) => `drone.get_pos_${a.AXIS}()`, "get_pos_x", "Number"),
    block("drone_angle", "nurk: %1", "angle: %1",
      [choice("AXIS", ["z", "pööre", "turn"], ["x", "kalle küljele", "tilt to the side"], ["y", "kalle ette ja taha", "tilt forward and back"])],
      (a) => `drone.get_angle_${a.AXIS}()`, "get_angle_z", "Number"),
    block("drone_color", "%1 värviandur näeb värvi", "colour seen by the %1 sensor", [SENSOR], (a) => `drone.get_${a.SENSOR}_color()`, "get_front_color", "String"),
    block("drone_color_is", "%1 värviandur näeb: %2", "%1 colour sensor sees %2", [SENSOR, choice("COLOR", ...COLORS)], (a) => `drone.get_${a.SENSOR}_color() == "${a.COLOR}"`, "get_front_color", "Boolean"),
    block("drone_battery", "aku (%%)", "battery (%%)", [], () => "drone.get_battery()", "get_battery", "Number"),
    block("drone_temperature", "drooni temperatuur (°C)", "drone temperature (°C)", [], () => "drone.get_drone_temperature()", "get_drone_temperature", "Number"),
  ] },
  { et: "Tuled ja helid", en: "Lights and sounds", hue: 300, blocks: [
    block("drone_light", "pane %1 tuli põlema: %2", "turn on the %1 light: %2", [DEVICE, choice("COLOR", ...RGB)], (a) => `drone.set_${a.DEVICE}_LED(${a.COLOR}, 255)`, "set_drone_LED"),
    block("drone_light_effect", "%1 tule efekt %2, värv %3", "%1 light effect %2, colour %3",
      [DEVICE, choice("EFFECT", ["blink", "vilkumine", "blink"], ["double_blink", "topeltvilkumine", "double blink"], ["dimming", "tuhmumine", "dimming"], ["fade_in", "süttimine", "fade in"], ["fade_out", "kustumine", "fade out"], ["rainbow", "vikerkaar", "rainbow"]), choice("COLOR", ...RGB)],
      (a) => `drone.set_${a.DEVICE}_LED_mode(${a.COLOR}, "${a.EFFECT}", 5)`, "set_drone_LED_mode"),
    block("drone_light_off", "kustuta %1 tuli", "turn off the %1 light", [DEVICE], (a) => `drone.${a.DEVICE}_LED_off()`, "drone_LED_off"),
    block("drone_note", "mängi %1 nooti %2 %3 sekundit", "play on the %1 note %2 for %3 seconds", [SPEAKER, choice("NOTE", ...NOTES), number("SECONDS", 0.5)],
      (a) => `drone.${a.DEVICE}_buzzer(Note.${a.NOTE}, ${milliseconds(a.SECONDS)})`, "drone_buzzer"),
    block("drone_sound", "mängi %1 heli %2", "play on the %1 the sound %2",
      [SPEAKER, choice("KIND", ["success", "õnnestus", "success"], ["warning", "hoiatus", "warning"], ["error", "viga", "error"])],
      (a) => `drone.${a.DEVICE}_buzzer_sequence("${a.KIND}")`, "drone_buzzer_sequence"),
  ] },
  { et: "Pult", en: "Controller", hue: 0, blocks: [
    block("drone_button", "nuppu %1 hoitakse all", "button %1 is held down",
      [choice("BUTTON", ...["l1", "l2", "r1", "r2", "h", "s", "p"].map((b) => [b, b.toUpperCase(), b.toUpperCase()]), ["up_arrow", "nool üles", "up arrow"], ["down_arrow", "nool alla", "down arrow"], ["left_arrow", "nool vasakule", "left arrow"], ["right_arrow", "nool paremale", "right arrow"])],
      (a) => `drone.${a.BUTTON}_pressed()`, null, "Boolean"),
    block("drone_joystick", "%1 juhtkang %2", "%1 joystick %2",
      [choice("SIDE", ["left", "vasak", "left"], ["right", "parem", "right"]), choice("AXIS", ["y", "üles ja alla", "up and down"], ["x", "vasakule ja paremale", "left and right"])],
      (a) => `drone.get_${a.SIDE}_joystick_${a.AXIS}()`, "get_left_joystick_y", "Number"),
  ] },
];

const START = { et: "programmi algus", en: "program start" };
const WAIT = block("drone_wait", "oota %1 sekundit", "wait %1 seconds", [number("SECONDS", 1)], (a) => `time.sleep(${a.SECONDS})`);
const FOREVER = { et: ["korda lõputult", "tee"], en: ["repeat forever", "do"] };
export const ALL = [WAIT, ...CATEGORIES.flatMap((c) => c.blocks)];

const shadow = (value) => ({ shadow: { type: "math_number", fields: { NUM: value } } });
const text = (value) => ({ shadow: { type: "text", fields: { TEXT: value } } });
const entry = (b) => ({ kind: "block", type: b.type, inputs: Object.fromEntries(b.args.filter((a) => !a.options).map((a) => [a.name, shadow(a.value)])) });
const standard = (type, inputs = {}, extra = {}) => ({ kind: "block", type, inputs, ...extra });

export function toolbox(language) {
  const pick = (et, en) => (language === "et" ? et : en);
  const category = (name, colour, contents) => ({ kind: "category", name, colour: String(colour), contents });
  return { kind: "categoryToolbox", contents: [
    ...CATEGORIES.map((c) => category(c[language], c.hue, c.blocks.map(entry))),
    category(pick("Kordused ja ootamine", "Loops and waiting"), 120, [
      entry(WAIT), standard("controls_repeat_ext", { TIMES: shadow(4) }), standard("drone_forever"), standard("controls_whileUntil"),
      standard("controls_for", { FROM: shadow(1), TO: shadow(10), BY: shadow(1) }), standard("controls_flow_statements"),
    ]),
    category(pick("Tingimused", "Conditions"), 210, [
      standard("controls_if"), standard("controls_if", {}, { extraState: { hasElse: true } }), standard("logic_compare", { B: shadow(10) }),
      standard("logic_operation"), standard("logic_negate"), standard("logic_boolean"),
    ]),
    category(pick("Arvud", "Numbers"), 230, [
      standard("math_number"), standard("math_arithmetic", { A: shadow(1), B: shadow(1) }), standard("math_random_int", { FROM: shadow(1), TO: shadow(10) }), standard("math_round", { NUM: shadow(3.1) }),
    ]),
    category(pick("Tekst", "Text"), 160, [standard("text_print", { TEXT: text(pick("Tere!", "Hello!")) }), standard("text"), standard("text_join")]),
    { kind: "category", name: pick("Muutujad", "Variables"), colour: "330", custom: "VARIABLE" },
    { kind: "category", name: pick("Funktsioonid", "Functions"), colour: "290", custom: "PROCEDURE" },
  ] };
}

const EMPTY = { blocks: { blocks: [{ type: "drone_start", x: 30, y: 30 }] } };
export const EXAMPLE_BLOCKS = JSON.stringify({ blocks: { blocks: [{ type: "drone_start", x: 30, y: 30,
  next: { block: { type: "drone_takeoff", next: { block: { type: "drone_hover", inputs: { SECONDS: shadow(2) }, next: { block: { type: "drone_land" } } } } } } }] } });

// Adds the blocks and their code to Blockly, in the given language.
export function defineBlocks(Blockly, language) {
  const helpTexts = new Map(FULL.flatMap((s) => s.items).map((item) => [item[0].split("(")[0], item[language === "et" ? 1 : 2]]));
  const generator = Blockly.Python;
  const { Order } = window.python;
  const statement = { previousStatement: null, nextStatement: null };

  Blockly.Blocks.drone_start = { init() { this.jsonInit({ message0: START[language], nextStatement: null, colour: 20 }); this.setDeletable(false); } };
  generator.forBlock.drone_start = () => "drone = Drone()\ndrone.pair()\n";

  Blockly.Blocks.drone_forever = { init() {
    const [title, body] = FOREVER[language];
    this.jsonInit({ message0: title, message1: body + " %1", args1: [{ type: "input_statement", name: "DO" }], ...statement, colour: 120 });
  } };
  generator.forBlock.drone_forever = (b) => `while True:\n${generator.statementToCode(b, "DO")}${generator.INDENT}time.sleep(0.01)\n`;

  for (const b of ALL) {
    const hue = CATEGORIES.find((c) => c.blocks.includes(b))?.hue ?? 120;
    Blockly.Blocks[b.type] = { init() {
      this.jsonInit({
        message0: b[language],
        args0: b.args.map((a) => (a.options
          ? { type: "field_dropdown", name: a.name, options: a.options.map(([value, et, en]) => [language === "et" ? et : en, value]) }
          : { type: "input_value", name: a.name, check: "Number" })),
        inputsInline: true, colour: hue, tooltip: helpTexts.get(b.help) ?? "",
        ...(b.output ? { output: b.output } : statement),
      });
    } };
    generator.forBlock[b.type] = (made) => {
      const values = Object.fromEntries(b.args.map((a) => [a.name, a.options ? made.getFieldValue(a.name) : generator.valueToCode(made, a.name, Order.NONE) || String(a.value)]));
      const code = b.code(values);
      return b.output ? [code, code.includes(" == ") ? Order.RELATIONAL : Order.FUNCTION_CALL] : code + "\n";
    };
  }

  // Variables start from 0, so "change by" needs no type check.
  generator.forBlock.math_change = (b) => `${generator.getVariableName(b.getFieldValue("VAR"))} += ${generator.valueToCode(b, "DELTA", Order.NONE) || "0"}\n`;
  generator.INDENT = "    ";
  generator.addReservedWords("drone,Drone,Note,time");
  // Python allows letters such as õ in names; Blockly would write them as _C3_B5.
  Blockly.Names.prototype.safeName = (name) => {
    const safe = name.normalize("NFC").replace(/[^\p{L}\p{Nd}_]+/gu, "_") || "nimeta";
    return /^\p{Nd}/u.test(safe) ? "_" + safe : safe;
  };
}

export function makeCode(Blockly, workspace) {
  const body = Blockly.Python.workspaceToCode(workspace).replace(/^(\S+) = None$/gm, "$1 = 0").trim();
  return `from codrone_edu.drone import *\nimport time\n\n${body}\n\ndrone.close()\n`;
}

// Reads a saved program. Throws an error if the text is not a block program.
export function parseBlocks(content) {
  if (!content.trim()) return EMPTY;
  const state = JSON.parse(content);
  if (!Array.isArray(state?.blocks?.blocks) || !state.blocks.blocks.some((b) => b.type === "drone_start")) throw new Error("plokiprogrammi algust ei leitud");
  return state;
}
