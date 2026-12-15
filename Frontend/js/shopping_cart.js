
// Clave compartida con purchase_details.js.
const CART_STORAGE_KEY = "pure_shopping_cart";

document.addEventListener("DOMContentLoaded", () => {
    renderCart();
    initializeCartActions();
});

// Recupera los productos almacenados en localStorage.
function getCartItems() {
    try {
        const storedItems = localStorage.getItem(CART_STORAGE_KEY);
        const parsedItems = storedItems ? JSON.parse(storedItems) : [];

        return Array.isArray(parsedItems) ? parsedItems : [];

    } catch (error) {
        console.error("No se pudo recuperar el carrito:", error);
        return [];
    }
}

// Guarda los cambios realizados en el carrito.
function saveCartItems(items) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

// Construye visualmente los productos del carrito.
function renderCart() {
    const items = getCartItems();

    const container = document.querySelector("#cart-items");
    const content = document.querySelector("#cart-content");
    const emptyState = document.querySelector("#empty-cart");

    if (!container || !content || !emptyState) return;

    // Limpia el contenido anterior para evitar duplicaciones visuales.
    container.innerHTML = "";

    const isEmpty = items.length === 0;

    content.hidden = isEmpty;
    emptyState.hidden = !isEmpty;

    if (!isEmpty) {
        items.forEach((item, index) => {
            const cartElement = createCartItemElement(item, index);
            container.appendChild(cartElement);
        });
    }

    updateCartSummary(items);

    const totalQuantity = items.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    updateCartCounter(totalQuantity);
}

// Crea la estructura HTML de cada producto agregado.
function createCartItemElement(item, index) {

    const article = document.createElement("article");
    article.className = "cart-item";

    // Imagen en miniatura del producto.
    const image = document.createElement("img");

    image.className = "cart-item-image";
    image.src = item.image || "../assets/images/shopping/task1.png";
    image.alt = item.name || "Producto";

    // Si la imagen no existe, utiliza una imagen de respaldo.
    image.onerror = () => {
        image.src = "../assets/images/shopping/task1.png";
    };

    // Información general del producto.
    const information = document.createElement("div");
    information.className = "cart-item-information";

    const category = document.createElement("p");
    category.className = "cart-item-category";
    category.textContent = item.category || "PURE";

    const name = document.createElement("h3");
    name.textContent = item.name || "Producto";

    const description = document.createElement("p");
    description.className = "cart-item-description";
    description.textContent = item.description || "";

    const details = document.createElement("p");
    details.className = "cart-item-details";

    details.textContent =
        `Color: ${item.color || "—"} · Talla: ${item.size || "—"}`;

    const material = document.createElement("p");
    material.className = "cart-item-material";

    material.textContent = `Material: ${item.material || "—"}`;

    information.append(
        category,
        name,
        description,
        details,
        material
    );

    // Controles de precio y cantidad.
    const controls = document.createElement("div");
    controls.className = "cart-item-controls";

    const price = document.createElement("p");
    price.className = "cart-item-price";
    price.textContent = formatCurrency(item.price);

    const quantityLabel = document.createElement("label");
    quantityLabel.className = "quantity-label";
    quantityLabel.textContent = "Cantidad";

    const quantityInput = document.createElement("input");

    quantityInput.type = "number";
    quantityInput.min = "1";
    quantityInput.max = "99";
    quantityInput.value = String(
        Math.max(1, Number(item.quantity) || 1)
    );

    quantityInput.className = "cart-quantity-input";

    quantityInput.setAttribute(
        "aria-label",
        `Cantidad de ${item.name || "producto"}`
    );

    quantityInput.addEventListener("change", () => {
        updateItemQuantity(index, quantityInput.value);
    });

    quantityLabel.appendChild(quantityInput);

    // Calcula el importe correspondiente a esta línea.
    const lineTotal = document.createElement("p");

    lineTotal.className = "cart-item-line-total";

    lineTotal.textContent =
        `Total: ${formatCurrency(Number(item.price) * Number(item.quantity))}`;

    // Botón para eliminar un producto específico.
    const removeButton = document.createElement("button");

    removeButton.type = "button";
    removeButton.className = "remove-item-button";
    removeButton.textContent = "Eliminar";

    removeButton.addEventListener("click", () => {
        removeItem(index);
    });

    controls.append(
        price,
        quantityLabel,
        lineTotal,
        removeButton
    );

    article.append(
        image,
        information,
        controls
    );

    return article;
}

// Actualiza la cantidad de un producto y recalcula los importes.
function updateItemQuantity(index, value) {
    const items = getCartItems();

    const quantity = Number.parseInt(value, 10);

    if (!items[index]) return;

    items[index].quantity = Number.isInteger(quantity)
        ? Math.min(99, Math.max(1, quantity))
        : 1;

    saveCartItems(items);

    renderCart();
}

// Elimina únicamente el producto seleccionado.
function removeItem(index) {
    const items = getCartItems();

    items.splice(index, 1);

    saveCartItems(items);

    renderCart();
}

// Configura las acciones generales del carrito.
function initializeCartActions() {

    const clearButton = document.querySelector("#clear-cart");

    clearButton?.addEventListener("click", () => {

        saveCartItems([]);

        renderCart();

    });
}

// Calcula el subtotal y el total de todos los productos.
function updateCartSummary(items) {

    const subtotal = items.reduce(
        (sum, item) =>
            sum + Number(item.price || 0) * Number(item.quantity || 0),
        0
    );

    const quantity = items.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    const subtotalElement = document.querySelector("#cart-subtotal");
    const totalElement = document.querySelector("#cart-total");
    const countElement = document.querySelector("#cart-item-count");

    if (subtotalElement) {
        subtotalElement.textContent = formatCurrency(subtotal);
    }

    if (totalElement) {
        totalElement.textContent = formatCurrency(subtotal);
    }

    if (countElement) {
        countElement.textContent =
            `${quantity} ${quantity === 1 ? "artículo" : "artículos"}`;
    }
}

// Actualiza el contador del carrito en el navbar.
function updateCartCounter(total) {

    const counter = document.querySelector(
        "[data-cart-count], #cart-count, .cart-count"
    );

    if (!counter) return;

    counter.textContent = String(total);

    counter.hidden = total === 0;
}

// Convierte los importes al formato de moneda mexicana.
function formatCurrency(amount) {

    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN"
    }).format(Number(amount) || 0);

}
