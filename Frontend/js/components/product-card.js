// Tarjeta de producto reutilizable
import { fromTemplate, setText, asset, ROOT } from "../core/dom.js";
import { formatMXN } from "../core/format.js";
import { safeUrl } from "../core/sanitize.js";
import { productName, cutLabel, typeLabel, colorsOf, colorHexOf, minPrice, maxPrice } from "../services/product.service.js";

export const detailUrl = (code) => `${ROOT}pages/detalle-producto.html?id=${encodeURIComponent(code)}`;

const HEX = /^#[0-9a-f]{6}$/i;

// Precio unico o rango
export function priceLabel(p) {
  const min = minPrice(p);
  const max = maxPrice(p);
  return min === max ? formatMXN(min) : `Desde ${formatMXN(min)}`;
}

// Usa el hexadecimal de la base de datos y si falta el color definido en CSS
export function swatch(color, hex = "") {
  const span = document.createElement("span");
  span.className = "pure-swatch";
  span.dataset.color = color;
  if (HEX.test(hex)) span.style.setProperty("--swatch", hex);
  return span;
}

// Construye la tarjeta con textContent
export function renderProductCard(p, templateId = "tpl-producto") {
  const card = fromTemplate(templateId);
  if (!card) return null;
  const name = productName(p);
  card.querySelector("a").href = detailUrl(p.id);
  const img = card.querySelector("img");
  img.src = safeUrl(asset(p.image), `${ROOT}assets/images/brand/logo-principal.webp`);
  img.alt = `${name}, ${cutLabel(p.gender).toLowerCase()}`;
  setText(card, '[data-field="meta"]', `${cutLabel(p.gender)} · ${typeLabel(p)}`);
  setText(card, '[data-field="title"]', name);
  setText(card, '[data-field="price"]', priceLabel(p));
  const list = card.querySelector('[data-field="swatches"]');
  colorsOf(p).forEach((color) => {
    const li = document.createElement("li");
    li.className = "list-inline-item me-1";
    const label = document.createElement("span");
    label.className = "visually-hidden";
    label.textContent = color;
    li.append(swatch(color, colorHexOf(p, color)), label);
    list.append(li);
  });
  return card;
}
