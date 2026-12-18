import { CONFIG, STORAGE_KEYS, ROLES } from "../config.js";
import { readJSON, writeJSON, removeKey } from "./storage.js";

// Sesion por pestana con caducidad
const store = window.sessionStorage;
const KEY = STORAGE_KEYS.session;

// Codifica Basic en UTF-8
export function encodeBasic(email, password) {
  const bytes = new TextEncoder().encode(`${email}:${password}`);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return `Basic ${btoa(binary)}`;
}

function normalizeRole(role) {
  return String(role || ROLES.CLIENT).toUpperCase().replace(/^ROLE_/, "");
}

// Perfil que devuelve GET /auth/me
export function normalizeUser(raw = {}) {
  return {
    id: raw.id ?? null,
    firstName: raw.firstName || "",
    lastName: raw.lastName || "",
    email: raw.email || "",
    phone: raw.phone || "",
    address: raw.address || "",
    role: normalizeRole(raw.role),
  };
}

export function saveSession(user, authHeader) {
  writeJSON(KEY, { user: normalizeUser(user), authHeader, expiresAt: Date.now() + CONFIG.SESSION_TTL_MS }, store);
  window.dispatchEvent(new CustomEvent("pure:session-change"));
}

export function getSession() {
  const session = readJSON(KEY, null, store);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    clearSession();
    return null;
  }
  // Renueva caducidad por actividad
  session.expiresAt = Date.now() + CONFIG.SESSION_TTL_MS;
  writeJSON(KEY, session, store);
  return session;
}

export const getUser = () => getSession()?.user || null;
export const getAuthHeader = () => getSession()?.authHeader || null;
export const isLoggedIn = () => Boolean(getSession());
export const isAdmin = () => getUser()?.role === ROLES.ADMIN;

export function clearSession() {
  removeKey(KEY, store);
  window.dispatchEvent(new CustomEvent("pure:session-change"));
}

// Guarda destino para volver tras login
export function rememberReturnUrl(url = window.location.href) {
  writeJSON(STORAGE_KEYS.returnUrl, url, store);
}

export function takeReturnUrl() {
  const url = readJSON(STORAGE_KEYS.returnUrl, null, store);
  removeKey(STORAGE_KEYS.returnUrl, store);
  return url;
}
