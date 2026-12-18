import { ENDPOINTS } from "../config.js";
import { api, remapFieldErrors } from "../core/api.js";
import { encodeBasic, saveSession, clearSession } from "../core/session.js";
import { syncCartAfterLogin, resetLocalCart } from "./cart.service.js";

// Campos de la API y su name en el formulario de registro
const REGISTER_FIELDS = { firstName: "nombre", lastName: "apellido", phone: "telefono" };

// Valida credenciales con Basic Auth contra GET /auth/me
export async function login(email, password) {
  const authHeader = encodeBasic(email, password);
  const user = await api.get(ENDPOINTS.auth.me, { auth: false, headers: { Authorization: authHeader } });
  saveSession(user, authHeader);
  // El carrito del invitado se une al guardado en la base de datos
  await syncCartAfterLogin().catch((error) => console.warn("No se pudo sincronizar el carrito", error));
  return user;
}

// Solo campos permitidos, el rol lo asigna el backend
function toRegisterRequest(p = {}) {
  return {
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    phone: p.phone || null,
    password: p.password,
  };
}

// El backend aplica BCrypt al guardar
export async function register(payload) {
  try {
    return await api.post(ENDPOINTS.auth.register, toRegisterRequest(payload), { auth: false });
  } catch (error) {
    throw remapFieldErrors(error, REGISTER_FIELDS);
  }
}

export function requestPasswordReset(email) {
  return api.post(ENDPOINTS.auth.passwordReset, { email }, { auth: false });
}

// El carrito queda guardado en la base de datos para la proxima sesion
export function logout() {
  resetLocalCart();
  clearSession();
}
