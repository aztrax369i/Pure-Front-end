// Carrito en el navegador que se guarda en la API cuando hay sesion
import { CONFIG, ENDPOINTS, STORAGE_KEYS } from "../config.js";
import { readJSON, writeJSON, removeKey } from "../core/storage.js";
import { api } from "../core/api.js";
import { isLoggedIn } from "../core/session.js";
import { productName } from "./product.service.js";

const KEY = STORAGE_KEYS.cart;
const DIRTY = STORAGE_KEYS.cartDirty;
const MAX_QTY = 99;
let syncTimer = null;

// Cada renglon es una variante y su clave es el id de la variante
const itemKey = (variantId) => String(variantId);

function emit() {
  window.dispatchEvent(new CustomEvent("pure:cart-change"));
}

export function getCart() {
  const items = readJSON(KEY, []);
  // Descarta renglones antiguos sin variante
  return Array.isArray(items) ? items.filter((i) => i && i.variantId && i.quantity > 0) : [];
}

function store(items) {
  const ok = writeJSON(KEY, items);
  emit();
  return ok;
}

// Guarda local y programa el envio a la API
function save(items) {
  const ok = store(items);
  if (isLoggedIn()) {
    writeJSON(DIRTY, true);
    scheduleSync();
  }
  return ok;
}

const limitFor = (item) => Math.max(1, Math.min(MAX_QTY, Number.isFinite(item.stock) ? item.stock : MAX_QTY));

export function addItem(item) {
  const items = getCart();
  const key = itemKey(item.variantId);
  const existing = items.find((i) => i.key === key);
  if (existing) {
    Object.assign(existing, { price: item.price, stock: item.stock });
    existing.quantity = Math.min(limitFor(existing), existing.quantity + item.quantity);
  } else {
    items.push({ ...item, key, quantity: Math.min(limitFor(item), item.quantity) });
  }
  return save(items);
}

export function updateQuantity(key, quantity) {
  return save(
    getCart().map((i) =>
      i.key === key ? { ...i, quantity: Math.min(limitFor(i), Math.max(1, Number.parseInt(quantity, 10) || 1)) } : i,
    ),
  );
}

export const removeItem = (key) => save(getCart().filter((i) => i.key !== key));
export const clearCart = () => save([]);

// Vacia solo el navegador, se usa al cerrar sesion o tras confirmar un pedido
export function resetLocalCart() {
  clearTimeout(syncTimer);
  removeKey(DIRTY);
  store([]);
}

export function getTotals(items = getCart()) {
  return items.reduce(
    (acc, i) => ({ count: acc.count + i.quantity, subtotal: acc.subtotal + i.quantity * Number(i.price || 0) }),
    { count: 0, subtotal: 0 },
  );
}

// CartItemResponse de la API a renglon local
function fromServer(dto) {
  return {
    key: itemKey(dto.productId),
    variantId: dto.productId,
    productCode: dto.productCode || "",
    name: productName({ garmentType: dto.garmentType, model: dto.model, gender: dto.gender }),
    image: dto.imageUrl || "",
    color: dto.color || "",
    colorHex: dto.colorHex || "",
    size: dto.size || "",
    material: dto.material || "",
    price: Number(dto.price) || 0,
    stock: Number(dto.stock) || 0,
    quantity: Number(dto.quantity) || 1,
  };
}

const toRequest = (items) => ({ items: items.map((i) => ({ productId: i.variantId, quantity: i.quantity })) });

function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    pushCart().catch((error) => console.warn("No se pudo guardar el carrito en la API", error));
  }, CONFIG.CART_SYNC_DELAY_MS);
}

// Envia el carrito completo y actualiza precios y stock con la respuesta
export async function pushCart() {
  if (!isLoggedIn()) return getCart();
  const items = getCart();
  const snapshot = JSON.stringify(items);
  const saved = await api.put(ENDPOINTS.cart, toRequest(items));
  // Si hubo cambios durante la peticion se respeta lo local
  if (JSON.stringify(getCart()) === snapshot) {
    removeKey(DIRTY);
    store((saved || []).map(fromServer));
  }
  return getCart();
}

// Al abrir una pagina con sesion se usa el carrito de la base de datos
export async function refreshCartFromServer() {
  if (!isLoggedIn()) return getCart();
  if (readJSON(DIRTY, false)) return pushCart();
  const saved = await api.get(ENDPOINTS.cart);
  store((saved || []).map(fromServer));
  return getCart();
}

// Tras iniciar sesion se suman las prendas elegidas como invitado
export async function syncCartAfterLogin() {
  const guest = getCart();
  const saved = ((await api.get(ENDPOINTS.cart)) || []).map(fromServer);
  guest.forEach((item) => {
    const existing = saved.find((i) => i.key === itemKey(item.variantId));
    if (existing) existing.quantity = Math.min(limitFor(existing), existing.quantity + item.quantity);
    else saved.push({ ...item, key: itemKey(item.variantId) });
  });
  const merged = guest.length ? await api.put(ENDPOINTS.cart, toRequest(saved)) : saved;
  removeKey(DIRTY);
  store(guest.length ? (merged || []).map(fromServer) : saved);
  return getCart();
}
