// The light and dark look of the page. The choice is kept in the browser; without one the computer's setting is used.
// A short script in index.html sets the look before the page is drawn, so that a dark page does not flash white.
const KEY = "cdrone.theme"; // also in index.html

export const isDark = () => document.documentElement.dataset.theme === "dark";

// onChange is called when the look changes.
export function setUpTheme(button, onChange) {
  const system = matchMedia("(prefers-color-scheme: dark)");
  function show(dark) {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const label = dark ? "Hele välimus" : "Tume välimus";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.querySelector("use").setAttribute("href", dark ? "#i-sun" : "#i-moon");
    onChange();
  }
  button.addEventListener("click", () => {
    show(!isDark());
    localStorage.setItem(KEY, isDark() ? "dark" : "light");
  });
  system.addEventListener("change", () => { if (!localStorage.getItem(KEY)) show(system.matches); });
  show(isDark());
}
