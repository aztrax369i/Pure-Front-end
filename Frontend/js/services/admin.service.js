// Llamadas del panel de administracion, todas requieren rol ADMIN
import { ENDPOINTS } from "../config.js";
import { api } from "../core/api.js";

export const createProduct = (payload) => api.post(ENDPOINTS.admin.products, payload);
export const updateProduct = (code, payload) => api.put(ENDPOINTS.admin.product(code), payload);
export const deleteProduct = (code) => api.delete(ENDPOINTS.admin.product(code));

export const getOrders = () => api.get(ENDPOINTS.admin.orders);
export const createOrder = (payload) => api.post(ENDPOINTS.admin.orders, payload);
// action: PAY, SHIP, DELIVER, RESCHEDULE, CANCEL_SHIPPING o CANCEL_PAYMENT
export const changeOrderStatus = (id, action) => api.put(ENDPOINTS.admin.orderStatus(id), { action });

export const createGarmentType = (name) => api.post(ENDPOINTS.admin.garmentTypes, { name });
export const deleteGarmentType = (id) => api.delete(ENDPOINTS.admin.garmentType(id));
