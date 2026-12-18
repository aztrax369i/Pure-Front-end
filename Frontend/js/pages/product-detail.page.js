// Ficha de producto y variantes
import { CONFIG } from "../config.js";
import { $, $$, asset, ROOT } from "../core/dom.js";
import { formatMXN } from "../core/format.js";
import { safeUrl } from "../core/sanitize.js";
import { setFieldError } from "../core/form.js";
import {
  getProduct,
  getProducts,
  productName,
  cutLabel,
  typeLabel,
  minPrice,
  maxPrice,
  colorHexOf,
  findVariant,
} from "../services/product.service.js";
import { addItem } from "../services/cart.service.js";
import { renderProductCard, swatch } from "../components/product-card.js";

const MAX_QTY = 99;
const form = $("#form-agregar");
const qtyInput = $("#cantidad");
// Opcion elegida y su name en el formulario
const FIELD = { material: "material", color: "color", size: "talla" };
const KEY_BY_FIELD = { material: "material", color: "color", talla: "size" };
const selection = { material: "", color: "", size: "" };
let product = null;
let companion = null;

// Texto base por tipo
const DEFAULT_COPY = {
  Filipina: "Un esencial de líneas limpias. Cuello en V, manga corta y bolsillos frontales para una silueta profesional que acompaña cada movimiento.",
  Pantalones: "Un esencial de líneas limpias. Cintura cómoda y bolsillos funcionales para una silueta profesional que acompaña cada movimiento.",
  "Prendas de abrigo": "Una capa de líneas limpias y presencia sobria para completar tu uniforme profesional en cada jornada.",
};

const variantsFor = (material) => product.variants.filter((v) => !material || v.material === material);
const currentVariant = () => findVariant(product, selection);

// Botones cuadrados con btn check
function buildOptions(container, key, values, { withSwatch = false } = {}) {
  const name = FIELD[key];
  container.replaceChildren();
  values.forEach((value, index) => {
    const id = `${name}-${index}`;
    const input = document.createElement("input");
    Object.assign(input, { className: "btn-check", type: "radio", name, id, value, required: true });
    input.checked = selection[key] === value;
    const label = document.createElement("label");
    label.className = withSwatch ? "pure-swatch-btn" : "pure-size-btn";
    label.htmlFor = id;
    label.title = value;
    if (withSwatch) {
      const text = document.createElement("span");
      text.className = "visually-hidden";
      text.textContent = value;
      label.append(swatch(value, colorHexOf(product, value)), text);
    } else {
      label.textContent = value;
    }
    container.append(input, label);
  });
}

// Resalta la talla en la tabla
function renderSize() {
  $("#talla-elegida").textContent = selection.size || "elige una";
  $$(".pure-size-table tbody tr").forEach((row) => {
    const selected = row.dataset.talla === selection.size;
    row.classList.toggle("is-selected", selected);
    const th = row.querySelector("th");
    th.textContent = selected ? `${row.dataset.talla} · seleccionada` : row.dataset.talla;
  });
}

function renderColors() {
  const colors = [...new Set(variantsFor(selection.material).map((v) => v.color))];
  if (!colors.includes(selection.color)) selection.color = colors[0] || "";
  buildOptions($("#opciones-color"), "color", colors, { withSwatch: true });
  $("#color-elegido").textContent = selection.color;
}

// Precio de la variante elegida o el minimo del modelo
function renderPrice() {
  const variant = currentVariant();
  if (variant) {
    $("#producto-precio").textContent = formatMXN(variant.price);
    return;
  }
  const options = variantsFor(selection.material).filter((v) => !selection.color || v.color === selection.color);
  const prices = options.map((v) => v.price);
  $("#producto-precio").textContent = formatMXN(prices.length ? Math.min(...prices) : minPrice(product));
}

