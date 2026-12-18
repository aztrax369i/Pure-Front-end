import { $$ } from "./dom.js";
import { nativeMessage } from "./validators.js";

// Evita el estilo verde de Bootstrap
const VALIDATED = "pure-validated";

// Muestra error accesible en un campo
export function setFieldError(target, message = "") {
  const field = target instanceof RadioNodeList ? target[0] : target;
  if (!field?.setCustomValidity) return;
  field.setCustomValidity(message);
  field.classList.toggle("is-invalid", Boolean(message));
  field.setAttribute("aria-invalid", String(Boolean(message)));
  const key = field.type === "radio" ? field.name : field.id;
  const feedback = document.getElementById(`${key}-error`);
  if (!feedback) return;
  if (message) feedback.textContent = message;
  feedback.classList.toggle("d-block", Boolean(message));
}

// Convierte el formulario en objeto
export function getValues(form) {
  const values = {};
  $$("[name]", form).forEach((field) => {
    if (field.disabled) return;
    if (field.type === "checkbox") values[field.name] = field.checked;
    else if (field.type === "radio") {
      if (field.checked) values[field.name] = field.value;
    } else values[field.name] = field.value;
  });
  return values;
}

const fieldValue = (field) => (field.type === "checkbox" ? field.checked : field.value);
const isChoice = (field) => field.type === "checkbox" || field.type === "radio";

function validateField(field, rules, form) {
  field.setCustomValidity("");
  const custom = rules[field.name]?.(fieldValue(field), form) || "";
  const message = custom || nativeMessage(field);
  setFieldError(field, message);
  // Check tinta en campos correctos
  field.classList.toggle("is-valid", !message && !isChoice(field) && String(field.value).trim() !== "");
  return !message;
}

// Revisa sin mostrar errores
const NATIVE_FLAGS = ["valueMissing", "typeMismatch", "patternMismatch", "tooLong", "tooShort", "rangeUnderflow", "rangeOverflow", "badInput"];
function isFieldOk(field, rules, form) {
  if (rules[field.name]?.(fieldValue(field), form)) return false;
  return !NATIVE_FLAGS.some((flag) => field.validity[flag]);
}

// Conserva texto e icono originales
const originalContent = new WeakMap();

export function setLoading(button, loading, label = "Enviando…") {
  if (!button) return;
  if (loading) {
    if (!originalContent.has(button)) originalContent.set(button, [...button.childNodes].map((n) => n.cloneNode(true)));
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = label;
  } else {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    const nodes = originalContent.get(button);
    if (nodes) button.replaceChildren(...nodes.map((n) => n.cloneNode(true)));
  }
}

// Valida envia y maneja errores
export function bindForm(form, { rules = {}, onSubmit, onError, pendingHint = null }) {
  if (!form) return;
  form.noValidate = true;
  const fields = () => $$("[name]", form).filter((f) => f.willValidate);
  const submit = form.querySelector('[type="submit"]');
  const hint = pendingHint ? document.getElementById(pendingHint) : null;
  const shouldCheck = (field) => form.classList.contains(VALIDATED) || field.dataset.touched === "true";

  // Boton gris hasta completar
  const refreshPending = () => {
    if (!hint || !submit) return;
    const ready = fields().every((f) => isFieldOk(f, rules, form));
    submit.classList.toggle("is-pending", !ready);
    hint.hidden = ready;
  };
  if (hint && submit) submit.setAttribute("aria-describedby", hint.id);

  form.addEventListener("input", (e) => {
    if (e.target.name && shouldCheck(e.target)) validateField(e.target, rules, form);
    refreshPending();
  });
  form.addEventListener("change", (e) => {
    if (e.target.name && (shouldCheck(e.target) || isChoice(e.target))) validateField(e.target, rules, form);
    refreshPending();
  });
  // Valida al salir del campo
  form.addEventListener("focusout", (e) => {
    const field = e.target;
    if (!field.name || !field.willValidate || isChoice(field)) return;
    if (!String(field.value).trim() && !form.classList.contains(VALIDATED)) return;
    field.dataset.touched = "true";
    validateField(field, rules, form);
  });
  form.addEventListener("reset", () => setTimeout(refreshPending));
  refreshPending();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    form.classList.add(VALIDATED);
    const results = fields().map((f) => validateField(f, rules, form));
    if (results.includes(false)) {
      form.querySelector(":invalid")?.focus();
      return;
    }
    setLoading(submit, true);
    try {
      await onSubmit(getValues(form), form);
    } catch (error) {
      // Errores de campo desde el backend
      Object.entries(error.fieldErrors || {}).forEach(([name, msg]) => {
        setFieldError(form.elements.namedItem(name), msg);
      });
      onError?.(error);
    } finally {
      setLoading(submit, false);
    }
  });
}

export function resetForm(form) {
  form.reset();
  form.classList.remove(VALIDATED);
  $$("[name]", form).forEach((f) => {
    setFieldError(f, "");
    f.classList.remove("is-valid");
    delete f.dataset.touched;
  });
}

// Mostrar u ocultar contrasena
export function bindPasswordToggles(ctx = document) {
  $$("[data-toggle-password]", ctx).forEach((button) => {
    const input = document.getElementById(button.dataset.togglePassword);
    if (!input) return;
    button.addEventListener("click", () => {
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      button.setAttribute("aria-pressed", String(visible));
      button.setAttribute("aria-label", visible ? "Ocultar contraseña" : "Mostrar contraseña");
      button.querySelector("i")?.classList.replace(visible ? "bi-eye" : "bi-eye-slash", visible ? "bi-eye-slash" : "bi-eye");
    });
  });
}
