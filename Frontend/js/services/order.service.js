import { ENDPOINTS } from "../config.js";
import { api } from "../core/api.js";

// El backend toma precios y stock de la base de datos
export function createOrder({ shippingAddress, items }) {
  return api.post(ENDPOINTS.orders.create, { shippingAddress, items });
}

export function getMyOrders() {
  return api.get(ENDPOINTS.orders.mine);
}
