// Sanitizacion de entradas y salidas

// Escapa texto para contextos HTML
export function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

// Limpia texto libre antes de enviar
export function cleanText(value, maxLength = 255) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, maxLength);
}

// Correo en minusculas sin espacios
export function cleanEmail(value) {
  return String(value ?? "").trim().toLowerCase().slice(0, 150);
}

// Conserva solo digitos
export function onlyDigits(value, maxLength = 20) {
  return String(value ?? "").replace(/\D/g, "").slice(0, maxLength);
}

// Acepta rutas internas o http(s)
export function safeUrl(value, fallback = "") {
  const url = String(value ?? "").trim();
  if (!url) return fallback;
  if (/^(https?:)?\/\//i.test(url)) {
    try {
      const parsed = new URL(url, window.location.href);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : fallback;
    } catch {
      return fallback;
    }
  }
  // Fotos subidas desde el panel
  if (/^data:image\/(png|jpeg|webp|avif);base64,[a-z0-9+/=]+$/i.test(url)) return url;
  return /^[\w./-]+$/.test(url) ? url : fallback;
}

// Redireccion solo dentro del sitio
export function safeReturnUrl(value, fallback) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    const target = new URL(value, window.location.href);
    const sameOrigin = target.origin === window.location.origin;
    return sameOrigin && /^https?:$/.test(target.protocol) ? target.href : fallback;
  } catch {
    return fallback;
  }
}
