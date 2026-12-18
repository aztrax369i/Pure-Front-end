// Subida de imagenes de producto a Pure-api
import { ENDPOINTS, UPLOADS } from "../config.js";
import { api } from "../core/api.js";

// Valida tipo y peso antes de enviar
export function validateImage(file) {
  if (!file) return "";
  if (!UPLOADS.TYPES[file.type]) return "Usa una imagen JPG, PNG, WebP o AVIF.";
  if (file.size > UPLOADS.MAX_BYTES) return "La imagen pesa más de 2 MB.";
  return "";
}

// Envia multipart con el campo file y devuelve la ruta relativa guardada
export async function uploadProductImage(file) {
  const error = validateImage(file);
  if (error) throw new Error(error);
  const form = new FormData();
  form.append("file", file, file.name);
  const response = await api.post(ENDPOINTS.admin.productImage, form, { timeout: 30000 });
  return response.imageUrl;
}
