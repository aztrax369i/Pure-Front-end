// Datos de envio pedido y pago
import { $, ROOT, showAlert } from "../core/dom.js";
import { formatMXN } from "../core/format.js";
import { bindForm } from "../core/form.js";
import { rules } from "../core/validators.js";
import { cleanText, onlyDigits } from "../core/sanitize.js";
import { getUser, isLoggedIn, rememberReturnUrl } from "../core/session.js";
import { remapFieldErrors } from "../core/api.js";
import { getCart, getTotals, resetLocalCart } from "../services/cart.service.js";
import { createOrder } from "../services/order.service.js";
import { createPayment, PAYMENT_METHODS } from "../services/payment.service.js";

const MAX_ADDRESS = 255;
const form = $("#form-checkout");
const alertBox = $("#checkout-alerta");

// Requiere sesion iniciada
if (!isLoggedIn()) {
  rememberReturnUrl();
  window.location.replace(`${ROOT}pages/iniciar-sesion.html?motivo=checkout`);
}

function renderSummary(items) {
  const { subtotal } = getTotals(items);
  const rows = items.map((item) => {
    const li = document.createElement("li");
    li.className = "d-flex justify-content-between gap-2 py-1";
    const name = document.createElement("span");
    name.textContent = `${item.quantity} × ${item.name} · ${item.color} · ${item.size}`;
    const total = document.createElement("span");
    total.className = "text-nowrap";
    total.textContent = formatMXN(item.price * item.quantity);
    li.append(name, total);
    return li;
  });
  $("#checkout-items").replaceChildren(...rows);
  $("#checkout-subtotal").textContent = formatMXN(subtotal);
  $("#checkout-total").textContent = formatMXN(subtotal);
}

// Direccion en una sola columna
function buildAddress(v) {
  return [v.calle, `Col. ${v.colonia}`, v.ciudad, v.estado, `CP ${v.codigoPostal}`, `Tel. ${v.telefono}`, `Recibe ${v.nombreCompleto}`]
    .map((part) => cleanText(part, 100))
    .join(", ");
}

// payment puede faltar si el pedido se creo pero el pago no se registro
function showConfirmation(order, payment) {
  $("#checkout-contenido").hidden = true;
  $("#conf-pedido").textContent = order.code || order.id;
  $("#conf-total").textContent = formatMXN(order.total);
  $("#conf-estado").textContent = payment?.paymentStatus === "COMPLETADO" ? "Pagado" : "Pendiente de pago";
  $("#conf-referencia").textContent = payment?.transactionReference || "Se enviará por correo";
  $('[data-step="datos"]').removeAttribute("aria-current");
  $('[data-step="confirmacion"]').setAttribute("aria-current", "step");
  const section = $("#confirmacion");
  section.hidden = false;
  section.focus();
}

function init() {
  const items = getCart();
  if (!items.length) {
    $("#checkout-vacio").hidden = false;
    return;
  }
  const user = getUser();
  form.elements.nombreCompleto.value = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  if (user?.phone) form.elements.telefono.value = onlyDigits(user.phone, 10);
  renderSummary(items);
  $("#checkout-contenido").hidden = false;
  // El carrito guardado en la API puede llegar despues de abrir la pagina
  window.addEventListener("pure:cart-change", () => {
    const current = getCart();
    if (current.length && !$("#checkout-contenido").hidden) renderSummary(current);
  });

  // Acepta espacios y guiones al escribir
  Object.entries({ telefono: 10, codigoPostal: 5 }).forEach(([name, digits]) => {
    const input = form.elements[name];
    input.addEventListener("input", () => {
      input.value = onlyDigits(input.value, digits);
    });
  });

  bindForm(form, {
    rules: {
      nombreCompleto: rules.name,
      telefono: rules.phone,
      calle: rules.length(5, 90),
      colonia: rules.length(2, 60),
      ciudad: rules.length(2, 50),
      estado: rules.required,
      codigoPostal: rules.postalCode,
      metodoPago: (v) => (PAYMENT_METHODS.includes(v) ? "" : "Elige un método de pago."),
      aceptaTerminos: rules.checked,
    },
    async onSubmit(values) {
      showAlert(alertBox, "");
      const shippingAddress = buildAddress(values);
      if (shippingAddress.length > MAX_ADDRESS) throw new Error("La dirección es demasiado larga. Abrevia calle o colonia.");
      // El servidor toma precios y stock de la base de datos
      let order;
      try {
        order = await createOrder({
          shippingAddress,
          items: getCart().map((i) => ({ productId: i.variantId, quantity: i.quantity })),
        });
      } catch (error) {
        throw remapFieldErrors(error, { shippingAddress: "calle" });
      }
      // El pedido ya existe y la API vacio el carrito guardado
      resetLocalCart();
      let payment = null;
      try {
        payment = await createPayment({ orderId: order.id, paymentMethod: values.metodoPago });
      } catch (error) {
        console.warn("El pedido se registró pero el pago quedó pendiente", error);
      }
      showConfirmation(order, payment);
    },
    onError(error) {
      // Sesion vencida o credenciales cambiadas
      if (error.status === 401) {
        rememberReturnUrl();
        window.location.replace(`${ROOT}pages/iniciar-sesion.html?motivo=expirada`);
        return;
      }
      showAlert(alertBox, error.message || "No pudimos registrar tu pedido. Intenta de nuevo.");
      alertBox.focus();
    },
  });
}

if (isLoggedIn()) init();
