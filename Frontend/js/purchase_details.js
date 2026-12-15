
// Clave compartida entre el detalle del producto y la página del carrito.
const CART_STORAGE_KEY = "pure_shopping_cart";

// Datos del producto que se está configurando.
const currentProduct = {
    id: "filipina-ares",
    name: "Filipina Ares",
    category: "Corte masculino / Filipinas",
    description: "Un esencial de líneas limpias. Cuello en V, manga corta y bolsillos frontales para una silueta profesional que acompaña cada movimiento.",
    image: "../assets/images/shopping/task1.png",
    price: 550
};

document.addEventListener("DOMContentLoaded", () => {
    initializeProductGallery();
    initializePurchaseForm();
    updateCartCounter();
});

// Cambia la imagen principal cuando el usuario selecciona una miniatura.
function initializeProductGallery() {
    const mainImage = document.querySelector("#main-product-image");
    const thumbnailButtons = document.querySelectorAll(".thumbnail-button");

    thumbnailButtons.forEach((button) => {
        button.addEventListener("click", () => {
            if (!mainImage || !button.dataset.image) return;

            mainImage.src = button.dataset.image;

            thumbnailButtons.forEach((item) => {
                item.classList.remove("is-active");
            });

            button.classList.add("is-active");
        });
    });
}

// Configura los selectores y los controles de cantidad.
function initializePurchaseForm() {
    const form = document.querySelector("#purchase-form");
    const quantityInput = document.querySelector("#quantity");
    const decreaseButton = document.querySelector("#quantity-decrease");
    const increaseButton = document.querySelector("#quantity-increase");

    if (!form || !quantityInput) return;

    decreaseButton?.addEventListener("click", () => {
        quantityInput.value = Math.max(1, getQuantity() - 1);
    });

    increaseButton?.addEventListener("click", () => {
        quantityInput.value = Math.min(99, getQuantity() + 1);
    });

    quantityInput.addEventListener("change", () => {
        quantityInput.value = getQuantity();
    });

    // Actualiza visualmente el color seleccionado.
    document.querySelectorAll('input[name="color"]').forEach((input) => {
        input.addEventListener("change", () => {
            document.querySelector("#selected-color-label").textContent = input.value;
        });
    });

    // Actualiza visualmente la talla seleccionada.
    document.querySelectorAll('input[name="size"]').forEach((input) => {
        input.addEventListener("change", () => {
            document.querySelector("#selected-size-label").textContent = input.value;
        });
    });

    // Captura las características elegidas y agrega el producto al carrito.
    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const selectedColor = document.querySelector('input[name="color"]:checked');
        const selectedSize = document.querySelector('input[name="size"]:checked');
        const selectedMaterial = document.querySelector("#material-select");

        if (!selectedColor || !selectedSize || !selectedMaterial) {
            showPurchaseFeedback("Selecciona color, talla y material.", true);
            return;
        }

        const cartItem = {
            id: currentProduct.id,
            name: currentProduct.name,
            category: currentProduct.category,
            description: currentProduct.description,
            image: currentProduct.image,
            color: selectedColor.value,
            colorHex: selectedColor.dataset.hex || "",
            size: selectedSize.value,
            material: selectedMaterial.value,
            price: currentProduct.price,
            quantity: getQuantity()
        };

        if (addItemToCart(cartItem)) {
            showPurchaseFeedback("¡Producto agregado al carrito!", false);
            updateCartCounter();
        } else {
            showPurchaseFeedback("No fue posible guardar el producto. Intenta nuevamente.", true);
        }
    });
}

// Valida la cantidad seleccionada.
function getQuantity() {
    const input = document.querySelector("#quantity");
    const quantity = Number.parseInt(input?.value, 10);

    if (!Number.isInteger(quantity) || quantity < 1) return 1;

    return Math.min(quantity, 99);
}

// Recupera los productos almacenados.
function getCartItems() {
    try {
        const storedItems = localStorage.getItem(CART_STORAGE_KEY);
        const parsedItems = storedItems ? JSON.parse(storedItems) : [];

        return Array.isArray(parsedItems) ? parsedItems : [];
    } catch (error) {
        console.error("Error al leer el carrito:", error);
        return [];
    }
}

// Agrega el producto o acumula su cantidad si tiene las mismas características.
function addItemToCart(newItem) {
    try {
        const cartItems = getCartItems();

        const existingItem = cartItems.find((item) =>
            item.id === newItem.id &&
            item.color === newItem.color &&
            item.size === newItem.size &&
            item.material === newItem.material
        );

        if (existingItem) {
            existingItem.quantity =
                Number(existingItem.quantity) + newItem.quantity;
        } else {
            cartItems.push(newItem);
        }

        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));

        return true;
    } catch (error) {
        console.error("Error al guardar el carrito:", error);
        return false;
    }
}

// Actualiza el contador del carrito cuando existe en el navbar.
function updateCartCounter() {
    const counter = document.querySelector(
        "[data-cart-count], #cart-count, .cart-count"
    );

    if (!counter) return;

    const total = getCartItems().reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    counter.textContent = String(total);
    counter.hidden = total === 0;
}

// Muestra mensajes de confirmación o error al usuario.
function showPurchaseFeedback(message, isError) {
    const feedback = document.querySelector("#purchase-feedback");

    if (!feedback) return;

    feedback.textContent = message;
    feedback.classList.toggle("is-error", isError);
    feedback.classList.toggle("is-success", !isError);
}

//Muestra señalamiento de la talla en la guía detalle de tallas 

const radiosTalla = document.querySelectorAll('input[name="size"]');
const filasTalla = document.querySelectorAll('.fila-talla');

function resaltarTalla(tallaSeleccionada) {
  filasTalla.forEach((fila) => {
    // Busca el <span> vacío dentro de esa fila
    const etiquetaSpan = fila.querySelector("span");

    if (fila.dataset.talla === tallaSeleccionada) {
      fila.style.backgroundColor = "#D9AC73";
      etiquetaSpan.textContent = "Seleccionada"; // Agrega el texto al span
    } else {
      fila.style.backgroundColor = "transparent";
      etiquetaSpan.textContent = ""; // Borra el texto en las demás filas
    }
  });
}

// Escucha el cambio en cada radio button
radiosTalla.forEach((radio) => {
  radio.addEventListener("change", (evento) => {
    resaltarTalla(evento.target.value);
  });
});

// Marca la talla inicial (M) al cargar la página
const tallaInicial = document.querySelector('input[name="size"]:checked');
if (tallaInicial) {
  resaltarTalla(tallaInicial.value);
}
