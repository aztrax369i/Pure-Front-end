// Formulario de contacto validado
import { $, showAlert } from "../core/dom.js";
import { bindForm, resetForm } from "../core/form.js";
import { rules, PATTERNS } from "../core/validators.js";
import { cleanText, cleanEmail } from "../core/sanitize.js";
import { sendContact } from "../services/contact.service.js";

const form = $("#form-contacto");
const alertBox = $("#contacto-alerta");
const message = form.elements.mensaje;
const counter = $("#mensaje-contador");
const orderInput = form.elements.numeroPedido;

const needsOrder = () => form.elements.motivo.value === "SEGUIMIENTO";

message.addEventListener("input", () => {
  counter.textContent = String(message.value.length);
});

// Pedido obligatorio solo en seguimiento
form.elements.motivo.addEventListener("change", () => {
  orderInput.required = needsOrder();
  $("#numeroPedido-hint").textContent = needsOrder() ? "*" : "(opcional)";
  orderInput.dispatchEvent(new Event("input", { bubbles: true }));
});

bindForm(form, {
  rules: {
    nombre: rules.name,
    email: rules.email,
    motivo: rules.required,
    numeroPedido: (v) => {
      if (!v) return needsOrder() ? "Escribe tu número de pedido." : "";
      return PATTERNS.orderNumber.test(v) ? "" : "Usa letras, números y guiones.";
    },
    mensaje: rules.length(10, 1000),
    aceptaPrivacidad: rules.checked,
  },
  pendingHint: "contacto-pendiente",
  async onSubmit(values) {
    showAlert(alertBox, "");
    await sendContact({
      name: cleanText(values.nombre, 100),
      email: cleanEmail(values.email),
      reason: values.motivo,
      orderNumber: cleanText(values.numeroPedido, 20) || null,
      message: cleanText(values.mensaje, 1000),
    });
    resetForm(form);
    counter.textContent = "0";
    showAlert(alertBox, "Gracias. Recibimos tu mensaje y te responderemos por correo.", "success");
    alertBox.focus();
  },
  onError(error) {
    showAlert(alertBox, error.message || "No pudimos enviar tu mensaje. Intenta más tarde.", "danger");
    alertBox.focus();
  },
});
