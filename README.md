# CoDrone EDU labor (cdrone)

A web page for programming a CoDrone EDU drone in Python. The controller is connected
to the user's computer by USB. The page consists of static files only.

**Not yet tested with a real controller or drone.** Only the simulated controller has been used.

## Requirements

- Chrome or Edge 137+, or Firefox 153+, on a computer. Safari is not supported.
  Firefox turns Web Serial off by default on computers that have a Firefox policy, for example from
  ID card software. The page then explains how to turn on `dom.webserial.enabled` in `about:config`.
- HTTPS or `localhost`. Browsers do not allow USB access from plain HTTP addresses.
- Internet access to `cdn.jsdelivr.net`, `pypi.org` and `files.pythonhosted.org`.

## Run locally

    npm start

Open http://localhost:8080/. The button "Proovi simulaatoris" runs the program with a simulated drone, also when
no controller is connected or the browser has no Web Serial. The flight is shown in the "Lend" tab, the rest of the
page stays the same. With http://localhost:8080/?sim the whole page is a
simulator; the automated tests use it.

## Tests

    npm test              # packets, controller link, movement of the simulated drone
    npm run test:browser  # whole page in headless Chrome and Firefox, needs internet

## Publish

Copy `index.html`, `style.css`, `img/`, `js/` and `py/` to a folder on the web server, for example `/cdrone/`.
The server must send `.js` files as `text/javascript`.

## How it works

- `js/link.js` owns the serial port and the Land and Stop sequences on the page itself.
- `js/runner.js` runs Python in a Web Worker inside a sandboxed iframe. Land and Stop remove
  the worker, so they work during an infinite loop. The sandbox keeps user code away from the
  website's cookies and logged-in sessions.
- `js/app.js` connects a program to one drone at a time, the real or the simulated one. Land and Stop always
  reach the real drone too. A simulation does not start while the real drone is in the air.
- The front page, the editor, the commands and the help are views of `index.html` (`#avaleht`, `#programm`, `#kasud` and `#abi`), so that the connection and
  Python stay loaded. After a reload the page connects again by itself, if the same tab was connected.
- `js/callout.js` shows short texts about the parts of the drone on the front page, one at a time.
- `js/drone-view.js` draws the drone of the front page. It is grey until the drone answers. Nothing is drawn while a
  program runs or the drone is in the air. A slow computer gets a still picture.
- `js/theme.js` switches between the light and dark look. The colours are variables at the top of `style.css`.
- `py/shim.py` replaces the library's serial port, receive thread and sleep in memory.
- `js/files.js` keeps the programs in the browser (localStorage), `js/file-bar.js` is the file panel.
- `js/docs.js` is the beginner guide and `js/reference.js` the complete command reference, both in
  Estonian and English. `js/docs-panel.js` shows and searches them,
  in the side panel. `js/examples.js` has examples and warnings.
- `js/commands-page.js` is the page "Käsud" with all blocks (`#kasud-plokid`) and all Python commands (`#kasud-python`).
  `js/block-list.js` draws the list of blocks, also for the side panel. `js/block-docs.js` explains the blocks. A new block in `js/blocks.js` needs a text there.
- `js/help.js` is the help page (`#abi`): the project, the drone, connecting, safety, problems and the contact address.
- `js/blocks.js` has the drone blocks and the Python code they make. `js/blocks-editor.js` shows them with
  [Blockly](https://github.com/RaspberryPiFoundation/blockly) (Apache 2.0), downloaded from jsDelivr only
  when a block program is opened. Block programs are JSON files ending in `.plokid`.
- `js/simulator.js` is the simulated controller. It turns packets into calls of `js/flight-model.js`,
  which calculates the movement and the sensor values and knows nothing about drawing.
- `js/flight-view.js` draws the simulated flight in the "Lend" tab, never a real flight. `js/drone-model.js` is
  our own drawing of the CoDrone EDU, made from photos and used on the front page too. It contains no files from Robolink. [Three.js](https://github.com/mrdoob/three.js)
  0.185.1 (MIT) is downloaded from jsDelivr when the front page or the tab is first opened. Its addresses and checksums are in the
  import map of `index.html`; change all of them together. 0.185 is the last version with minified files.
  If the 3D view fails, programs still run and the tab says so.

## The codrone-edu library

`codrone-edu` states no licence, so it is not included here. Each browser downloads the
original package (version 2.11) from PyPI. Do not add a modified copy to this repository.

The page does not change to a new version by itself. The footer shows the used version and says if PyPI has a newer one.
To change it, edit the version in `py/shim.py` and `js/library.js`, run both test commands, update the command
reference if they ask for it and try the page with a real drone.

The logo `img/codrone-edu-logo.svg` belongs to Robolink and is unchanged from robolink.com. They agreed to its use in a
conversation; the written agreement is still to come. Do not change its colours or shape.

The pictures in `img/help/` are smaller copies of those in the CoDrone EDU course on metshein.com, whose author owns this
site. Some of them are based on Robolink's drawings and photos, so the same agreement covers them. The numbers on
`controller.webp` were added here. If you add a picture, add its size to `SIZES` in `js/help.js`.

## The simulated flight

The packet formats come from `codrone-edu` 2.11 and the 1.5 m range of the distance sensors from Robolink's
documentation. The speeds, the takeoff height (80 cm), the light effect timing and the flip are chosen to look
right and have not been measured. There is no drift, wind or crash: the drone stops at a wall.
The room is 5 x 5 x 3 m and the front wall is 3 m from the start. Tilt angles, acceleration and optical
flow are not simulated.

## Known limits

- Programs are stored per browser profile. On a shared computer other users of the same profile
  see them, and clearing browser data deletes them. Download important programs.
- Blocks can be turned into Python, but Python cannot be turned into blocks.
- `input()` and the library's swarm mode are not supported.
- Landing cannot be guaranteed if the page is closed or the cable is unplugged. Use the
  controller's emergency stop: hold L1 and pull the left stick down.
