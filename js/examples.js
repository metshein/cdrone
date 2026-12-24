// An example for each command and warnings where one is needed, for the page "Käsud".
// The examples go after "drone.pair()". tests/browser-tests.js checks that each one is valid Python and runs those
// that stay on the ground.

const fly = (...lines) => ["drone.takeoff()", ...lines, "drone.land()"].join("\n");
const lines = (...parts) => parts.join("\n");
const SAMPLES = "samples = [drone.get_color_data()[0:9] for i in range(20)]";
const LEARN = [
  "for name in [\"card A\", \"card B\"]:",
  "    print(name)",
  "    time.sleep(5)",
  "    samples = [drone.get_color_data()[0:9] for i in range(20)]",
  "    drone.new_color_data(name, samples, \"cards\")",
  "drone.load_color_data(\"cards\")",
];
const draw = (...parts) => lines("canvas = drone.controller_create_canvas()", ...parts, "drone.controller_draw_canvas(canvas)");

const EXAMPLES = {
  pair: "drone = Drone()\ndrone.pair()",
  close: "drone.close()",
  connect: "drone = Drone()\ndrone.connect()",
  disconnect: "drone.disconnect()",
  isOpen: "if drone.isOpen():\n    print(\"OK\")",
  isConnected: "print(drone.isConnected())",
  get_battery: "if drone.get_battery() > 30:\n    drone.takeoff()\n    drone.land()",

  takeoff: "drone.takeoff()\ndrone.land()",
  land: "drone.takeoff()\ndrone.hover(2)\ndrone.land()",
  hover: fly("drone.hover(3)"),
  emergency_stop: "if drone.l2_pressed():\n    drone.emergency_stop()",
  stop_motors: "if drone.l2_pressed():\n    drone.stop_motors()",

  move_forward: fly("drone.move_forward(50)", "drone.move_forward(0.5, units=\"m\", speed=1)"),
  move_backward: fly("drone.move_backward(50, units=\"cm\", speed=1)"),
  move_left: fly("drone.move_left(50, units=\"cm\", speed=1)"),
  move_right: fly("drone.move_right(50, units=\"cm\", speed=1)"),
  move_upward: fly("drone.move_upward(30)"),
  move_downward: fly("drone.move_upward(30)", "drone.move_downward(30)"),
  move_distance: fly("drone.move_distance(0.5, 0.5, 0, 0.5)"),
  sendControlPosition: fly("drone.sendControlPosition(0.5, 0, 0, 0.5, 90, 45)", "time.sleep(3)"),

  turn_left: fly("drone.turn_left(90)"),
  turn_right: fly("drone.turn_right(90)"),
  turn_direction: fly("drone.turn_direction(-45)"),
  turn_degree: fly("drone.turn_left(90)", "drone.turn_degree(0)"),
  turn: fly("drone.turn(30, 2)", "drone.hover(1)"),

  go: fly("drone.go(\"forward\", 30, 1)"),
  set_pitch: fly("drone.set_pitch(30)", "drone.move(1)", "drone.reset_move_values()", "drone.hover(1)"),
  set_roll: fly("drone.set_roll(-30)", "drone.move(1)", "drone.reset_move_values()", "drone.hover(1)"),
  set_yaw: fly("drone.set_yaw(40)", "drone.move(1)", "drone.reset_move_values()", "drone.hover(1)"),
  set_throttle: fly("drone.set_throttle(30)", "drone.move(1)", "drone.reset_move_values()", "drone.hover(1)"),
  move: fly("drone.set_pitch(30)", "drone.set_yaw(20)", "drone.move(2)", "drone.reset_move_values()", "drone.hover(1)"),
  reset_move_values: "drone.set_pitch(30)\ndrone.reset_move_values()\nprint(drone.get_move_values())",
  get_move_values: "drone.set_roll(20)\nprint(drone.get_move_values())\ndrone.reset_move_values()",
  sendControl: fly("for i in range(20):", "    drone.sendControl(0, 30, 0, 0)", "    time.sleep(0.05)", "drone.hover(1)"),
  sendControlWhile: fly("drone.sendControlWhile(0, 30, 0, 0, 1000)", "drone.hover(1)"),

  send_absolute_position: fly("drone.send_absolute_position(0.5, 0, 0.8, 0.5, 0, 45)", "time.sleep(2)"),
  set_waypoint: fly("drone.set_waypoint()", "print(drone.waypoint_data)"),
  goto_waypoint: fly("drone.set_waypoint()", "drone.move_forward(50)", "drone.goto_waypoint(drone.waypoint_data[0], 0.5)"),
  reset_previous_land: lines(fly("drone.move_forward(50)"), "drone.reset_previous_land()", fly("print(drone.get_pos_x())")),

  flip: fly("if drone.get_battery() >= 50:", "    drone.flip(\"back\")", "    drone.hover(2)"),
  square: fly("drone.square(speed=40, seconds=1)", "drone.hover(1)"),
  triangle: fly("drone.triangle(speed=40, seconds=1)", "drone.hover(1)"),
  triangle_turn: fly("drone.triangle_turn(speed=40, seconds=1)", "drone.hover(1)"),
  circle: fly("drone.circle(speed=40, direction=-1)", "drone.hover(1)"),
  circle_turn: fly("drone.circle_turn(speed=30)", "drone.hover(1)"),
  spiral: fly("drone.move_upward(80)", "drone.spiral(speed=40, seconds=3)", "drone.hover(1)"),
  sway: fly("drone.sway(speed=30, seconds=1)", "drone.hover(1)"),

  get_front_range: "print(drone.get_front_range(\"cm\"))",
  get_bottom_range: fly("print(drone.get_bottom_range(\"cm\"))"),
  get_height: fly("print(drone.get_height(\"cm\"))"),
  detect_wall: fly("if drone.detect_wall(80):", "    drone.turn_left(90)"),
  avoid_wall: fly("drone.avoid_wall(timeout=5, distance=70)"),
  keep_distance: fly("drone.keep_distance(timeout=5, distance=60)"),

  get_pos_x: fly("drone.move_forward(50)", "print(drone.get_pos_x(\"cm\"))"),
  get_pos_y: fly("drone.move_left(50)", "print(drone.get_pos_y(\"cm\"))"),
  get_pos_z: fly("print(drone.get_pos_z(\"cm\"))"),
  get_position_data: "t, x, y, z = drone.get_position_data()\nprint(x, y, z)",
  get_angle_z: fly("drone.turn_left(90)", "print(drone.get_angle_z())"),
  reset_gyro: "drone.reset_gyro()\nprint(drone.get_angle_z())",

  get_pressure: "print(drone.get_pressure(\"kPa\"))",
  get_elevation: "print(drone.get_elevation(\"m\"))",
  get_drone_temperature: "print(drone.get_drone_temperature(\"C\"))",
  set_initial_pressure: lines("drone.set_initial_pressure()", fly("print(drone.height_from_pressure())")),
  height_from_pressure: lines("drone.set_initial_pressure()", fly("print(drone.height_from_pressure() / 10, \"cm\")")),

  get_front_color: "if drone.get_front_color() == \"red\":\n    drone.set_drone_LED(255, 0, 0, 255)",
  get_back_color: "print(drone.get_back_color())",
  get_colors: "front, back = drone.get_colors()\nprint(front, back)",
  new_color_data: lines(SAMPLES, "drone.new_color_data(\"card A\", samples, \"cards\")"),
  append_color_data: lines(SAMPLES, "drone.new_color_data(\"card A\", samples, \"cards\")", SAMPLES, "drone.append_color_data(\"card A\", samples, \"cards\")"),
  print_num_data: lines(SAMPLES, "drone.new_color_data(\"card A\", samples, \"cards\")", "print(drone.print_num_data(\"card A\", \"cards\"))"),
  load_color_data: lines(...LEARN),
  predict_colors: lines(...LEARN, "print(drone.predict_colors(drone.get_color_data()))"),
  detect_colors: lines(...LEARN, "print(drone.detect_colors(drone.get_color_data()))"),
  reset_classifier: "drone.reset_classifier()",

  set_drone_LED: "drone.set_drone_LED(0, 255, 0, 200)",
  set_drone_LED_mode: "drone.set_drone_LED_mode(0, 0, 255, \"blink\", 5)\ntime.sleep(3)",
  drone_LED_off: "drone.set_drone_LED(255, 0, 0, 255)\ntime.sleep(1)\ndrone.drone_LED_off()",
  set_controller_LED: "drone.set_controller_LED(255, 0, 0, 255)",
  set_controller_LED_mode: "drone.set_controller_LED_mode(0, 255, 0, \"rainbow\", 5)\ntime.sleep(3)",
  controller_LED_off: "drone.set_controller_LED(255, 0, 0, 255)\ntime.sleep(1)\ndrone.controller_LED_off()",

  drone_buzzer: "drone.drone_buzzer(Note.C5, 500)",
  controller_buzzer: "drone.controller_buzzer(440, 500)",
  start_drone_buzzer: "drone.start_drone_buzzer(Note.A4)\ntime.sleep(1)\ndrone.stop_drone_buzzer()",
  stop_drone_buzzer: "drone.start_drone_buzzer(Note.A4)\ntime.sleep(1)\ndrone.stop_drone_buzzer()",
  start_controller_buzzer: "drone.start_controller_buzzer(Note.A4)\ntime.sleep(1)\ndrone.stop_controller_buzzer()",
  stop_controller_buzzer: "drone.start_controller_buzzer(Note.A4)\ntime.sleep(1)\ndrone.stop_controller_buzzer()",
  drone_buzzer_sequence: "drone.drone_buzzer_sequence(\"success\")",
  controller_buzzer_sequence: "drone.controller_buzzer_sequence(\"warning\")",
  ping: "drone.ping(0, 0, 255)",
  sendVibrator: "drone.sendVibrator(200, 100, 1000)",

  controller_create_canvas: draw("drone.controller_draw_string(10, 10, \"Tere!\", canvas)"),
  controller_draw_canvas: draw("drone.controller_draw_string(10, 10, \"Tere!\", canvas)"),
  controller_clear_screen: "drone.controller_clear_screen()",
  controller_draw_point: draw("drone.controller_draw_point(60, 30, canvas)"),
  controller_draw_line: draw("drone.controller_draw_line(5, 5, 100, 40, canvas)"),
  controller_draw_rectangle: draw("drone.controller_draw_rectangle(5, 5, 50, 30, canvas)"),
  controller_draw_square: draw("drone.controller_draw_square(5, 5, 30, canvas, fill_in=\"black\")"),
  controller_draw_polygon: draw("drone.controller_draw_polygon([(10, 10), (50, 10), (30, 40)], canvas)"),
  controller_draw_ellipse: draw("drone.controller_draw_ellipse([(10, 10), (70, 50)], canvas)"),
  controller_draw_arc: draw("drone.controller_draw_arc([(10, 10), (70, 50)], 0, 180, canvas)"),
  controller_draw_chord: draw("drone.controller_draw_chord([(10, 10), (70, 50)], 0, 180, canvas)"),
  controller_draw_string: draw("drone.controller_draw_string(10, 30, \"Tere!\", canvas)"),
  controller_draw_string_align: draw("drone.controller_draw_string_align(0, 127, 30, \"Tere!\", canvas, alignment=\"center\")"),
  controller_draw_image: "canvas = drone.controller_create_canvas()\ndrone.controller_draw_square(5, 5, 30, canvas)\ndrone.controller_draw_image(list(canvas.getdata()))",

  speed_change: "drone.speed_change(2)\nprint(drone.get_control_speed())",
  set_trim: "drone.set_trim(0, 5)\ntime.sleep(1)\nprint(drone.get_trim())",
  reset_trim: "drone.reset_trim()",
  control_change: "drone.control_change(ModeControlFlight.Position)",
  headless_change: "drone.headless_change(Headless.Normal)",
  get_flight_state: "if drone.get_flight_state() is ModeFlight.Ready:\n    print(\"Ready\")",
  get_flight_time: "print(drone.get_flight_time() // 60, \"min\")",
  get_error_data: "drone.get_error_data()",

  set_motor_speed: "drone.set_motor_speed(front_left=100)\ntime.sleep(1)\ndrone.set_motor_speed()",
  convert_meter: "print(drone.convert_meter(1.5, \"cm\"))",
  convert_millimeter: "print(drone.convert_millimeter(250, \"cm\"))",
};

