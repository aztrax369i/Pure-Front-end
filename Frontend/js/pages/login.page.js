// Inicio de sesion con Basic Auth
import { STORAGE_KEYS } from "../config.js";
import { $, ROOT, showAlert } from "../core/dom.js";
import { bindForm, bindPasswordToggles } from "../core/form.js";
import { rules } from "../core/validators.js";
import { cleanEmail, safeReturnUrl } from "../core/sanitize.js";
import { isAdmin, takeReturnUrl } from "../core/session.js";
import { readJSON, writeJSON, removeKey } from "../core/storage.js";
import { login, requestPasswordReset } from "../services/auth.service.js";

const form = $("#form-login");
const alertBox = $("#login-alerta");
// Aviso segun el parametro motivo de la URL
const REASONS = {
  admin: "Inicia sesión con una cuenta de administrador para entrar al panel.",
  checkout: "Inicia sesión para completar tu compra.",
  expirada: "Tu sesión expiró. Vuelve a iniciar sesión.",
};

const reason = new URLSearchParams(window.location.search).get("motivo");
if (REASONS[reason]) showAlert($("#login-motivo"), REASONS[reason], "warning");

// Solo se recuerda el correo
const savedEmail = readJSON(STORAGE_KEYS.rememberEmail, "");
if (savedEmail) {
  form.elements.email.value = savedEmail;
  form.elements.recordarEmail.checked = true;
}

bindPasswordToggles(form);

// Alerta con icono y titulo
function showLoginError(message) {
  const icon = document.createElement("i");
  icon.className = "bi bi-exclamation-circle";
  icon.setAttribute("aria-hidden", "true");
  const title = document.createElement("strong");
  title.className = "d-block";
  title.textContent = "Revisa tus datos de acceso.";
  const text = document.createElement("span");
  text.textContent = message;
  const body = document.createElement("div");
  body.append(title, text);
  alertBox.replaceChildren(icon, body);
  alertBox.hidden = !message;
}

function redirectAfterLogin() {
  const fallback = isAdmin() ? `${ROOT}pages/panel.html` : `${ROOT}index.html`;
  const target = safeReturnUrl(takeReturnUrl(), fallback);
  // Evita volver a paginas de acceso
  window.location.replace(/iniciar-sesion|registro/.test(target) ? fallback : target);
}

bindForm(form, {
  rules: { email: rules.email, password: rules.required },
  async onSubmit(values) {
    alertBox.hidden = true;
    const email = cleanEmail(values.email);
    await login(email, values.password);
    if (values.recordarEmail) writeJSON(STORAGE_KEYS.rememberEmail, email);
    else removeKey(STORAGE_KEYS.rememberEmail);
    form.elements.password.value = "";
    redirectAfterLogin();
  },
  onError(error) {
    const message =
      error.status === 401 ? error.message || "No pudimos validar el correo o la contraseña." : error.message || "No pudimos iniciar sesión.";
    showLoginError(message);
    form.elements.password.value = "";
    alertBox.focus();
  },
});

// Respuesta neutra por privacidad
const resetForm = $("#form-recuperar");
bindForm(resetForm, {
  rules: { email: rules.email },
  async onSubmit(values) {
    // Respuesta neutra aunque la API falle, para no revelar cuentas
    await requestPasswordReset(cleanEmail(values.email)).catch(() => null);
    showAlert($("#recuperar-alerta"), "Si el correo está asociado a una cuenta, recibirás instrucciones para restablecer tu contraseña.", "success");
  },
});

