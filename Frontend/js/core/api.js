import { CONFIG } from "../config.js";
import { getAuthHeader, clearSession } from "./session.js";

// Error normalizado de la API
export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = {}, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.data = data;
  }
}

// Mensaje por codigo cuando la API no envia uno propio
const MESSAGES = {
  0: "No hay conexión con la API. Revisa que Pure-api esté encendida en el puerto 8080.",
  400: "Revisa los datos enviados.",
  401: "Inicia sesión para continuar.",
  403: "No tienes permiso para realizar esta acción.",
  404: "No encontramos lo que buscas.",
  405: "La acción no está disponible.",
  409: "La operación entra en conflicto con datos existentes.",
  413: "El archivo es demasiado grande.",
  415: "Formato de archivo no soportado.",
  422: "Algunos datos no son válidos.",
  429: "Demasiadas solicitudes. Espera un momento.",
  500: "Ocurrió un error en el servidor. Intenta más tarde.",
  502: "El servidor no está disponible. Intenta más tarde.",
  503: "El servidor no está disponible. Intenta más tarde.",
  504: "El servidor tardó demasiado en responder.",
};

export const messageFor = (status) => MESSAGES[status] || (status >= 500 ? MESSAGES[500] : `Error ${status}`);

// Acepta el mapa fieldErrors de Pure-api y la lista errors de Spring
function parseFieldErrors(data) {
  const out = {};
  const list = data?.fieldErrors || data?.errors;
  if (Array.isArray(list)) {
    list.forEach((e) => {
      if (e?.field) out[e.field] = e.defaultMessage || e.message || "";
    });
  } else if (list && typeof list === "object") {
    Object.assign(out, list);
  }
  return out;
}

// Traduce campos de la API a los name del formulario
export function remapFieldErrors(error, map = {}) {
  if (!error?.fieldErrors) return error;
  const mapped = {};
  Object.entries(error.fieldErrors).forEach(([field, message]) => {
    mapped[map[field] || field] = message;
  });
  error.fieldErrors = mapped;
  return error;
}

export async function request(endpoint, options = {}) {
  const { method = "GET", body, auth = true, headers = {}, timeout = CONFIG.REQUEST_TIMEOUT_MS } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  // X-Requested-With evita el dialogo nativo de Basic
  const finalHeaders = { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", ...headers };
  // FormData define su propio boundary
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) finalHeaders["Content-Type"] = "application/json";
  if (auth && !finalHeaders.Authorization) {
    const header = getAuthHeader();
    if (header) finalHeaders.Authorization = header;
  }

  let response;
  try {
    response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, {
      method,
      headers: finalHeaders,
      body: body === undefined || isForm ? body : JSON.stringify(body),
      signal: controller.signal,
      credentials: "omit",
    });
  } catch (error) {
    const message = error.name === "AbortError" ? "La solicitud tardó demasiado." : MESSAGES[0];
    throw new ApiError(message, { status: 0 });
  } finally {
    clearTimeout(timer);
  }

  const isJson = (response.headers.get("content-type") || "").includes("json");
  const data = response.status === 204 || !isJson ? null : await response.json().catch(() => null);

  if (!response.ok) {
    // Credenciales vencidas o cambiadas: se cierra la sesion local
    if (response.status === 401 && auth && finalHeaders.Authorization) clearSession();
    const message = data?.message || data?.detail || messageFor(response.status);
    throw new ApiError(message, { status: response.status, fieldErrors: parseFieldErrors(data), data });
  }
  return data;
}

export const api = {
  get: (endpoint, options) => request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options) => request(endpoint, { ...options, method: "POST", body }),
  put: (endpoint, body, options) => request(endpoint, { ...options, method: "PUT", body }),
  patch: (endpoint, body, options) => request(endpoint, { ...options, method: "PATCH", body }),
  delete: (endpoint, options) => request(endpoint, { ...options, method: "DELETE" }),
};