const same = (names, warning) => Object.fromEntries(names.split(" ").map((name) => [name, warning]));
const WARNINGS = {
  takeoff: ["Vaata enne, et drooni ümber ja kohal oleks vaba ruumi.", "First check that there is free space around and above the drone."],
  land: ["Vaata, et drooni all oleks tasane põrand.", "Make sure that there is a flat floor below the drone."],
  ...same("emergency_stop stop_motors", ["Kasuta ainult ohu korral. Tavaliselt maandu käsuga land().", "Use it only in danger. Normally land with land()."]),
  sendControlPosition: ["Järgmine käsk algab kohe. Lisa time.sleep(), et droon jõuaks kohale.", "The next command starts at once. Add time.sleep() so that the drone can get there."],
  ...same("set_pitch set_roll set_yaw set_throttle", ["Väärtus jääb kehtima ka järgmisteks liikumisteks. Nulli see käsuga reset_move_values().", "The value stays set for the next movements too. Clear it with reset_move_values()."]),
  ...same("move sendControl sendControlWhile turn", ["Droon võib pärast käsku edasi libiseda. Lisa hover(1).", "The drone may keep gliding after the command. Add hover(1)."]),
  ...same("move_forward move_backward move_left move_right move_upward move_downward move_distance go", ["Droon ei peatu ise takistuse ees.", "The drone does not stop for obstacles by itself."]),
  ...same("goto_waypoint send_absolute_position", ["Droon lendab otse ega väldi takistusi.", "The drone flies straight and does not avoid obstacles."]),
  flip: ["Hoia inimesed eemal ja vaata, et drooni kohal ja all oleks vaba ruumi.", "Keep people away and make sure there is free space above and below the drone."],
  ...same("square triangle triangle_turn circle circle_turn sway", ["Droon ei väldi takistusi. Proovi esimest korda väikese kiirusega.", "The drone does not avoid obstacles. Start with a low speed."]),
  spiral: ["Droon laskub kogu aeg. Liiga madalalt alustades puudutab see põrandat.", "The drone descends all the time. If it starts too low, it touches the floor."],
  ...same("get_front_range detect_wall avoid_wall keep_distance", ["Andur näeb ainult otse ette ja kuni 1,5 meetri kaugusele.", "The sensor sees only straight ahead and up to 1.5 metres."]),
  ...same("get_front_color get_back_color get_colors get_color_data predict_colors detect_colors", ["Töötab ainult siis, kui droon seisab maas.", "Works only when the drone stands on the ground."]),
  append_color_data: ["Värv peab andmekogus juba olemas olema. Loo see käsuga new_color_data().", "The colour must already be in the data set. Create it with new_color_data()."],
  reset_gyro: ["Ära kasuta seda õhus ja ära liiguta drooni samal ajal.", "Do not use it in the air and do not move the drone meanwhile."],
  start_drone_buzzer: ["Heli ei lõpe ise. Lõpeta see käsuga stop_drone_buzzer().", "The sound does not end by itself. End it with stop_drone_buzzer()."],
  start_controller_buzzer: ["Heli ei lõpe ise. Lõpeta see käsuga stop_controller_buzzer().", "The sound does not end by itself. End it with stop_controller_buzzer()."],
  ...same("controller_draw_canvas controller_draw_image", ["Ära joonista lennu ajal, sest järgmised käsud peavad ootama.", "Do not draw during a flight, because the next commands have to wait."]),
  speed_change: ["Tase 3 on siseruumis raske juhtida.", "Level 3 is hard to control indoors."],
  set_trim: ["Muuda arve vähehaaval, suur parandus paneb drooni ise liikuma.", "Change the numbers little by little, a large correction makes the drone move by itself."],
  control_change: ["Attitude puhul triivib droon ja seda peab ise kogu aeg juhtima.", "With Attitude the drone drifts and has to be steered all the time."],
  headless_change: ["Pane lõpuks tagasi Headless.Normal, muidu on suunad järgmises programmis teised.", "Set it back to Headless.Normal in the end, otherwise the directions are different in the next program."],
  set_motor_speed: ["Võta enne propellerid ära ja hoia käed eemal. Ära kasuta õhus.", "Remove the propellers first and keep your hands away. Do not use it in the air."],
};
const BUTTON_WARNING = ["Vastus kehtib ainult küsimise hetkel. Nupu ootamiseks küsi seda tsüklis.", "The answer is only about this moment. To wait for a button, ask in a loop."];

const isButton = (name) => name.endsWith("_pressed");

// The example of a command, or null for the old names.
export function exampleOf(name) {
  if (EXAMPLES[name]) return EXAMPLES[name];
  if (isButton(name)) return `if drone.${name}():\n    print("OK")`;
  return name.startsWith("get_") ? `print(drone.${name}())` : null;
}

// [Estonian, English] or undefined.
export const warningOf = (name) => WARNINGS[name] ?? (isButton(name) ? BUTTON_WARNING : undefined);
export const NAMES = [...Object.keys(EXAMPLES), ...Object.keys(WARNINGS)]; // for the test
