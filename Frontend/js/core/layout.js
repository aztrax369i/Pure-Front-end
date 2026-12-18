// Navbar footer y estado global
import { ROOT, $$ } from "./dom.js";
import { getUser, isAdmin, rememberReturnUrl } from "./session.js";
import { getTotals, refreshCartFromServer } from "../services/cart.service.js";
import { logout } from "../services/auth.service.js";

// Plantillas estaticas propias y confiables
async function inject(hostId, file) {
  const host = document.getElementById(hostId);
  if (!host) return;
  try {
    const response = await fetch(`${ROOT}components/${file}`);
    if (!response.ok) throw new Error(response.status);
    host.innerHTML = (await response.text()).replaceAll("{{root}}", ROOT);
  } catch (error) {
    console.error(`No se pudo cargar ${file}`, error);
  }
}

function markActive() {
  const page = document.body.dataset.page;
  $$(`[data-nav="${page}"]`).forEach((link) => {
    link.classList.add("active");
    link.setAttribute("aria-current", "page");
  });
}

export function renderSession() {
  const user = getUser();
  $$('[data-session="guest"]').forEach((el) => el.classList.toggle("d-none", Boolean(user)));
  $$('[data-session="user"]').forEach((el) => {
    el.classList.toggle("d-none", !user);
    el.classList.toggle("d-flex", Boolean(user));
  });
  $$("[data-session-admin]").forEach((el) => el.classList.toggle("d-none", !isAdmin()));
  $$("[data-user-name]").forEach((el) => {
    el.textContent = user ? `Hola, ${user.firstName || user.email}` : "";
  });
}

export function renderCartCount() {
  const { count } = getTotals();
  $$("[data-cart-count]").forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
}

function bindGlobalEvents() {
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-logout]")) {
      logout();
      window.location.href = `${ROOT}index.html`;
    }
    // Recuerda la pagina antes del login
    if (e.target.closest("[data-login-link]") && !document.body.dataset.page?.startsWith("auth")) {
      rememberReturnUrl();
    }
  });
  window.addEventListener("pure:cart-change", renderCartCount);
  window.addEventListener("pure:session-change", renderSession);
  window.addEventListener("storage", renderCartCount);
}

export async function initLayout() {
  await Promise.all([inject("navbar", "navbar.html"), inject("footer", "footer.html")]);
  markActive();
  renderSession();
  renderCartCount();
  $$("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
  bindGlobalEvents();
  // Con sesion activa se trae el carrito guardado en la base de datos
  refreshCartFromServer().catch(() => null);
}
