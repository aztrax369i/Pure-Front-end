// Catalogo con filtros y paginacion
import { CONFIG } from "../config.js";
import { $, $$, debounce, showAlert } from "../core/dom.js";
import { plural } from "../core/format.js";
import { cleanText } from "../core/sanitize.js";
import {
  getProducts,
  productName,
  colorsOf,
  minPrice,
  cutLabel,
  garmentOf,
  garmentLabel,
} from "../services/product.service.js";
import { renderProductCard } from "../components/product-card.js";

const els = {
  grid: $("#catalogo-grid"),
  total: $("#catalogo-total"),
  count: $("#catalogo-conteo"),
  empty: $("#catalogo-vacio"),
  loading: $("#catalogo-cargando"),
  alert: $("#catalogo-alerta"),
  pager: $("#catalogo-paginacion"),
  chips: $("#filtros-activos"),
  search: $("#buscar"),
  order: $("#orden"),
  filters: $("#form-filtros"),
  garments: $("#filtro-prenda"),
  colors: $("#filtro-color"),
  materials: $("#filtro-material"),
};

// Filtro interno y su parametro publico en la URL y en los name del formulario
const PARAMS = { cut: "corte", garment: "prenda", color: "color", material: "material", q: "q", sort: "orden", page: "pagina" };
const FILTERS = ["cut", "garment", "color", "material"];
const FILTER_BY_PARAM = Object.fromEntries(FILTERS.map((key) => [PARAMS[key], key]));
const GARMENT_ORDER = ["Filipina", "Pantalones", "Saco", "Chamarra", "Cubre polvos", "Chaleco"];
const ALL_LABEL = { garment: "Todas las prendas", color: "Todos los colores", material: "Todos los materiales" };
const state = { cut: "", garment: "", color: "", material: "", q: "", sort: "", page: 1 };
let products = [];

const normalize = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// Lee filtros desde la URL
function readQuery() {
  const params = new URLSearchParams(window.location.search);
  [...FILTERS, "sort"].forEach((key) => {
    state[key] = cleanText(params.get(PARAMS[key]) || "", 40);
  });
  state.q = cleanText(params.get(PARAMS.q) || "", 60);
  state.page = Math.max(1, Number.parseInt(params.get(PARAMS.page), 10) || 1);
}