// Stock real de la combinacion elegida
function renderStock() {
  const variant = currentVariant();
  const stock = variant ? variant.stock : Number(product.stock);
  const node = $("#producto-stock");
  const submit = form.querySelector('[type="submit"]');
  if (!Number.isFinite(stock) || stock <= 0) {
    node.textContent = variant ? "Agotado en este color y talla" : "Agotado por ahora";
    node.className = "pure-stock is-out mb-0";
    submit.disabled = true;
    return;
  }
  submit.disabled = false;
  node.textContent = stock <= 10 ? `Últimas ${stock} piezas disponibles` : "Disponible para agregar";
  node.className = "pure-stock mb-0";
  qtyInput.max = String(Math.min(MAX_QTY, stock));
  if (Number(qtyInput.value) > Number(qtyInput.max)) qtyInput.value = qtyInput.max;
}

// Datos estructurados del producto
function renderJsonLd(name, image) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    image: image.startsWith("data:") ? undefined : new URL(image, window.location.href).href,
    description: product.description || $("#producto-descripcion").textContent,
    sku: product.id,
    brand: { "@type": "Brand", name: "PURE" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: CONFIG.CURRENCY,
      lowPrice: minPrice(product),
      highPrice: maxPrice(product),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${CONFIG.SITE_URL}/pages/detalle-producto.html?id=${encodeURIComponent(product.id)}`,
    },
  };
  $("#jsonld-producto").textContent = JSON.stringify(data).replace(/</g, "\\u003c");
  setCanonical(data.offers.url);
}

// URL canonica por producto
function setCanonical(url) {
  let link = $('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.append(link);
  }
  link.href = url;
  $('meta[property="og:url"]')?.setAttribute("content", url);
  $('meta[property="og:title"]')?.setAttribute("content", document.title);
}

// Migas con corte y prenda
function renderCrumbs() {
  const cut = $("#migas-corte");
  const type = $("#migas-prenda");
  const base = `${ROOT}pages/productos.html`;
  const garment = product.garmentType === "Prendas de abrigo" ? product.model : product.garmentType;
  cut.querySelector("a").textContent = cutLabel(product.gender);
  cut.querySelector("a").href = `${base}?corte=${encodeURIComponent(product.gender)}`;
  type.querySelector("a").textContent = typeLabel(product);
  type.querySelector("a").href = `${base}?corte=${encodeURIComponent(product.gender)}&prenda=${encodeURIComponent(garment)}`;
  cut.hidden = false;
  type.hidden = false;
  $("#migas-actual").textContent = product.model || productName(product);
}

// Vista frontal y conjunto
function renderGallery(name, image) {
  const [front, set] = $$(".pure-thumb");
  const setImage = companion ? safeUrl(asset(companion.image), image) : image;
  front.querySelector("img").src = image;
  front.querySelector("img").alt = "";
  set.querySelector("img").src = setImage;
  set.querySelector("img").alt = "";
  set.dataset.src = setImage;
  set.dataset.alt = companion ? productName(companion) : `${name}, conjunto sugerido`;
  front.dataset.src = image;
  front.dataset.alt = name;
}

function renderProduct() {
  const name = productName(product);
  const image = safeUrl(asset(product.image), `${ROOT}assets/images/brand/logo-principal.webp`);
  document.title = `${name} | PURE`;
  $('meta[name="description"]')?.setAttribute("content", `${name} PURE en ${cutLabel(product.gender).toLowerCase()}. Elige color, talla y cantidad.`);
  renderCrumbs();
  $("#producto-meta").textContent = `${cutLabel(product.gender)} / ${typeLabel(product)}`;
  $("#producto-nombre").textContent = name;
  const img = $("#producto-img");
  img.src = image;
  img.alt = name;
  renderGallery(name, image);
  $("#producto-descripcion").textContent = product.description || DEFAULT_COPY[product.garmentType] || $("#producto-descripcion").textContent;
  $("#producto-material").textContent = product.materials.length ? `Material: ${product.materials.join(" o ")}` : "Material por confirmar";
  $("#producto-tallas").textContent = product.sizes.length ? `Tallas ${product.sizes[0]} a ${product.sizes.at(-1)}` : "Tallas por confirmar";

  // Material como lista desplegable
  const variantMaterials = product.variants.map((v) => v.material).filter(Boolean);
  const materials = [...new Set(variantMaterials.length ? variantMaterials : product.materials)];
  const select = $("#material");
  select.replaceChildren(...materials.map((m) => new Option(m, m)));
  $("#grupo-material").hidden = !materials.length;
  if (materials.length) selection.material = materials[0];
  renderColors();
  buildOptions($("#opciones-talla"), "size", product.sizes);
  renderSize();
  renderPrice();
  renderStock();
  renderJsonLd(name, image);
  $("#producto").hidden = false;
}

async function renderRelated() {
  try {
    const all = await getProducts();
    const related = all
      .filter((p) => p.id !== product.id && p.gender === product.gender)
      .sort((a, b) => Number(b.model === product.model) - Number(a.model === product.model))
      .slice(0, 3);
    if (!related.length) return;
    $("#relacionados").replaceChildren(...related.map((p) => renderProductCard(p)).filter(Boolean));
    $("#relacionados-seccion").hidden = false;
  } catch {
    // Seccion opcional
  }
}

function setQty(value) {
  const max = Number(qtyInput.max) || MAX_QTY;
  qtyInput.value = String(Math.min(max, Math.max(1, Number.parseInt(value, 10) || 1)));
}

function bindEvents() {
  form.addEventListener("change", (e) => {
    const { name, value } = e.target;
    const key = KEY_BY_FIELD[name];
    if (key) selection[key] = value;
    if (key === "material") renderColors();
    if (key === "color") $("#color-elegido").textContent = value;
    if (key === "size") renderSize();
    if (key === "color" || key === "size") setFieldError(form.elements.namedItem(name), "");
    renderPrice();
    renderStock();
  });
  $$("[data-qty]", form).forEach((button) =>
    button.addEventListener("click", () => setQty(Number(qtyInput.value) + Number(button.dataset.qty))),
  );
  qtyInput.addEventListener("change", () => setQty(qtyInput.value));

  // Cambia la vista principal
  $$(".pure-thumb").forEach((thumb) =>
    thumb.addEventListener("click", () => {
      $$(".pure-thumb").forEach((t) => {
        t.classList.toggle("is-active", t === thumb);
        t.setAttribute("aria-pressed", String(t === thumb));
      });
      const img = $("#producto-img");
      img.src = thumb.dataset.src;
      img.alt = thumb.dataset.alt;
    }),
  );

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const alert = $("#agregar-alerta");
    alert.hidden = true;
    const missing = ["color", "size"].filter((key) => !selection[key]);
    missing.forEach((key) => setFieldError(form.elements.namedItem(FIELD[key]), `Elige un${key === "size" ? "a talla" : " color"}.`));
    if (missing.length) {
      const field = form.elements.namedItem(FIELD[missing[0]]);
      (field instanceof RadioNodeList ? field[0] : field)?.focus();
      return;
    }
    // Cada combinacion es una fila de productos con su propio id
    const variant = currentVariant();
    if (!variant || variant.stock <= 0) {
      setFieldError(form.elements.namedItem(FIELD.size), "Esta combinación no está disponible.");
      return;
    }
    addItem({
      variantId: variant.id,
      productCode: product.id,
      name: productName(product),
      image: product.image,
      color: variant.color,
      colorHex: variant.colorHex,
      size: variant.size,
      material: variant.material,
      price: variant.price,
      stock: variant.stock,
      quantity: Number(qtyInput.value) || 1,
    });
    alert.replaceChildren(document.createTextNode("Producto agregado. "));
    const link = document.createElement("a");
    link.href = `${ROOT}pages/carrito.html`;
    link.className = "alert-link";
    link.textContent = "Ver carrito";
    alert.append(link);
    alert.hidden = false;
  });
}

// Prenda del mismo modelo
async function findCompanion() {
  try {
    const all = await getProducts();
    return all.find((p) => p.id !== product.id && p.model === product.model && p.gender === product.gender) || null;
  } catch {
    return null;
  }
}

async function init() {
  const id = new URLSearchParams(window.location.search).get("id");
  try {
    if (!id) throw new Error("Sin id");
    product = await getProduct(id);
    companion = await findCompanion();
    renderProduct();
    bindEvents();
    renderRelated();
  } catch (error) {
    // Sin conexion o error del servidor se muestra el mensaje de la API
    if (error.name === "ApiError" && error.status !== 404) $("#producto-error p").textContent = error.message;
    $("#producto-error").hidden = false;
  } finally {
    $("#producto-cargando")?.remove();
  }
}

init();
