// Carrito de compras, se guarda en la API cuando hay sesion
import { $, fromTemplate, setText, asset, ROOT } from "../core/dom.js";
import { formatMXN, plural } from "../core/format.js";
import { safeUrl } from "../core/sanitize.js";
import { getCart, getTotals, updateQuantity, removeItem, clearCart } from "../services/cart.service.js";
import { getProducts, cutLabel, typeLabel } from "../services/product.service.js";
import { detailUrl } from "../components/product-card.js";

const list = $("#carrito-lista");
const checkout = $("#btn-checkout");
const shipping = $("#form-envio");
let pendingFocus = null;
let catalog = new Map();

function renderItem(item) {
  const row = fromTemplate("tpl-carrito-item");
  row.dataset.key = item.key;
  const img = row.querySelector("img");
  img.src = safeUrl(asset(item.image), `${ROOT}assets/images/brand/logo-principal.webp`);
  img.alt = item.name;
  const link = row.querySelector('[data-field="link"]');
  link.href = detailUrl(item.productCode);
  link.textContent = item.name;
  const edit = row.querySelector('[data-field="edit"]');
  edit.href = detailUrl(item.productCode);
  edit.setAttribute("aria-label", `Editar ${item.name}`);
  // Corte y prenda del catalogo
  const product = catalog.get(item.productCode);
  setText(row, '[data-field="meta"]', product ? `${cutLabel(product.gender)} · ${typeLabel(product)}` : "");
  setText(row, '[data-field="variant"]', [item.color, item.size && `Talla ${item.size}`].filter(Boolean).join(" / "));
  setText(row, '[data-field="material"]', item.material || "");
  setText(row, '[data-field="total"]', formatMXN(item.price * item.quantity));
  setText(row, '[data-field="unit"]', item.quantity > 1 ? `${formatMXN(item.price)} c/u` : "");
  const qty = row.querySelector('[data-action="cantidad"]');
  qty.value = String(item.quantity);
  if (Number.isFinite(item.stock) && item.stock > 0) qty.max = String(Math.min(99, item.stock));
  qty.setAttribute("aria-label", `Cantidad de ${item.name}`);
  row.querySelector('[data-action="eliminar"]').setAttribute("aria-label", `Eliminar ${item.name}`);
  return row;
}

function render() {
  const items = getCart();
  const { count, subtotal } = getTotals(items);
  list.replaceChildren(...items.map(renderItem));
  $("#carrito-vacio").hidden = items.length > 0;
  $("#carrito-conteo").textContent = `${plural(count, "prenda", "prendas")} en tu carrito`;
  $("#resumen-prendas").textContent = `(${plural(count, "prenda", "prendas")})`;
  $("#resumen-subtotal").textContent = formatMXN(subtotal);
  $("#resumen-total").textContent = formatMXN(subtotal);
  checkout.classList.toggle("disabled", !items.length);
  checkout.setAttribute("aria-disabled", String(!items.length));
  $("#btn-vaciar").disabled = !items.length;
  restoreFocus();
}

// Conserva el foco tras redibujar
function restoreFocus() {
  if (!pendingFocus) return;
  const { key, action } = pendingFocus;
  pendingFocus = null;
  const row = list.querySelector(`[data-key="${CSS.escape(key)}"]`);
  (row?.querySelector(`[data-action="${action}"]`) || $("#carrito-titulo"))?.focus();
}

// Acciones por clave no por indice
list.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  const row = e.target.closest("[data-key]");
  if (!button || !row) return;
  const item = getCart().find((i) => i.key === row.dataset.key);
  if (!item) return;
  pendingFocus = { key: item.key, action: button.dataset.action };
  if (button.dataset.action === "sumar") updateQuantity(item.key, item.quantity + 1);
  if (button.dataset.action === "restar") updateQuantity(item.key, item.quantity - 1);
  if (button.dataset.action === "eliminar") removeItem(item.key);
});

list.addEventListener("change", (e) => {
  if (e.target.dataset.action !== "cantidad") return;
  pendingFocus = { key: e.target.closest("[data-key]").dataset.key, action: "cantidad" };
  updateQuantity(e.target.closest("[data-key]").dataset.key, e.target.value);
});

checkout.addEventListener("click", (e) => {
  if (checkout.classList.contains("disabled")) e.preventDefault();
});

// Estimacion sin servicio de envios
shipping.addEventListener("submit", (e) => {
  e.preventDefault();
  const input = shipping.elements.cp;
  input.value = input.value.replace(/\D/g, "").slice(0, 5);
  shipping.classList.add("was-validated");
  if (!input.checkValidity()) {
    input.focus();
    return;
  }
  $("#cp-ayuda").textContent = `Recibimos el C.P. ${input.value}. Confirmaremos costo y tiempo de entrega al preparar tus datos.`;
});

$("#confirmar-vaciar").addEventListener("click", clearCart);
window.addEventListener("pure:cart-change", render);
window.addEventListener("storage", render);

render();

// Completa corte y prenda
getProducts()
  .then((products) => {
    catalog = new Map(products.map((p) => [p.id, p]));
    render();
  })
  .catch(() => {
    // Sin catalogo se omite
  });
