// Configuracion central del frontend
const meta = (name) => document.querySelector(`meta[name="${name}"]`)?.content;

export const CONFIG = Object.freeze({
  // URL base de Pure-api, se puede cambiar con la meta pure-api-base
  API_BASE_URL: meta("pure-api-base") || `${window.location.origin}/api/v1`,
  REQUEST_TIMEOUT_MS: 10000,
  SESSION_TTL_MS: 30 * 60 * 1000,
  // Espera antes de sincronizar el carrito con la API
  CART_SYNC_DELAY_MS: 600,
  SITE_URL: "https://www.pure.example",
  LOCALE: "es-MX",
  CURRENCY: "MXN",
  PAGE_SIZE: 12,
});

// Rutas de la API relativas a API_BASE_URL
export const ENDPOINTS = Object.freeze({
  hello: "/hello",
  auth: {
    register: "/auth/register",
    me: "/auth/me",
    passwordReset: "/auth/password-reset",
  },
  products: {
    list: "/products",
    detail: (code) => `/products/${encodeURIComponent(code)}`,
  },
  catalogs: "/catalogs",
  cart: "/cart",
  orders: {
    create: "/orders",
    mine: "/orders/mine",
  },
  payments: "/payments",
  contact: "/contact",
  admin: {
    products: "/admin/products",
    product: (code) => `/admin/products/${encodeURIComponent(code)}`,
    productImage: "/admin/products/image",
    orders: "/admin/orders",
    orderStatus: (id) => `/admin/orders/${encodeURIComponent(id)}/status`,
    garmentTypes: "/admin/garment-types",
    garmentType: (id) => `/admin/garment-types/${encodeURIComponent(id)}`,
  },
});

export const STORAGE_KEYS = Object.freeze({
  session: "pure.session",
  cart: "pure.cart",
  // Marca cambios del carrito que aun no llegan a la API
  cartDirty: "pure.cartDirty",
  returnUrl: "pure.returnUrl",
  rememberEmail: "pure.rememberEmail",
});

// Nombres de rol de la tabla roles
export const ROLES = Object.freeze({ ADMIN: "ADMIN", CLIENT: "CLIENTE" });

// Imagenes de producto que se suben a la API
export const UPLOADS = Object.freeze({
  PRODUCT_DIR: "assets/images/products",
  MAX_BYTES: 2 * 1024 * 1024,
  TYPES: Object.freeze({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" }),
});
