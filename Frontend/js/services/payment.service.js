import { ENDPOINTS } from "../config.js";
import { api } from "../core/api.js";

// Valores de pagos.metodo_pago disponibles en el checkout
export const PAYMENT_METHODS = Object.freeze(["TARJETA", "TRANSFERENCIA", "EFECTIVO"]);

// Nunca se envian datos de tarjeta, solo el token de la pasarela
export function createPayment({ orderId, paymentMethod, gatewayToken = null }) {
  return api.post(ENDPOINTS.payments, { orderId, paymentMethod, gatewayToken });
}
