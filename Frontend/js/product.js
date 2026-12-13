import { catalogo } from "./catalog.js";

const STORAGE_KEY = "catalogo_pure";
const SELECTED_PRODUCT_KEY = "producto_seleccionado_pure";
const DETALLE_URL = "./shopping_cart.html";

const COLORES_HEX = {
    Blanco: "#ffffff",
    Negro: "#141414",
    "Azul petróleo": "#2c3542",
    "Azul marino": "#1b293b",
    "Verde botella": "#1b4332",
    "Verde bandera": "#006847",
    "Verde militar": "#4b5320",
    "Verde menta": "#95d5b2",
};

function formatearCorte(genero) {
    if (genero === "Hombre") return "Corte masculino";
    if (genero === "Mujer") return "Corte femenino";
    return genero;
}

function formatearPrecio(precio) {
    return `$${Number(precio).toFixed(2)} MXN`;
}

function obtenerCatalogoLocal() {
    if (!localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(catalogo));
    }
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

function renderizarProductos() {
    const contenedor = document.getElementById("Products");
    if (!contenedor) return;

    const productos = obtenerCatalogoLocal();
    contenedor.innerHTML = "";

    const number_products = document.getElementById("number_products");
    number_products.textContent = `${catalogo.length} productos`;

    productos.forEach((producto) => {
        const coloresUnicos = [...new Set(producto.variantes.map((v) => v.color))];
        const precioInicial =
            producto.variantes.length > 0 ? producto.variantes[0].precio : 0;
        const corteTexto = formatearCorte(producto.genero);

        const puntosColorHTML = coloresUnicos
            .map((color) => {
                const hex = COLORES_HEX[color] || "#888888";
                return `
                    <span
                        class="pure-product-card__swatch"
                        style="background-color: ${hex};"
                        title="${color}"
                        aria-hidden="true"
                    ></span>
                `;
            })
            .join("");

        const col = document.createElement("div");
        col.className = "col";

        col.innerHTML = `
            <a href="${DETALLE_URL}?id=${encodeURIComponent(producto.id)}" 
               class="pure-product-card-link text-decoration-none d-block h-100"
               data-id="${producto.id}">
                <article class="pure-product-card h-100">
                    <div class="pure-product-card__img-wrapper">
                        <img
                            class="pure-product-card__img"
                            src="${producto.img}"
                            alt="${producto.tipoPrenda} ${producto.modelo}"
                            loading="lazy"
                        />
                    </div>
                    <div class="pure-product-card__body">
                        <p class="pure-product-card__meta">
                            ${corteTexto} · ${producto.tipoPrenda}
                        </p>
                        <h3 class="pure-product-card__title">
                            ${producto.modelo}
                        </h3>
                        <p class="pure-product-card__price">
                            ${formatearPrecio(precioInicial)}
                        </p>
                        <div class="pure-product-card__colors" aria-label="Colores disponibles">
                            ${puntosColorHTML}
                        </div>
                    </div>
                </article>
            </a>
        `;

        const linkCard = col.querySelector(".pure-product-card-link");
        linkCard.addEventListener("click", () => {
            localStorage.setItem(SELECTED_PRODUCT_KEY, JSON.stringify(producto));
        });

        contenedor.appendChild(col);
    });
}

function configurarRestablecerFiltros() {
    const contenedorFiltros = document.querySelector(".CatalogoLayout aside");
    if (!contenedorFiltros) return;

    const botones = contenedorFiltros.querySelectorAll("button");
    const btnRestablecer = Array.from(botones).find((btn) =>
        btn.textContent.trim().toLowerCase().includes("restablecer"),
    );

    if (!btnRestablecer) return;

    btnRestablecer.addEventListener("click", (e) => {
        e.preventDefault();

        const checkboxes = contenedorFiltros.querySelectorAll(
            'input[type="checkbox"]',
        );
        checkboxes.forEach((checkbox) => {
            checkbox.checked = false;
            checkbox.blur();
        });

        btnRestablecer.blur();
    });
}

document.addEventListener("DOMContentLoaded", () => {
    renderizarProductos();
    configurarRestablecerFiltros();
});