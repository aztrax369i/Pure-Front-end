import { ENDPOINTS } from "../config.js";
import { api } from "../core/api.js";

// Adapta ProductResponse de la API al modelo de vista
export function toProduct(dto = {}) {
  const variants = (dto.variants || []).map((v) => ({
    id: v.id,
    sku: v.sku || "",
    color: v.color || "",
    colorHex: v.colorHex || "",
    size: v.size || "",
    material: v.material || "",
    price: Number(v.price) || 0,
    stock: Number(v.stock) || 0,
  }));
  return {
    id: String(dto.id || ""),
    model: dto.name || "",
    gender: dto.gender || "",
    genderId: dto.genderId ?? null,
    garmentType: dto.garmentType || "",
    garmentTypeId: dto.garmentTypeId ?? null,
    category: dto.category || "",
    categoryId: dto.categoryId ?? null,
    image: dto.imageUrl || "",
    materials: dto.materials || [],
    sizes: dto.sizes || [],
    colors: dto.colors || [...new Set(variants.map((v) => v.color))],
    variants,
    stock: Number(dto.stock ?? variants.reduce((sum, v) => sum + v.stock, 0)),
    description: dto.description || "",
  };
}

const NAME_PREFIX = { Filipina: "Filipina", Pantalones: "Pantalón", "Prendas de abrigo": "" };
const CUT_LABEL = { Hombre: "Corte masculino", Mujer: "Corte femenil", Maternidad: "Corte materno", Unisex: "Corte unisex" };

// Nombre comercial legible
export function productName(p) {
  const prefix = NAME_PREFIX[p.garmentType] ?? p.garmentType;
  const base = prefix ? `${prefix} ${p.model}` : p.model;
  return p.gender === "Maternidad" ? `${base} Materno` : base;
}

export const cutLabel = (gender) => CUT_LABEL[gender] || gender;

// Prenda visible en filtros
export const garmentOf = (p) => (p.garmentType === "Prendas de abrigo" ? p.model : p.garmentType);

const GARMENT_LABEL = { Filipina: "Filipinas", "Cubre polvos": "Cubrepolvos", "Prendas de abrigo": "Prendas de abrigo" };
export const garmentLabel = (value) => GARMENT_LABEL[value] || value;

const TYPE_LABEL = { Filipina: "Filipinas", Pantalones: "Pantalones", "Prendas de abrigo": "Abrigo" };
export const typeLabel = (p) => TYPE_LABEL[p.garmentType] || p.garmentType;
export const colorsOf = (p) => (p.colors.length ? p.colors : [...new Set(p.variants.map((v) => v.color).filter(Boolean))]);

// Codigo hexadecimal guardado en la tabla colores
export const colorHexOf = (p, color) => p.variants.find((v) => v.color === color && v.colorHex)?.colorHex || "";

const prices = (p) => p.variants.map((v) => v.price).filter((n) => n > 0);
export const minPrice = (p) => (prices(p).length ? Math.min(...prices(p)) : 0);
export const maxPrice = (p) => (prices(p).length ? Math.max(...prices(p)) : 0);

// Variante exacta por color, talla y material
export function findVariant(p, { color, size, material } = {}) {
  return (
    p.variants.find(
      (v) => v.color === color && v.size === size && (!material || v.material === material),
    ) || null
  );
}

// Acepta lista o Page de Spring
export async function getProducts() {
  const data = await api.get(ENDPOINTS.products.list, { auth: false });
  const list = Array.isArray(data) ? data : data?.content || [];
  return list.map(toProduct);
}

export async function getProduct(code) {
  return toProduct(await api.get(ENDPOINTS.products.detail(code), { auth: false }));
}

// Generos, prendas, lineas, materiales, colores y tallas
export function getCatalogs() {
  return api.get(ENDPOINTS.catalogs, { auth: false });
}
