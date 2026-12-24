// The help page: the project, the drone, how to connect, fly safely and solve problems and the contact.
// The commands have their own page, see docs-panel.js.
// The facts about the drone and the controller come from Robolink's CoDrone EDU manual 3.2 and help centre
// (help.robolink.com, read in December 2026), in our own words.
const EMAIL = "metshein@gmail.com";
const $ = (id) => document.getElementById(id);

// Each part of a topic is [tag, Estonian, English]. Lists have an array of lines in both languages.
// A "dl" has pairs of a name and its explanation.
const TOPICS = [
  {
    id: "abi-projekt",
    title: ["Mis leht see on?", "What is this page?"],
    parts: [
      ["p", "CoDrone EDU labor on leht, kus saad programmeerida CoDrone EDU drooni otse brauseris. Midagi ei ole vaja paigaldada ega kasutajat teha.",
        "CoDrone EDU labor is a page for programming a CoDrone EDU drone in the browser. There is nothing to install and no account to make."],
      ["ul", [
        "Algaja saab lohistada kokku plokke, edasijõudnu kirjutada Pythonit.",
        "Plokkidest tehtud Pythoni koodi näeb kohe kõrval. Nii on lihtne ühelt teisele üle minna.",
        "Programmi saab proovida simulaatoris, ka siis, kui drooni ei ole.",
        "Abi ja plokid on eesti ja inglise keeles.",
      ], [
        "Beginners can drag blocks together, others can write Python.",
        "The Python code made from the blocks is shown next to them, so it is easy to move from one to the other.",
        "Programs can be tried in the simulator, even without a drone.",
        "The help and the blocks are in Estonian and English.",
      ]],
      ["p", "Leht on mõeldud õpilastele, õpetajatele ja kõigile, kes tahavad drooniga programmeerimist õppida. Drooni CoDrone EDU teeb firma Robolink. See ei ole Robolinki ametlik leht.",
        "The page is for students, teachers and everybody who wants to learn programming with a drone. The CoDrone EDU drone is made by Robolink. This is not an official Robolink page."],
    ],
  },
  {
    id: "abi-droon",
    title: ["Tutvu drooniga", "Meet the drone"],
    parts: [
      ["p", "CoDrone EDU on väike õppedroon siseruumi jaoks. Pult ühendatakse arvutiga kaabli abil ja pult saadab käsud droonile raadio teel.",
        "CoDrone EDU is a small indoor drone for learning. The controller is connected to the computer with a cable and sends the commands to the drone by radio."],
      ["h4", "Drooni osad", "Parts of the drone"],
      ["dl", [
        ["Eesmine kaugusandur", "Mõõdab kaugust ees oleva esemeni, kuni 1,5 meetrit."],
        ["Alumine kaugusandur", "Mõõdab kõrgust põrandast, kuni 1,5 meetrit."],
        ["Põrandakaamera", "Jälgib põrandat ja aitab droonil aru saada, kuhu see on liikunud."],
        ["Kaks värviandurit", "Näevad drooni all oleva pinna värvi. Töötavad ainult siis, kui droon on maas."],
        ["Tuli", "Näitab drooni olekut. Värvi saad programmis ise valida."],
        ["Neli propellerit ja raam", "Raam kaitseb propellereid ja ka sind. Punased propellerid on tavaliselt ees."],
      ], [
        ["Front range sensor", "Measures the distance to an object in front, up to 1.5 metres."],
        ["Bottom range sensor", "Measures the height above the floor, up to 1.5 metres."],
        ["Optical flow sensor", "Looks at the floor and helps the drone to know where it has moved."],
        ["Two color sensors", "See the colour of the surface under the drone. They work only when the drone is on the ground."],
        ["Light", "Shows the state of the drone. A program can choose its colour."],
        ["Four propellers and the frame", "The frame protects the propellers and you too. The red propellers are usually at the front."],
      ]],
      ["h4", "Puldi nupud, kui lendad ilma programmita", "Controller buttons when you fly without a program"],
      ["dl", [
        ["Toitenupp", "Vahetab lendamise ja LINK-i vahel, kui pult on arvutiga ühendatud. LINK on programmeerimiseks."],
        ["L1", "Hoia 3 sekundit, et õhku tõusta või maanduda. Lühike vajutus muudab kiirust."],
        ["Vasak juhtkang", "Üles, alla ja pööramine."],
        ["Parem juhtkang", "Edasi, tagasi, vasakule ja paremale."],
        ["Nooleklahvid", "Parandavad triivimist."],
        ["P", "Hoia all, et siduda pult uue drooniga."],
      ], [
        ["Power button", "Switches between flying and LINK when the controller is connected to a computer. LINK is for programming."],
        ["L1", "Hold for 3 seconds to take off or land. A short press changes the speed."],
        ["Left stick", "Up, down and turning."],
        ["Right stick", "Forward, backward, left and right."],
        ["Arrow buttons", "Correct drifting."],
        ["P", "Hold to pair the controller with a new drone."],
      ]],
    ],
  },
  {
    id: "abi-uhendamine",
    title: ["Ühendamine", "Connecting"],
    parts: [
      ["p", "Vaja on arvutit, CoDrone EDU pulti, Micro USB kaablit ja laetud akuga drooni. Telefon ja tahvelarvuti ei sobi.",
        "You need a computer, the CoDrone EDU controller, a Micro USB cable and a drone with a charged battery. Phones and tablets do not work."],
      ["ol", [
        "Ava see leht Chrome'is, Edge'is või uues Firefoxis. Vaja on vähemalt versiooni Chrome 137, Edge 137 või Firefox 153.",
        "Pane aku drooni, väike sakk allpool. Droon lülitub kohe sisse.",
        "Ühenda pult USB-kaabliga arvutiga. Pult lülitub sisse ja ekraanil peab olema LINK. Kui ei ole, vajuta korraks puldi toitenuppu.",
        "Vajuta „Ühenda pult“ ja vali loendist pult.",
        "Kui avalehe droon läheb värviliseks ja selle kõrvale ilmuvad numbrid, on kõik valmis.",
      ], [
        "Open this page in Chrome, Edge or a new Firefox. You need at least Chrome 137, Edge 137 or Firefox 153.",
        "Put the battery into the drone, with the small tab facing down. The drone switches on at once.",
        "Connect the controller to the computer with the USB cable. It switches on and must show LINK. If it does not, press the controller's power button once.",
        "Press “Ühenda pult” (connect) and choose the controller from the list.",
        "When the drone on the front page turns colourful and numbers appear next to it, everything is ready.",
      ]],
    ],
  },
  {
    id: "abi-esimene-lend",
    title: ["Esimene lend", "First flight"],
    parts: [
      ["p", "Proovi programmi alati enne simulaatoris. Selleks ei ole drooni ega pulti vaja.",
        "Always try a program in the simulator first. You need neither the drone nor the controller for that."],
      ["ol", [
        "Vali avalehel „Alusta plokkidega“ või „Alusta Pythoniga“.",
        "Pane kokku lühike programm: tõuse õhku, hõlju 2 sekundit, maandu.",
        "Vajuta „Proovi simulaatoris“ ja vaata lendu vahekaardil „Lend“.",
        "Pane droon tasasele põrandale, esiosa sinust eemale, ja astu eemale.",
        "Ühenda pult ja vajuta „Käivita“. Hoia käsi nupu „Maandu“ lähedal.",
      ], [
        "On the front page choose “Alusta plokkidega” (blocks) or “Alusta Pythoniga” (Python).",
        "Make a short program: take off, hover for 2 seconds, land.",
        "Press “Proovi simulaatoris” (try in the simulator) and watch the flight in the “Lend” tab.",
        "Put the drone on a flat floor with its front facing away from you and step back.",
        "Connect the controller and press “Käivita” (run). Keep your hand near “Maandu” (land).",
      ]],
      ["p", "Plokkidest tehtud Pythoni koodi näed vahekaardil „Pythoni kood“.",
        "The “Pythoni kood” tab shows the Python code made from the blocks."],
    ],
  },
  {
    id: "abi-ohutus",
    title: ["Ohutus", "Safety"],
    parts: [
      ["ul", [
        "Lenda ainult siseruumis. Droon ei pea tuulele vastu.",
        "Vali vaba ala ja pane õrnad esemed ära. Ära lenda inimeste kohal.",
        "Hoia käed ja juuksed propelleritest eemal.",
        "Lenda madalamal kui 3 meetrit ja hoia droon kogu aeg silma all.",
        "Tee puldi antenn pikaks ja suuna drooni poole.",
        "Ära kasuta ega lae paisunud või vigastatud akut. Ära jäta akut järelevalveta laadima.",
      ], [
        "Fly only indoors. The drone cannot withstand wind.",
        "Choose an open area and put fragile things away. Do not fly over people.",
        "Keep hands and hair away from the propellers.",
        "Fly lower than 3 metres and keep the drone in sight all the time.",
        "Extend the controller's antenna and point it at the drone.",
        "Do not use or charge a swollen or damaged battery. Do not leave a battery charging unattended.",
      ]],
      ["h4", "Maandu või Stop?", "Land or Stop?"],
      ["p", "„Maandu“ katkestab programmi ja droon laskub põrandale. Kasuta seda peaaegu alati. „Stop“ seiskab mootorid kohe ja droon kukub. Kasuta seda ainult siis, kui keegi võib viga saada.",
        "“Maandu” (land) ends the program and the drone comes down to the floor. Use it almost always. “Stop” cuts the motors at once and the drone falls. Use it only when somebody could get hurt."],
      ["h4", "Kui leht ei vasta või kaabel tuleb lahti", "If the page does not respond or the cable comes loose"],
      ["p", "Hoia puldil L1 all ja tõmba vasak juhtkang alla. Mootorid seiskuvad ja droon kukub. Harjuta see liigutus enne esimest lendu selgeks.",
        "Hold L1 on the controller and pull the left stick down. The motors stop and the drone falls. Learn this movement before the first flight."],
      ["p", "Kui vahetad programmi ajal brauseri vahelehte, katkeb programm ja leht saadab droonile maandumiskäsu.",
        "If you switch to another browser tab during a program, the program ends and the page tells the drone to land."],
    ],
  },
  {
    id: "abi-mured",
    title: ["Kui midagi ei tööta", "If something does not work"],
    parts: [
      ["h4", "Pulti ei ole loendis", "The controller is not in the list"],
      ["p", "Proovi teist USB-kaablit, sest mõni kaabel ainult laeb. Proovi ka arvuti teist USB-pesa.",
        "Try another USB cable, because some cables only charge. Try another USB port of the computer too."],
      ["h4", "Puldi ekraanile ei tule LINK", "The controller does not show LINK"],
      ["p", "LINK tuleb ainult siis, kui pult on andmekaabliga arvutis, mitte seinalaadijas. Vajuta korraks puldi toitenuppu. Maci arvutis luba tarviku ühendamine, kui arvuti seda küsib. Kui pult lülitub kaablit liigutades välja, on USB-pesa lahti ja vaja on parandust.",
        "LINK appears only when the controller is connected to a computer with a data cable, not to a wall charger. Press the controller's power button once. On a Mac allow the accessory to connect if the computer asks. If the controller switches off when you move the cable, its USB port is loose and needs repair."],
      ["h4", "Leht ütleb, et pordi avamine ebaõnnestus", "The page says that the port could not be opened"],
      ["p", "Pulti kasutab mõni teine leht või programm. Sulge see ja proovi uuesti.",
        "Another page or program is using the controller. Close it and try again."],
      ["h4", "Pult on ühendatud, aga droon jääb halliks", "The controller is connected, but the drone stays grey"],
      ["p", "Vaata, et droonil oleks aku sees ja puldi ekraanil oleks LINK. Kui drooni tuli vilgub punaselt, on aku tühi või ei ole droon selle puldiga seotud.",
        "Check that the drone has its battery in and the controller shows LINK. If the drone's light flashes red, the battery is low or the drone is not paired with this controller."],
      ["h4", "Kuidas siduda droon puldiga?", "How to pair the drone with the controller?"],
      ["p", "Uus droon ja pult on juba seotud. Uuesti on seda vaja teha ainult siis, kui vahetad pulti või drooni.",
        "A new drone and controller are already paired. You need to do it again only when you change one of them."],
      ["ol", [
        "Vii teised droonid vähemalt meetri kaugusele.",
        "Pane aku drooni ja hoia drooni all olevat sidumisnuppu, kuni tuli vilgub kollaselt.",
        "Lülita pult sisse. Kui ekraanil on LINK, vajuta korraks toitenuppu.",
        "Hoia puldil nuppu P vähemalt 3 sekundit, kuni kuuled heli. Tuled jäävad püsivalt põlema.",
        "Kontrolliks vajuta mõned korrad R1: drooni ja puldi tuli peavad koos värvi vahetama.",
      ], [
        "Take other drones at least a metre away.",
        "Put the battery into the drone and hold the pairing button under the drone until the light flashes yellow.",
        "Switch the controller on. If it shows LINK, press the power button once.",
        "Hold P on the controller for at least 3 seconds, until you hear a chime. The lights stay on.",
        "To check, press R1 a few times: the lights of the drone and the controller must change colour together.",
      ]],
      ["h4", "Firefoxis ei saa pulti ühendada", "Firefox does not let me connect"],
      ["p", "Mõnes arvutis on see Firefoxis välja lülitatud. Lihtsaim on kasutada Chrome'i või Edge'i. Firefoxis ava about:config, otsi dom.webserial.enabled, muuda väärtuseks true ja värskenda lehte. Kooli arvutis võib see olla lukustatud.",
        "On some computers this is switched off in Firefox. The easiest way is to use Chrome or Edge. In Firefox open about:config, find dom.webserial.enabled, change it to true and reload the page. On a school computer it may be locked."],
      ["h4", "Programm annab vea", "The program gives an error"],
      ["p", "Konsoolis on kirjas rea number ja vea nimi. Vaata sellel real ja eelmisel real sulud, jutumärgid, taane ja käsu nimi üle. Lehel „Käsud“ on iga käsu kohta näide.",
        "The console shows the line number and the name of the error. Check the brackets, quotation marks, indentation and the name of the command on that line and the one before. The page “Käsud” (commands) has an example of every command."],
      ["h4", "Programm ei lõpe või droon ei kuula", "The program does not end or the drone does not obey"],
      ["p", "Vajuta „Maandu“. See katkestab programmi ka siis, kui see on lõputus tsüklis.",
        "Press “Maandu” (land). It ends the program even in an endless loop."],
      ["h4", "Python ei lae", "Python does not load"],
      ["p", "Kontrolli internetiühendust ja värskenda lehte. Kooli võrk peab lubama aadresse cdn.jsdelivr.net, pypi.org ja files.pythonhosted.org.",
        "Check the internet connection and reload the page. The school network must allow cdn.jsdelivr.net, pypi.org and files.pythonhosted.org."],
      ["h4", "Propellerid pöörlevad, aga droon ei tõuse", "The propellers spin, but the drone does not take off"],
      ["ul", [
        "Pane drooni täis aku.",
        "Eemalda propellerite alt juuksed ja prügi.",
        "Vaata, et propellerid oleksid õigel kohal.",
        "Puhu propellerile. Kui mootor vibab või jääb kohe seisma, vajab see vahetamist.",
      ], [
        "Put a full battery into the drone.",
        "Remove hair and dirt from under the propellers.",
        "Check that the propellers are in the right places.",
        "Blow on a propeller. If the motor wobbles or stops at once, it has to be replaced.",
      ]],
      ["h4", "Droon vilgub punaselt, roheliselt ja siniselt ega tõuse", "The drone flashes red, green and blue and does not take off"],
      ["p", "Alumine kaugusandur ei näe põrandat. Võta aku välja ja pane tagasi, puhasta andur ettevaatlikult tolmust ja proovi teise põranda peal. Ära puuduta andurit sõrmedega.",
        "The bottom range sensor cannot see the floor. Take the battery out and put it back, carefully clean dust off the sensor and try another floor. Do not touch the sensor with your fingers."],
      ["h4", "Drooni tuli tuikab helesiniselt", "The drone pulses light blue"],
      ["p", "Drooni tarkvara uuendus jäi pooleli. Tee uuendus Robolinki lehel uuesti: võta enne drooni aku välja ja ära eemalda kaablit, kuni uuendus on valmis.",
        "An update of the drone's firmware was interrupted. Run the update on Robolink's page again: take the drone's battery out first and do not unplug the cable until the update is done."],
      ["a", "Robolinki uuendamise juhend (inglise keeles)", "Robolink's update guide", "https://robolink.com/codrone-edu-firmware"],
      ["h4", "Droon triivib", "The drone drifts"],
      ["ol", [
        "Lenda valges ruumis tasase mustrilise põranda kohal. Tume vaip, läikiv pind ja paralleelsed triibud segavad andureid.",
        "Eemalda propellerite alt juuksed ja prügi.",
        "Nulli güroskoop: pane droon tasasele pinnale ja vajuta drooni peal olevat nuppu kiiresti 4 korda. Kui heli ei tule, lülita droon välja ja uuesti sisse ning proovi uuesti.",
        "Kui sellest ei piisa, lülita pult LINK-ist välja, lenda puldiga ja vajuta nooleklahvi, mis on triivimisele vastupidises suunas. Programmis saab sama teha käsuga set_trim().",
      ], [
        "Fly in a well lit room above a flat floor with a pattern. Dark carpets, shiny surfaces and parallel stripes confuse the sensors.",
        "Remove hair and dirt from under the propellers.",
        "Reset the gyroscope: put the drone on a flat surface and quickly press the button on top of it 4 times. If there is no chime, switch the drone off and on and try again.",
        "If that is not enough, leave LINK, fly with the controller and press the arrow opposite to the drift. A program can do the same with set_trim().",
      ]],
      ["h4", "Sama programm lendab iga kord veidi erinevalt", "The same program flies a little differently each time"],
      ["p", "See on tavaline. Kasuta täis akut ja mustrilist põrandat, lenda madalamal kui 2 meetrit ja pane käskude vahele lühike paus, näiteks hover(1).",
        "This is normal. Use a full battery and a floor with a pattern, fly lower than 2 metres and put a short pause between the commands, for example hover(1)."],
      ["h4", "Aku protsent hüppab", "The battery percentage jumps"],
      ["p", "Protsent sõltub koormusest ja langeb lennu ajal. Lase droonil enne vaatamist mõni sekund seista. Kui täis aku kestab ainult minuti või paar, vajab see vahetamist.",
        "The percentage depends on the load and drops during a flight. Let the drone rest for a few seconds before you look. If a full battery lasts only a minute or two, it has to be replaced."],
      ["h4", "Aku ei lae", "The battery does not charge"],
      ["p", "Kahe aku korraga laadimiseks peab laadija andma 5 volti ja 2 amprit. Ühenda kaabel lahti ja uuesti külge. Laadimise ajal põleb punane tuli.",
        "To charge two batteries at once the power source must give 5 volts and 2 amps. Unplug the cable and plug it in again. A red light is on while charging."],
      ["h4", "Droon läheb õhkutõusul ümber", "The drone tips over when taking off"],
      ["p", "Vaata, et propellerid oleksid terved ja õigel kohal. Propellereid on kahte liiki, F ja R, ning kõrvuti ei tohi olla kaht sama liiki. Õige paigutuse joonis on Robolinki juhendi leheküljel 18.",
        "Check that the propellers are whole and in the right places. There are two kinds, F and R, and two of the same kind must not be side by side. The drawing is on page 18 of Robolink's manual."],
      ["h4", "Teated puldi ekraanil", "Messages on the controller's screen"],
      ["dl", [
        ["DISCONNECTED", "Droon ei ole ühendatud. Vaata, et droon oleks sees ja lähedal ning antenn pikaks tõmmatud."],
        ["LOW BATTERY", "Vaheta puldi patareid või lae drooni aku."],
        ["MOTION CALIBRATING", "Droon seab ennast valmis. Pane see tasasele pinnale ja oota."],
        ["MOTION", "Muu selline teade: lülita droon välja ja sisse või nulli güroskoop."],
        ["RANGE GROUND", "Puhasta drooni alumine andur."],
        ["FLOW", "Lülita droon välja ja sisse ning kasuta mustrilist põrandat."],
        ["CHECK PROPELLERS, MOTOR", "Puhasta ja kontrolli propellereid ja mootoreid."],
        ["CANNOT FLIP", "Salto jaoks peab aku olema vähemalt 50%."],
      ], [
        ["DISCONNECTED", "The drone is not connected. Check that it is on and near and that the antenna is extended."],
        ["LOW BATTERY", "Change the controller's batteries or charge the drone's battery."],
        ["MOTION CALIBRATING", "The drone is getting ready. Put it on a flat surface and wait."],
        ["MOTION", "Another message like this: switch the drone off and on or reset the gyroscope."],
        ["RANGE GROUND", "Clean the sensor under the drone."],
        ["FLOW", "Switch the drone off and on and use a floor with a pattern."],
        ["CHECK PROPELLERS, MOTOR", "Clean and check the propellers and motors."],
        ["CANNOT FLIP", "A flip needs at least 50% battery."],
      ]],
      ["a", "Robolinki kasutusjuhend (inglise keeles)", "Robolink's user manual", "https://robolink.com/codrone-edu-manual"],
    ],
  },
  {
    id: "abi-programmid",
    title: ["Sinu programmid", "Your programs"],
    parts: [
      ["ul", [
        "Programmid salvestuvad ise, aga ainult selles brauseris ja selles arvutis.",
        "Kui arvutit kasutab mitu inimest sama kasutajaga, näevad nad üksteise programme.",
        "Brauseri andmete kustutamine kustutab ka programmid. Laadi olulised programmid alla.",
        "Allalaaditud faili saad avada teises arvutis nupuga „Ava fail arvutist“.",
        "Plokkidest saad teha Pythoni programmi, aga Pythonist plokke ei saa.",
      ], [
        "Programs are saved by themselves, but only in this browser on this computer.",
        "If several people use the computer with the same account, they see each other's programs.",
        "Clearing the browser's data deletes the programs too. Download the important ones.",
        "You can open a downloaded file on another computer with “Ava fail arvutist” (open a file).",
        "Blocks can be turned into a Python program, but Python cannot be turned into blocks.",
      ]],
    ],
  },
  {
    id: "abi-opetajale",
    title: ["Õpetajale", "For teachers"],
    parts: [
      ["h4", "Enne tundi", "Before the lesson"],
      ["ul", [
        "Lae akud täis. Laadija punane tuli kustub, kui aku on täis.",
        "Ava leht ühes kooli arvutis ja oota, kuni üleval on „Python valmis“. Nii tead, et kooli võrk lubab kõike vajalikku.",
        "Ühenda samas arvutis pult ja tee üks lühike lend.",
        "Vaata üle propellerid ja et nende all ei oleks juukseid ega prahti.",
        "Ära jäta drooni kauaks sisselülitatult seisma, see tühjendab aku.",
        "Märgi lennuala põrandale ja lepi kokku, kes vajutab „Maandu“.",
      ], [
        "Charge the batteries. The red light of the charger goes out when a battery is full.",
        "Open the page on one school computer and wait for “Python valmis” (Python ready). Then you know that the school network allows everything needed.",
        "Connect the controller to the same computer and make one short flight.",
        "Check the propellers and that there is no hair or dirt under them.",
        "Do not leave the drone switched on for long, it drains the battery.",
        "Mark the flying area on the floor and agree who presses “Maandu” (land).",
      ]],
      ["h4", "Kui klassis on mitu drooni", "With several drones in the class"],
      ["ul", [
        "Pane droonile ja selle puldile sama numbriga kleebis. Kleebised on drooniga kaasas.",
        "Kui pead droone uuesti siduma, tee seda ükshaaval.",
        "Avalehel on drooni lühike kood. Selle järgi näed, millise drooniga arvuti on ühendatud.",
        "Lase õpilastel programm enne simulaatoris läbi proovida ja lennata kordamööda.",
      ], [
        "Put stickers with the same number on a drone and its controller. The stickers come with the drone.",
        "If you have to pair drones again, do it one at a time.",
        "The front page shows a short code of the drone. It tells which drone the computer is connected to.",
        "Let the students try a program in the simulator first and fly in turns.",
      ]],
      ["p", "Õpilaste programme ei saadeta kuhugi, need jäävad brauserisse.",
        "The students' programs are not sent anywhere, they stay in the browser."],
    ],
  },
  {
    id: "abi-kontakt",
    title: ["Kuidas abi saada?", "How to get help?"],
    parts: [
      ["p", "Kui droon on õhus, vajuta kõigepealt „Maandu“. Siis proovi järjest:",
        "If the drone is in the air, press “Maandu” (land) first. Then try these in order:"],
      ["ol", [
        "Vaata, kas teema „Kui midagi ei tööta“ aitab.",
        "Võta kaabel ja drooni aku korraks välja, pane tagasi ja värskenda lehte.",
        "Käivita sama programm simulaatoris. Kui see seal töötab, on viga ühenduses või droonis. Kui ei tööta, on viga programmis.",
        "Proovi teist kaablit, teist brauserit või teist arvutit.",
        "Koolis küsi õpetajalt. Kui see ei aita, kirjuta meile.",
      ], [
        "See if the topic “If something does not work” helps.",
        "Unplug the cable and take out the drone's battery for a moment, put them back and reload the page.",
        "Run the same program in the simulator. If it works there, the fault is in the connection or the drone. If it does not, the fault is in the program.",
        "Try another cable, another browser or another computer.",
        "At school ask your teacher. If that does not help, write to us.",
      ]],
      ["h4", "Kontakt", "Contact"],
      ["p", "Kirjuta ka siis, kui sul on mõte, mida lehel paremaks teha. Vea korral lisa brauseri nimi, mida tegid, mis teade ilmus ja programm, mis ei töötanud. Õpilaste nimesid ega muid isikuandmeid ära saada.",
        "Write also if you have an idea for the page. If something is broken, add the name of the browser, what you did, what the message said and the program that did not work. Do not send names or other personal data of students."],
      ["a", EMAIL, EMAIL, `mailto:${EMAIL}`],
      ["p", "Kui droon või pult ise on katki, aitab Robolinki klienditugi.", "If the drone or the controller itself is broken, Robolink's support can help."],
      ["a", "Robolinki abikeskus (inglise keeles)", "Robolink help centre", "https://help.robolink.com/category/awfgtbygot-co-drone-edu"],
    ],
  },
];

