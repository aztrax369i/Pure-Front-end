// Registro de cliente nuevo
import { $, $$, ROOT, showAlert } from "../core/dom.js";
import { bindForm, bindPasswordToggles } from "../core/form.js";
import { rules } from "../core/validators.js";
import { cleanText, cleanEmail, onlyDigits, safeReturnUrl } from "../core/sanitize.js";
import { takeReturnUrl } from "../core/session.js";
import { register, login } from "../services/auth.service.js";

const form = $("#form-registro");
const alertBox = $("#registro-alerta");
const password = form.elements.password;
const phone = form.elements.telefono;

bindPasswordToggles(form);

phone.addEventListener("input", () => {
  phone.value = onlyDigits(phone.value, 10);
});

// Indicadores de requisitos en vivo
// Claves de data-check en el HTML
const CHECKS = {
  largo: (v) => v.length >= 8,
  mezcla: (v) => /[A-Za-z]/.test(v) && /\d/.test(v),
};

password.addEventListener("input", () => {
  $$("[data-check]").forEach((item) => {
    const ok = CHECKS[item.dataset.check](password.value);
    item.classList.toggle("is-ok", ok);
    item.querySelector("i").className = `bi ${ok ? "bi-check2" : "bi-dot"}`;
  });
});

// Revalida la confirmacion
password.addEventListener("input", () => {
  const confirm = form.elements.confirmPassword;
  if (confirm.value) confirm.dispatchEvent(new Event("input", { bubbles: true }));
});

bindForm(form, {
  rules: {
    nombre: rules.name,
    apellido: rules.name,
    email: rules.email,
    telefono: rules.phoneOptional,
    password: rules.password,
    confirmPassword: (v, f) => (v && v === f.elements.password.value ? "" : "Las contraseñas no coinciden."),
    aceptaTerminos: rules.checked,
  },
  pendingHint: "registro-pendiente",
  async onSubmit(values) {
    showAlert(alertBox, "");
    const email = cleanEmail(values.email);
    // Contrasena en claro solo por HTTPS
    // sector y aceptaNovedades no tienen columna en usuarios, no se envian
    await register({
      firstName: cleanText(values.nombre, 100),
      lastName: cleanText(values.apellido, 100),
      email,
      phone: values.telefono || null,
      password: values.password,
    });
    await login(email, values.password);
    const fallback = `${ROOT}index.html`;
    const target = safeReturnUrl(takeReturnUrl(), fallback);
    window.location.replace(/iniciar-sesion|registro/.test(target) ? fallback : target);
  },
  onError(error) {
    showAlert(alertBox, error.fieldErrors?.email || error.message || "No pudimos crear tu cuenta.");
    alertBox.focus();
  },
});
