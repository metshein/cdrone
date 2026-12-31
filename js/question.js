// A question with an optional text answer, shown inside the page.
// Browser dialogs are not used, because they would block Land and Stop.

export function setUpQuestion(form, { onOpen = () => {}, onClose = () => {} } = {}) {
  const input = form.querySelector("input");
  const error = form.querySelector("[role=alert]");
  let current = null;

  function close(cancelled = true) {
    if (!current) return;
    const { cancel } = current;
    current = null;
    form.hidden = true;
    onClose();
    if (cancelled) cancel?.();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let message;
    try {
      message = current.submit(input.value);
    } catch (e) {
      message = `Salvestamine ebaõnnestus: ${e.message}`;
    }
    error.textContent = message ?? "";
    if (!message) close(false);
  });
  form.querySelector("button[type=button]").addEventListener("click", () => close());
  form.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  // answer === null asks only for confirmation. submit returns an error text or nothing.
  function ask(question, answer, okText, submit, cancel) {
    close();
    current = { submit, cancel };
    form.querySelector("label").textContent = question;
    input.hidden = answer === null;
    input.value = answer ?? "";
    error.textContent = "";
    form.querySelector("[type=submit]").textContent = okText;
    form.hidden = false;
    onOpen();
    (answer === null ? form.querySelector("button[type=button]") : input).focus();
    if (answer !== null) input.select();
  }
  return { ask, close };
}
