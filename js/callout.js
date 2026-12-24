// Short texts about the parts of the drone on the front page. They come and go one at a time, joined to the drone with a line.
const FIRST = 1500; // ms before the first text
const SHOWN = 5000;
const GAP = 900; // longer than the fading out in style.css

// The place is [x, y, z] in the drone of drone-model.js. Parts inside and under the drone are pointed at through its body.
const PARTS = [
  ["Eesmine kaugusandur", "Mõõdab kaugust kuni 1,5\u00a0m", [0.0475, 0.004, 0]],
  ["Tuli", "Värvi valid programmis ise", [0, 0.02, 0]],
  ["Alumine kaugusandur", "Põhja all, mõõdab kõrgust", [0.012, -0.009, 0]],
  ["Kaitseraam", "Hoiab propellereid löökide eest", [0, 0.01, 0.0635]],
  ["Güroskoop", "Drooni sees, hoiab tasakaalu", [0, 0, 0]],
  ["Propellerid", "Neli mootorit, igaühel oma kiirus", [0.048, 0.0175, 0.048]],
  ["Värviandurid", "Põhja all, tunnevad ära põranda värvi", [-0.012, -0.009, 0]],
  ["Aku", "Käib sisse tagant", [-0.038, 0, 0]],
  ["Optilise voo andur", "Põhja all, aitab paigal püsida", [0, -0.009, 0]],
  ["Baromeeter", "Drooni sees, mõõdab õhurõhku", [0, 0, 0]],
];

export class Callout {
  #place;
  #box = document.createElement("div");
  #title = document.createElement("strong");
  #text = document.createElement("span");
  #label = document.createElement("p");
  #line;
  #dot;
  #parts = [...PARTS];
  #part = null; // the one that is shown
  #until;

  constructor(place, now) {
    this.#place = place;
    this.#until = now + FIRST;
    this.#box.id = "callout";
    this.#box.innerHTML = '<svg><path pathLength="1"/><circle r="4"/></svg>';
    this.#line = this.#box.querySelector("path");
    this.#dot = this.#box.querySelector("circle");
    this.#label.append(this.#title, this.#text);
    this.#box.append(this.#label);
    place.append(this.#box);
  }

  remove() { this.#box.remove(); }

  // project([x, y, z]) returns the point of the drone in the place as { x, y, near }; near is false on the far side.
  // Returns true when the text came or went.
  update(now, project) {
    if (now < this.#until) return false;
    if (this.#part) {
      if (this.#place.matches(":hover")) return false; // time to read
      this.#part = null;
      this.#until = now + GAP;
    } else {
      const index = Math.max(0, this.#parts.findIndex(([, , point]) => project(point).near));
      [this.#part] = this.#parts.splice(index, 1);
      this.#parts.push(this.#part);
      this.#until = now + SHOWN;
      [this.#title.textContent, this.#text.textContent] = this.#part;
      this.#box.classList.toggle("right", project(this.#part[2]).x > this.#place.clientWidth / 2);
    }
    this.#box.classList.toggle("on", this.#part !== null);
    return true;
  }

  // Keeps the line on the drone.
  draw(project) {
    if (!this.#part) return;
    const { x, y } = project(this.#part[2]);
    const left = this.#label.offsetLeft;
    const right = left + this.#label.offsetWidth;
    const bottom = this.#label.offsetTop + this.#label.offsetHeight;
    // Under the text up to the drone, so that the line never turns back.
    const [from, to] = this.#box.classList.contains("right")
      ? [right, Math.min(right - 40, Math.max(left, x + 16))]
      : [left, Math.max(left + 40, Math.min(right, x - 16))];
    this.#line.setAttribute("d", `M${from} ${bottom}H${to}L${x.toFixed(1)} ${y.toFixed(1)}`);
    this.#dot.setAttribute("cx", x);
    this.#dot.setAttribute("cy", y);
  }
}
