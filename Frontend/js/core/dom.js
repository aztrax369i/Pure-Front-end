// Utilidades de DOM sin innerHTML
export const $ = (selector, ctx = document) => ctx.querySelector(selector);
export const $$ = (selector, ctx = document) => [...ctx.querySelectorAll(selector)];

// Clona plantilla y devuelve fragmento
export function fromTemplate(id) {
  const tpl = document.getElementById(id);
  return tpl ? tpl.content.firstElementChild.cloneNode(true) : null;
}

// Asigna texto a un descendiente
export function setText(ctx, selector, value) {
  const node = ctx.querySelector(selector);
  if (node) node.textContent = value ?? "";
  return node;
}

// Retrasa eventos muy frecuentes
export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

// Ruta raiz relativa de la pagina
export const ROOT = document.body?.dataset.root || "./";

// Resuelve rutas de assets
export function asset(path) {
  const value = String(path || "");
  if (!value || /^(https?:|data:|blob:|\/)/i.test(value)) return value;
  return ROOT + value.replace(/^\.\//, "");
}

// Muestra u oculta una alerta
export function showAlert(node, message, type = "danger") {
  if (!node) return;
  node.className = `alert alert-${type}`;
  node.textContent = message;
  node.hidden = !message;
}
