// Short beginner guide in Estonian and English; the complete reference is in reference.js. Written for this page from the behaviour of
// codrone-edu 2.11. tests/browser-tests.js checks that every command and argument exists.

export const DOCS = [
  {
    title: { et: "Alustamine", en: "Getting started" },
    text: {
      et: "Ühenda pult USB-kaabliga, lülita droon sisse ja vajuta „Ühenda pult“. Puldi ekraanil peab olema LINK. Iga programm algab ühendamisega ja lõpeb maandumisega. Nupuga „Proovi simulaatoris“ saad programmi enne lendamist ilma droonita läbi proovida.",
      en: "Connect the controller by USB, switch the drone on and press “Ühenda pult” (connect). The controller must show LINK. Every program starts by connecting and ends by landing. With “Proovi simulaatoris” (try in the simulator) you can test a program without a drone before flying.",
    },
    example: "from codrone_edu.drone import *\n\ndrone = Drone()\ndrone.pair()\n\ndrone.takeoff()\ndrone.hover(2)\ndrone.land()\n\ndrone.close()",
    items: [
      ["pair()", "Loob ühenduse drooniga.", "Connects to the drone."],
      ["close()", "Lõpetab ühenduse. Pane programmi lõppu.", "Ends the connection. Put it at the end of the program."],
      ["get_battery()", "Aku tase protsentides, 0 kuni 100.", "Battery level in percent, 0 to 100."],
    ],
  },
  {
    title: { et: "Lendamine", en: "Flying" },
    text: {
      et: "Järgmine käsk algab alles siis, kui eelmine on lõppenud.",
      en: "Each command finishes before the next one starts.",
    },
    items: [
      ["takeoff()", "Tõuseb õhku ja jääb hõljuma.", "Takes off and hovers."],
      ["land()", "Maandub sujuvalt.", "Lands gently."],
      ["hover(duration)", "Hõljub paigal antud arvu sekundeid.", "Hovers in place for the given number of seconds."],
      ["emergency_stop()", "Seiskab mootorid kohe. Õhus olev droon kukub!", "Stops the motors at once. A flying drone falls!"],
    ],
  },
  {
    title: { et: "Liikumine kauguse järgi", en: "Moving by distance" },
    text: {
      et: "Kaugus on positiivne arv. Ühik units on \"cm\", \"m\", \"in\" või \"ft\". Kiirus speed on meetrites sekundis, 0.5 kuni 2.",
      en: "The distance is a positive number. units is \"cm\", \"m\", \"in\" or \"ft\". speed is in metres per second, 0.5 to 2.",
    },
    example: "drone.move_forward(50)\ndrone.move_left(30, units=\"cm\", speed=0.5)",
    items: [
      ["move_forward(distance, units=\"cm\", speed=0.5)", "Liigub edasi.", "Moves forward."],
      ["move_backward(distance, units=\"cm\", speed=0.5)", "Liigub tagasi.", "Moves backward."],
      ["move_left(distance, units=\"cm\", speed=0.5)", "Liigub vasakule.", "Moves left."],
      ["move_right(distance, units=\"cm\", speed=0.5)", "Liigub paremale.", "Moves right."],
      ["turn_left(degree=90)", "Pöörab vasakule antud nurga võrra.", "Turns left by the given angle in degrees."],
      ["turn_right(degree=90)", "Pöörab paremale antud nurga võrra.", "Turns right by the given angle in degrees."],
    ],
  },
  {
    title: { et: "Liikumine võimsuse järgi", en: "Moving by power" },
    text: {
      et: "Määra võimsused (−100 kuni 100) ja käivita liikumine käsuga move. Väärtused jäävad kehtima, kuni neid muudad.",
      en: "Set the powers (−100 to 100) and start the movement with move. The values stay set until you change them.",
    },
    example: "drone.set_pitch(30)   # edasi / forward\ndrone.move(1)\ndrone.reset_move_values()\n\ndrone.go(\"forward\", 30, 1)",
    items: [
      ["go(direction, power=50, duration=1)", "Lendab ühes suunas. Suund on \"forward\", \"backward\", \"left\", \"right\", \"up\" või \"down\", võimsus 0 kuni 100, aeg sekundites.", "Flies in one direction: \"forward\", \"backward\", \"left\", \"right\", \"up\" or \"down\". Power is 0 to 100, duration is in seconds.", { power: "goPower" }],
      ["set_pitch(power)", "Edasi (+) või tagasi (−).", "Forward (+) or backward (−)."],
      ["set_roll(power)", "Paremale (+) või vasakule (−).", "Right (+) or left (−)."],
      ["set_yaw(power)", "Pöörab vasakule (+) või paremale (−).", "Turns left (+) or right (−)."],
      ["set_throttle(power)", "Üles (+) või alla (−).", "Up (+) or down (−)."],
      ["move(duration)", "Liigub määratud võimsustega antud arvu sekundeid.", "Moves with the set powers for the given number of seconds."],
      ["reset_move_values()", "Seab kõik võimsused nulli.", "Sets all powers to zero."],
      ["flip(direction=\"back\")", "Teeb salto: \"front\", \"back\", \"left\" või \"right\". Aku peab olema vähemalt 50% ja ümberringi palju ruumi.", "Does a flip: \"front\", \"back\", \"left\" or \"right\". Needs at least 50% battery and plenty of space.", { direction: "flipDirection" }],
    ],
  },
  {
    title: { et: "Andurid", en: "Sensors" },
    text: {
      et: "Käsk tagastab väärtuse. Salvesta see muutujasse või kasuta tingimuses.",
      en: "These commands return a value. Store it in a variable or use it in a condition.",
    },
    example: "if drone.detect_wall(50):\n    print(\"Sein! / Wall!\")\nprint(drone.get_front_range(\"cm\"))",
    items: [
      ["get_front_range(unit=\"cm\")", "Kaugus ees oleva esemeni. Ühik on \"cm\", \"mm\", \"m\" või \"in\".", "Distance to the object in front. The unit is \"cm\", \"mm\", \"m\" or \"in\"."],
      ["get_height(unit=\"cm\")", "Kõrgus pinnast drooni all. Uueneb ainult lennu ajal.", "Height above the surface below. Updates only while flying."],
      ["detect_wall(distance=50)", "True, kui ees on midagi lähemal kui antud arv sentimeetreid.", "True if something in front is closer than the given number of centimetres.", { distance: "distanceCm" }],
      ["get_pos_x(unit=\"cm\")", "Kui kaugel on droon stardikohast edasi (+) või tagasi (−).", "How far the drone is forward (+) or backward (−) from the start."],
      ["get_pos_y(unit=\"cm\")", "Kui kaugel on droon stardikohast vasakul (+) või paremal (−).", "How far the drone is to the left (+) or right (−) of the start."],
      ["get_angle_z()", "Pöördenurk kraadides, −180 kuni 180.", "Heading angle in degrees, −180 to 180."],
      ["get_drone_temperature(unit=\"C\")", "Drooni temperatuur: \"C\", \"F\" või \"K\".", "Drone temperature: \"C\", \"F\" or \"K\"."],
      ["get_front_color()", "Eesmise värvianduri nähtud värvi nimi inglise keeles.", "Name of the colour seen by the front colour sensor."],
      ["get_back_color()", "Tagumise värvianduri nähtud värvi nimi inglise keeles.", "Name of the colour seen by the back colour sensor."],
    ],
  },
  {
    title: { et: "Tuled ja helid", en: "Lights and sounds" },
    text: {
      et: "Värvi r, g ja b ning heledus on 0 kuni 255. Heli kestus on millisekundites.",
      en: "The colour values r, g, b and the brightness are 0 to 255. Sound duration is in milliseconds.",
    },
    example: "drone.set_drone_LED(0, 255, 0, 200)\ndrone.drone_buzzer(440, 500)\ndrone.controller_buzzer(Note.C5, 300)",
    items: [
      ["set_drone_LED(r, g, b, brightness)", "Drooni tule värv.", "Colour of the drone's light."],
      ["set_drone_LED_mode(r, g, b, mode, speed)", "Tule efekt: \"dimming\", \"fade_in\", \"fade_out\", \"blink\", \"double_blink\" või \"rainbow\", kiirus 1 kuni 10.", "Light effect: \"dimming\", \"fade_in\", \"fade_out\", \"blink\", \"double_blink\" or \"rainbow\", speed 1 to 10."],
      ["drone_LED_off()", "Kustutab drooni tule.", "Turns the drone's light off."],
      ["set_controller_LED(r, g, b, brightness)", "Puldi tule värv.", "Colour of the controller's light."],
      ["drone_buzzer(note, duration)", "Mängib droonil nooti. Noot on sagedus hertsides või näiteks Note.C5.", "Plays a note on the drone. The note is a frequency in hertz or, for example, Note.C5."],
      ["controller_buzzer(note, duration)", "Mängib nooti puldil.", "Plays a note on the controller."],
    ],
  },
  {
    title: { et: "Puldi nupud ja juhtkangid", en: "Controller buttons and joysticks" },
    text: {
      et: "Nupu käsk tagastab True, kui nuppu hoitakse all. Juhtkangi väärtus on −100 kuni 100, keskel 0.",
      en: "A button command returns True while the button is held. A joystick value is −100 to 100, with 0 in the middle.",
    },
    example: "while not drone.s_pressed():\n    print(drone.get_right_joystick_y())\n    time.sleep(0.1)",
    items: [
      ["l1_pressed()", "Nupp L1. Samamoodi l2_pressed, r1_pressed ja r2_pressed.", "Button L1. Also l2_pressed, r1_pressed and r2_pressed."],
      ["s_pressed()", "Nupp S. Samamoodi h_pressed ja p_pressed.", "Button S. Also h_pressed and p_pressed."],
      ["up_arrow_pressed()", "Nool üles. Samamoodi down_arrow_pressed, left_arrow_pressed ja right_arrow_pressed.", "Up arrow. Also down_arrow_pressed, left_arrow_pressed and right_arrow_pressed."],
      ["get_left_joystick_x()", "Vasak juhtkang, vasakule ja paremale.", "Left joystick, left and right."],
      ["get_left_joystick_y()", "Vasak juhtkang, üles ja alla.", "Left joystick, up and down."],
      ["get_right_joystick_x()", "Parem juhtkang, vasakule ja paremale.", "Right joystick, left and right."],
      ["get_right_joystick_y()", "Parem juhtkang, üles ja alla.", "Right joystick, up and down."],
    ],
  },
  {
    title: { et: "Ohutus", en: "Safety" },
    text: {
      et: "Nupp „Maandu“ katkestab programmi ja maandab drooni. „Stop“ seiskab mootorid ja droon kukub, kasuta seda ainult ohu korral. Kui leht ei vasta, hoia puldil L1 all ja tõmba vasak juhtkang alla.",
      en: "“Maandu” (land) ends the program and lands the drone. “Stop” cuts the motors and the drone falls, so use it only in danger. If the page does not respond, hold L1 on the controller and pull the left stick down.",
    },
    items: [],
  },
];
