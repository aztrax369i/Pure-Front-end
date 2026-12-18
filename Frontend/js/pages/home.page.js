// Precios vigentes en la portada
import { $$ } from "../core/dom.js";
import { getProducts } from "../services/product.service.js";
import { priceLabel } from "../components/product-card.js";

async function syncPrices() {
  const cards = $$("[data-product-id]");
  if (!cards.length) return;
  try {
    const products = await getProducts();
    cards.forEach((card) => {
      const product = products.find((p) => p.id === card.dataset.productId);
      const price = card.querySelector("[data-price]");
      if (product && price) price.textContent = priceLabel(product);
    });
  } catch (error) {
    // Conserva el precio estatico
    console.warn("No se pudieron actualizar precios", error);
  }
}

syncPrices();
