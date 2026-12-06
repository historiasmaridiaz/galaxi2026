/* Pantalla de acceso local. No sustituye autenticación en un servidor. */
(() => {
  "use strict";
  const key = "amor2026";
  const normalize = value => value.trim().toLowerCase();
  const gate = document.getElementById("accessGate");
  const form = document.getElementById("accessForm");
  const input = document.getElementById("accessPassword");
  const show = document.getElementById("accessShow");
  const error = document.getElementById("accessError");
  const experience = document.getElementById("experience");
  show.addEventListener("click", () => {
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    show.textContent = visible ? "Ocultar" : "Mostrar";
    show.setAttribute("aria-pressed", String(visible));
    input.focus();
  });
  input.addEventListener("input", () => {
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (normalize(input.value) !== key) {
      error.textContent = "Clave incorrecta. Inténtalo de nuevo.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      input.select();
      return;
    }
    input.value = "";
    document.body.classList.remove("access-locked");
    experience.removeAttribute("inert");
    experience.removeAttribute("aria-hidden");
    gate.hidden = true;
    window.Player?.start();
    const enter = document.getElementById("enterBtn");
    if (enter && !enter.disabled) enter.focus();
  });
})();