function writeQuery() {
  const params = new URLSearchParams();
  [...FILTERS, "q", "sort"].forEach((key) => state[key] && params.set(PARAMS[key], state[key]));
  if (state.page > 1) params.set(PARAMS.page, String(state.page));
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

// Radios con aspecto de casilla
function buildRadioGroup(container, key, options) {
  const name = PARAMS[key];
  container.replaceChildren();
  [{ value: "", label: ALL_LABEL[key] }, ...options].forEach((option, index) => {
    const id = `${name}-${index}`;
    const wrap = document.createElement("div");
    wrap.className = "form-check";
    const input = document.createElement("input");
    Object.assign(input, { className: "form-check-input", type: "radio", name, id, value: option.value });
    input.checked = option.value === state[key];
    const label = document.createElement("label");
    label.className = "form-check-label";
    label.htmlFor = id;
    label.textContent = option.label;
    wrap.append(input, label);
    container.append(wrap);
  });
}

const rank = (value) => (GARMENT_ORDER.includes(value) ? GARMENT_ORDER.indexOf(value) : GARMENT_ORDER.length);

function buildFilters() {
  const garments = [...new Set(products.map(garmentOf).filter(Boolean))].sort((a, b) => rank(a) - rank(b));
  const types = [...new Set(products.map((p) => p.garmentType))];
  const colors = [...new Set(products.flatMap(colorsOf))];
  const materials = [...new Set(products.flatMap((p) => p.materials))];
  // Admite enlaces por tipo general
  if (state.garment && !garments.includes(state.garment) && types.includes(state.garment)) garments.push(state.garment);
  if (state.garment && !garments.includes(state.garment)) state.garment = "";
  if (state.color && !colors.includes(state.color)) state.color = "";
  if (state.material && !materials.includes(state.material)) state.material = "";
  const toOptions = (values, format = (v) => v) => values.map((value) => ({ value, label: format(value) }));
  buildRadioGroup(els.garments, "garment", toOptions(garments, garmentLabel));
  buildRadioGroup(els.colors, "color", toOptions(colors));
  buildRadioGroup(els.materials, "material", toOptions(materials));
}

function syncControls() {
  $$(`input[name="${PARAMS.cut}"]`).forEach((input) => {
    input.checked = input.value === state.cut;
  });
  // Respeta lo que se escribe
  if (document.activeElement !== els.search) els.search.value = state.q;
  els.order.value = state.sort;
}

function applyFilters() {
  const q = normalize(state.q);
  const list = products.filter(
    (p) =>
      (!state.cut || p.gender === state.cut) &&
      (!state.garment || garmentOf(p) === state.garment || p.garmentType === state.garment) &&
      (!state.color || colorsOf(p).includes(state.color)) &&
      (!state.material || p.materials.includes(state.material)) &&
      (!q || normalize(`${productName(p)} ${p.garmentType} ${p.gender}`).includes(q)),
  );
  const sorters = {
    "precio-asc": (a, b) => minPrice(a) - minPrice(b),
    "precio-desc": (a, b) => minPrice(b) - minPrice(a),
    nombre: (a, b) => productName(a).localeCompare(productName(b), "es"),
  };
  return sorters[state.sort] ? [...list].sort(sorters[state.sort]) : list;
}

// Chips de filtros aplicados
function renderChips() {
  const active = [
    state.cut && { key: "cut", label: cutLabel(state.cut) },
    state.garment && { key: "garment", label: garmentLabel(state.garment) },
    state.color && { key: "color", label: state.color },
    state.material && { key: "material", label: state.material },
    state.q && { key: "q", label: `“${state.q}”` },
  ].filter(Boolean);
  const items = active.length
    ? active.map(({ key, label }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pure-chip";
        button.dataset.clear = key;
        button.setAttribute("aria-label", `Quitar filtro ${label}`);
        button.textContent = label;
        button.insertAdjacentHTML("beforeend", '<i class="bi bi-x-lg" aria-hidden="true"></i>');
        return button;
      })
    : [Object.assign(document.createElement("span"), { className: "pure-chip is-static", textContent: "Todos los cortes" })];
  if (!active.length) items[0].insertAdjacentHTML("beforeend", '<i class="bi bi-check2" aria-hidden="true"></i>');
  els.chips.replaceChildren(
    ...items.map((item) => {
      const li = document.createElement("li");
      li.append(item);
      return li;
    }),
  );
}

function pageButton(label, page, { current = false, disabled = false, aria } = {}) {
  const li = document.createElement("li");
  li.className = `page-item${current ? " active" : ""}${disabled ? " disabled" : ""}`;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "page-link";
  button.dataset.page = String(page);
  button.disabled = disabled;
  if (current) button.setAttribute("aria-current", "page");
  if (aria) button.setAttribute("aria-label", aria);
  button.innerHTML = label;
  li.append(button);
  return li;
}

function renderPager(pages) {
  els.pager.hidden = pages < 1;
  const list = els.pager.querySelector("ul");
  const items = [];
  if (pages > 1) {
    items.push(pageButton('<i class="bi bi-chevron-left" aria-hidden="true"></i>', state.page - 1, { disabled: state.page === 1, aria: "Página anterior" }));
  }
  for (let n = 1; n <= pages; n += 1) {
    items.push(pageButton(String(n), n, { current: n === state.page, aria: `Página ${n}` }));
  }
  if (pages > 1) {
    items.push(pageButton('<i class="bi bi-chevron-right" aria-hidden="true"></i>', state.page + 1, { disabled: state.page === pages, aria: "Página siguiente" }));
  }
  list.replaceChildren(...items);
}

function render() {
  const list = applyFilters();
  const size = CONFIG.PAGE_SIZE;
  const pages = Math.ceil(list.length / size);
  state.page = Math.min(Math.max(1, state.page), Math.max(1, pages));
  const start = (state.page - 1) * size;
  const visible = list.slice(start, start + size);
  els.grid.replaceChildren(...visible.map((p) => renderProductCard(p)).filter(Boolean));
  els.empty.hidden = list.length > 0;
  els.total.textContent = list.length ? plural(list.length, "producto", "productos") : "Sin resultados";
  els.count.textContent = list.length ? `Mostrando ${start + visible.length} de ${list.length}` : "";
  renderPager(pages);
  renderChips();
  writeQuery();
}

function update(changes) {
  Object.assign(state, changes, { page: 1 });
  syncControls();
  render();
}

function resetAll() {
  update({ cut: "", garment: "", color: "", material: "", q: "", sort: "" });
  buildFilters();
}

function bindEvents() {
  $("#filtro-corte").addEventListener("change", (e) => update({ cut: e.target.value }));
  els.filters.addEventListener("change", (e) => {
    const key = FILTER_BY_PARAM[e.target.name];
    if (key) update({ [key]: e.target.value });
  });
  els.filters.addEventListener("submit", (e) => e.preventDefault());
  els.filters.addEventListener("reset", (e) => {
    e.preventDefault();
    resetAll();
  });
  els.search.addEventListener("input", debounce(() => update({ q: cleanText(els.search.value, 60) }), 300));
  els.order.addEventListener("change", () => update({ sort: els.order.value }));
  els.chips.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-clear]");
    if (!chip) return;
    update({ [chip.dataset.clear]: "" });
    buildFilters();
  });
  els.pager.addEventListener("click", (e) => {
    const button = e.target.closest("[data-page]");
    if (!button || button.disabled) return;
    state.page = Number(button.dataset.page);
    render();
    // Lleva el foco al primer producto
    els.grid.scrollIntoView({ block: "start" });
    els.grid.querySelector("a")?.focus({ preventScroll: true });
  });
  $("[data-limpiar-filtros]")?.addEventListener("click", resetAll);
}

async function init() {
  readQuery();
  syncControls();
  bindEvents();
  try {
    products = await getProducts();
    buildFilters();
    render();
  } catch (error) {
    showAlert(els.alert, error.message || "No pudimos cargar el catálogo. Intenta de nuevo.");
    els.total.textContent = "";
  } finally {
    els.loading.remove();
  }
}

init();
