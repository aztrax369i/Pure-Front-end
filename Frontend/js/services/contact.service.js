import { ENDPOINTS } from "../config.js";
import { api, remapFieldErrors } from "../core/api.js";

// Campos de la API y su name en el formulario de contacto
const CONTACT_FIELDS = { name: "nombre", reason: "motivo", orderNumber: "numeroPedido", message: "mensaje" };

export async function sendContact(payload) {
  try {
    return await api.post(ENDPOINTS.contact, payload, { auth: false });
  } catch (error) {
    throw remapFieldErrors(error, CONTACT_FIELDS);
  }
}