function make(tag, text = "", properties = {}) {
  return Object.assign(document.createElement(tag), { textContent: text, ...properties });
}

function makePart([tag, et, en, address], language) {
  const content = language === "et" ? et : en;
  if (tag === "dl") {
    const list = make(tag);
    for (const [name, text] of content) list.append(make("dt", name), make("dd", text));
    return list;
  }
  if (Array.isArray(content)) {
    const list = make(tag);
    list.append(...content.map((line) => make("li", line)));
    return list;
  }
  if (tag !== "a") return make(tag, content);
  const outside = address.startsWith("https:") ? { target: "_blank", rel: "noopener" } : {};
  const line = make("p");
  line.append(make("a", content, { href: address, ...outside }));
  return line;
}

// Returns a function that shows the page in the given language.
export function setUpHelp() {
  return (language) => {
    const index = language === "et" ? 0 : 1;
    $("help").lang = language;
    $("help-title").textContent = ["Abi", "Help"][index];
    $("help-topics").replaceChildren(...TOPICS.map(({ id, title }) => make("a", title[index], { href: "#" + id })));
    $("help-text").replaceChildren(...TOPICS.map(({ id, title, parts }) => {
      const section = make("section", "", { id });
      section.append(make("h3", title[index]), ...parts.map((part) => makePart(part, language)));
      return section;
    }));
  };
}
