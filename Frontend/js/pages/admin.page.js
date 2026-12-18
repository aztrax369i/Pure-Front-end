// Panel de administracion PURE conectado a Pure-api
import { isAdmin, getUser, rememberReturnUrl } from "../core/session.js";
import { getProducts, getCatalogs, toProduct, findVariant } from "../services/product.service.js";
import * as adminApi from "../services/admin.service.js";
import { validateImage, uploadProductImage } from "../services/upload.service.js";

// Solo entra una sesion con rol ADMIN
function guardAdmin() {
  if (isAdmin()) return getUser().email;
  window.PURE_REDIRECTING = true;
  rememberReturnUrl();
  window.location.replace("./iniciar-sesion.html?motivo=admin");
  return null;
}

const ADMIN = guardAdmin();

if (ADMIN) (function () {
  // Configuracion
  const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
  const LOW_STOCK = 10;

  // Estado del pago y del envio como lo muestra el panel
  const PAYMENT = {
    paid: { txt: "Pagado", cls: "done" },
    pending: { txt: "Pago pendiente", cls: "wait" },
    cancelled: { txt: "Pago cancelado", cls: "cancel" },
    refunded: { txt: "Reembolsado", cls: "cancel" },
  };
  const SHIPPING = {
    toShip: { txt: "Por enviar", cls: "pend" },
    shipped: { txt: "Enviado", cls: "sent" },
    delivered: { txt: "Entregado", cls: "done" },
    cancelled: { txt: "Envío cancelado", cls: "cancel" },
  };
  // Codigos de pagos.estado_pago y pedidos.estado
  const PAYMENT_BY_CODE = { COMPLETADO: "paid", FALLIDO: "cancelled", REEMBOLSADO: "refunded" };
  const SHIPPING_BY_CODE = { ENVIADO: "shipped", ENTREGADO: "delivered", CANCELADO: "cancelled" };

  // Campos de la API y su control en el formulario de producto
  const PRODUCT_FIELDS = {
    name: "#prodNombre",
    genderId: "#prodGenero",
    garmentTypeId: "#prodCategoria",
    categoryId: "#prodLinea",
    materials: "#prodMaterial",
    colors: "#prodColores",
    sizes: "#prodTallas",
    price: "#prodPrecio",
    stock: "#prodStock",
    imageUrl: "#prodImagenArchivo",
    file: "#prodImagenArchivo",
    description: "#prodDescripcion",
  };

  const ICON = {
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>',
    garment:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3l4 3 4-3 5 2-2 6-3-1v11H8V10l-3 1-2-6z"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
  };

  // OrderResponse de la API a modelo de vista
  function toOrder(o) {
    return {
      id: o.id,
      code: o.code || `PU-${o.id}`,
      customer: o.customer || "",
      origin: o.origin === "store" ? "store" : "panel",
      date: o.date || "",
      total: Number(o.total) || 0,
      payment: PAYMENT_BY_CODE[o.paymentStatus] || "pending",
      shipping: SHIPPING_BY_CODE[o.status] || "toShip",
      items: o.items || [],
    };
  }

  const fullName = (p) => (p ? [p.garmentType, p.model].filter(Boolean).join(" ") : "");
  const colorPrice = (p, color) => {
    const prices = p.variants.filter((v) => v.color === color).map((v) => v.price);
    return prices.length ? Math.min(...prices) : minPriceOf(p);
  };
  const minPriceOf = (p) => (p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0);

  // Datos en memoria, la fuente es la base de datos
  let products = [];
  let orders = [];
  let catalogs = { genders: [], garmentTypes: [], categories: [], materials: [], colors: [], sizes: [] };
  const sizeNames = () => (catalogs.sizes.length ? catalogs.sizes.map((s) => s.name) : DEFAULT_SIZES);

  async function loadAll() {
    const [productList, orderList, catalogData] = await Promise.all([
      getProducts(),
      adminApi.getOrders(),
      getCatalogs(),
    ]);
    products = productList;
    orders = (orderList || []).map(toOrder);
    catalogs = { ...catalogs, ...catalogData };
  }
  async function reloadProducts() {
    products = await getProducts();
  }
  async function reloadCatalogs() {
    catalogs = { ...catalogs, ...(await getCatalogs()) };
  }

  // Resumen de un pedido
  const summary = (o) => {
    const pieces = o.items.reduce((a, i) => a + i.quantity, 0);
    const first = o.items[0] || {};
    const extra = o.items.length > 1 ? ` +${o.items.length - 1}` : "";
    const name = [first.garmentType, first.model].filter(Boolean).join(" ") || "Producto";
    const detail = [first.size, first.color].filter(Boolean).join(" · ");
    return { name: `${name}${extra}`, pieces, detail };
  };

  let activeTab = "inventario";
  let editingCode = null;
  let editingStock = null;
  let confirmedAction = null;
  let saving = false;

  // Utilidades
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const money = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  });
  const fmtMoney = (n) => money.format(n).replace("MX", "");
  const pad = (n) => String(n).padStart(2, "0");
  const monthKey = (offset = 0) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offset);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const fmtDate = (iso) =>
    iso
      ? new Date(iso + "T12:00:00").toLocaleDateString("es-MX", {
          day: "numeric",
          month: "short",
        })
      : "";
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const stockState = (s) =>
    s === 0
      ? { txt: "Agotado", cls: "out" }
      : s <= LOW_STOCK
        ? { txt: "Stock bajo", cls: "low" }
        : { txt: "Activo", cls: "" };
  const orderActive = (o) => o.payment !== "cancelled" && o.payment !== "refunded";
  // Ruta relativa desde pages
  const imagePath = (url) => {
    const u = String(url || "").trim();
    if (!u || /^(https?:|data:|blob:|\/|\.\.\/)/i.test(u)) return u;
    return "../" + u.replace(/^\.\//, "");
  };
  const thumb = (url) => {
    const src = imagePath(url);
    return `<div class="pure-thumb">${src ? `<img src="${esc(src)}" alt="" loading="lazy" data-fallback>` : ICON.garment}</div>`;
  };
  const splitList = (text) => [
    ...new Set(
      String(text || "")
        .split(",")
        .map((c) => c.trim().replace(/\s+/g, " "))
        .filter(Boolean)
        .map((c) => c.charAt(0).toUpperCase() + c.slice(1)),
    ),
  ];

  // Sustituye imagenes rotas por icono
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || !img.hasAttribute("data-fallback")) return;
      img.replaceWith(document.createRange().createContextualFragment(ICON.garment));
    },
    true,
  );

  function toast(msg, ms = 2800) {
    const t = $("#pureToast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), ms);
  }

  // Respuestas 401 y 403 regresan al inicio de sesion
  function handleError(error, fallback) {
    if (error?.status === 401) {
      window.PURE_REDIRECTING = true;
      rememberReturnUrl();
      window.location.replace("./iniciar-sesion.html?motivo=expirada");
      return;
    }
    if (error?.status === 403) {
      window.PURE_REDIRECTING = true;
      rememberReturnUrl();
      window.location.replace("./iniciar-sesion.html?motivo=admin");
      return;
    }
    toast(error?.message || fallback, 6000);
  }

  // Ventanas modales
  const hasBS = () => !!(window.bootstrap && window.bootstrap.Modal);
  function openModal(id) {
    const el = document.getElementById(id);
    if (hasBS()) bootstrap.Modal.getOrCreateInstance(el).show();
    else {
      el.classList.add("pure-fallback");
      el.removeAttribute("aria-hidden");
    }
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (hasBS()) bootstrap.Modal.getOrCreateInstance(el).hide();
    else {
      el.classList.remove("pure-fallback");
      el.setAttribute("aria-hidden", "true");
    }
  }
  function confirmAction({ eyebrow = "Confirmar", title, text, button = "Confirmar", onOk }) {
    $("#modalConfirmarEyebrow").textContent = eyebrow;
    $("#modalConfirmarTitulo").textContent = title.replace(/-/g, "\u2011");
    $("#modalConfirmarTexto").innerHTML = text;
    $("#btnConfirmar").textContent = button;
    confirmedAction = onOk;
    openModal("modalConfirmar");
  }

  // Indicadores
  function renderKPIs() {
    const monthSales = (k) =>
      orders.filter((o) => o.payment === "paid" && o.date.startsWith(k)).reduce((a, o) => a + o.total, 0);
    const current = monthSales(monthKey(0));
    const previous = monthSales(monthKey(-1));
    const paidThisMonth = orders.filter((o) => o.payment === "paid" && o.date.startsWith(monthKey(0))).length;
    $("#kpiVentas").textContent = fmtMoney(current);
    let meta;
    if (previous > 0) {
      const d = ((current - previous) / previous) * 100;
      meta = `<b>${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(1)}%</b> vs. mes anterior · MXN`;
    } else {
      meta = paidThisMonth
        ? `${paidThisMonth} pedido${paidThisMonth === 1 ? "" : "s"} pagado${paidThisMonth === 1 ? "" : "s"} este mes`
        : "Sin ventas registradas este mes";
    }
    $("#kpiVentasMeta").innerHTML = meta;

    const toShip = orders.filter((o) => orderActive(o) && o.shipping === "toShip");
    const unpaid = toShip.filter((o) => o.payment === "pending").length;
    $("#kpiPendientes").textContent = toShip.length;
    const pendingMeta = $("#kpiPendientesMeta");
    pendingMeta.textContent = !toShip.length
      ? "Nada pendiente por enviar"
      : unpaid
        ? `${unpaid} con pago pendiente`
        : "Listos para preparar";
    pendingMeta.classList.toggle("pure-kpi__meta--alert", toShip.length > 0);

    const active = products.filter((p) => p.stock > 0).length;
    const soldOut = products.length - active;
    $("#kpiActivos").textContent = active;
    $("#kpiActivosMeta").textContent = `de ${products.length} en catálogo · ${soldOut} agotado${soldOut === 1 ? "" : "s"}`;
    $$("[data-pending-count]").forEach((el) => {
      el.textContent = toShip.length;
    });
  }

  // Acciones disponibles segun el pago y el envio
  function orderActions(o) {
    if (!orderActive(o) || o.shipping === "delivered") return { primary: null, menu: [] };
    if (o.payment === "pending")
      return {
        primary: ["Cobrar", "PAY"],
        menu: [["Cancelar pago", "CANCEL_PAYMENT", true]],
      };
    // Pedido pagado
    if (o.shipping === "toShip")
      return {
        primary: ["Enviar", "SHIP"],
        menu: [
          ["Cancelar envío", "CANCEL_SHIPPING", true],
          ["Cancelar pago (reembolso)", "CANCEL_PAYMENT", true],
        ],
      };
    if (o.shipping === "shipped")
      return {
        primary: ["Entregado", "DELIVER"],
        menu: [["Cancelar envío", "CANCEL_SHIPPING", true]],
      };
    if (o.shipping === "cancelled")
      return {
        primary: ["Reprogramar", "RESCHEDULE"],
        menu: [["Cancelar pago (reembolso)", "CANCEL_PAYMENT", true]],
      };
    return { primary: null, menu: [] };
  }

  // Tabla
  function renderTable() {
    const q = $("#buscador").value.trim().toLowerCase();
    const head = $("#tablaHead"),
      body = $("#tablaBody");

    if (activeTab === "inventario") {
      head.innerHTML =
        '<tr><th class="c-thumb"><span class="visually-hidden">Imagen</span></th><th>Producto</th><th>Precio</th><th>Stock / Estado</th><th>Acciones</th></tr>';
      const rows = products.filter(
        (p) =>
          !q ||
          fullName(p).toLowerCase().includes(q) ||
          p.gender.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q),
      );
      if (!products.length) {
        body.innerHTML =
          '<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Tu catálogo está vacío.<br><button type="button" class="btn btn-pure btn-pure-red" data-go="agregar">+ Agregar producto</button></td></tr>';
      } else if (!rows.length) {
        body.innerHTML = `<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Sin resultados para “${esc(q)}”.</td></tr>`;
      } else {
        body.innerHTML = rows
          .map((p) => {
            const e = stockState(p.stock);
            const ranged = new Set(p.variants.map((v) => v.price)).size > 1;
            return `<tr class="${p.id === editingCode ? "is-editing" : ""}">
            <td class="c-thumb">${thumb(p.image)}</td>
            <td class="c-main"><div class="pure-name">${esc(fullName(p))}</div><div class="pure-meta">${esc(p.gender)} · ${esc(p.sizes.join(" "))} · ${p.colors.length} color${p.colors.length === 1 ? "" : "es"}</div></td>
            <td class="c-sub1"><span class="pure-price">${ranged ? "desde " : ""}${fmtMoney(minPriceOf(p))}</span></td>
            <td class="c-sub2"><span class="pure-stock"><b>${p.stock}</b><span class="pure-badge ${e.cls}">${e.txt}</span></span></td>
            <td class="c-act"><span class="pure-actions">
              <button type="button" class="pure-act" data-edit="${esc(p.id)}" aria-label="Editar ${esc(fullName(p))}" title="Editar">${ICON.edit}</button>
              <button type="button" class="pure-act del" data-del="${esc(p.id)}" aria-label="Eliminar ${esc(fullName(p))}" title="Eliminar">${ICON.del}</button>
            </span></td></tr>`;
          })
          .join("");
      }
      $("#tablaConteo").textContent = `Mostrando ${rows.length} de ${products.length} productos`;
      $(".pure-legend").style.visibility = "visible";
    } else {
      head.innerHTML =
        '<tr><th class="c-thumb"><span class="visually-hidden">Producto</span></th><th>Pedido</th><th>Total</th><th>Pago / Envío</th><th>Acciones</th></tr>';
      const rows = orders.filter(
        (o) =>
          !q ||
          o.code.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.items.some((i) => `${i.garmentType} ${i.model}`.toLowerCase().includes(q)),
      );
      if (!orders.length) {
        body.innerHTML =
          '<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Aún no hay pedidos. Las ventas aparecerán aquí.<br><button type="button" class="btn btn-pure btn-pure-outline" data-go="pedido">Registrar primer pedido</button></td></tr>';
      } else if (!rows.length) {
        body.innerHTML = `<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Sin pedidos para “${esc(q)}”.</td></tr>`;
      } else {
        body.innerHTML = rows
          .map((o) => {
            const r = summary(o);
            const a = orderActions(o);
            const actions = a.primary
              ? `<span class="pure-row-actions">
                 <button type="button" class="pure-act txt" data-order="${o.id}" data-do="${a.primary[1]}">${a.primary[0]}</button>
                 ${
                   a.menu.length
                     ? `<button type="button" class="pure-act" data-menu="${o.id}" aria-haspopup="true" aria-expanded="false" aria-label="Más acciones para #${esc(o.code)}">${ICON.more}</button>
                 <div class="pure-menu" id="menu-${o.id}" role="menu">${a.menu.map(([t, act, danger]) => `<button type="button" role="menuitem" class="${danger ? "danger" : ""}" data-order="${o.id}" data-do="${act}">${t}</button>`).join("")}</div>`
                     : ""
                 }
               </span>`
              : '<span class="pure-muted">—</span>';
            return `<tr>
            <td class="c-thumb">${thumb(o.items[0]?.imageUrl)}</td>
            <td class="c-main"><div class="pure-name">#${esc(o.code)} · ${esc(o.customer)}${o.origin === "store" ? ' <span class="pure-badge pure-badge--web">Tienda</span>' : ""}</div><div class="pure-meta">${fmtDate(o.date)} · ${esc(r.name)} × ${r.pieces}${r.detail ? ` · ${esc(r.detail)}` : ""}</div></td>
            <td class="c-sub1"><span class="pure-price">${fmtMoney(o.total)}</span></td>
            <td class="c-sub2"><span class="pure-badges"><span class="pure-badge ${(PAYMENT[o.payment] || PAYMENT.pending).cls}">${(PAYMENT[o.payment] || PAYMENT.pending).txt}</span><span class="pure-badge ${(SHIPPING[o.shipping] || SHIPPING.toShip).cls}">${(SHIPPING[o.shipping] || SHIPPING.toShip).txt}</span></span></td>
            <td class="c-act">${actions}</td></tr>`;
          })
          .join("");
      }
      $("#tablaConteo").textContent = `${rows.length} pedido${rows.length === 1 ? "" : "s"}`;
      $(".pure-legend").style.visibility = "hidden";
    }
  }

  function setTab(tab) {
    activeTab = tab;
    $$(".pure-tabs [data-tab]").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on);
    });
    $("#buscador").placeholder = tab === "inventario" ? "Buscar producto…" : "Buscar pedido o cliente…";
    $("#buscador").value = "";
    renderTable();
  }

  function renderAll() {
    renderGenders();
    renderGarmentTypes();
    renderCategories();
    renderMaterials();
    renderSizes();
    renderTable();
    renderKPIs();
  }

  // Acciones de pedidos
  async function runAction(id, action) {
    const order = orders.find((o) => o.id === Number(id));
    if (!order) return;
    const apply = async (message) => {
      try {
        const updated = toOrder(await adminApi.changeOrderStatus(order.id, action));
        orders = orders.map((o) => (o.id === updated.id ? updated : o));
        // Cancelar el pago devuelve piezas al stock
        if (action === "CANCEL_PAYMENT") await reloadProducts();
        renderTable();
        renderKPIs();
        toast(message);
      } catch (error) {
        handleError(error, "No se pudo actualizar el pedido.");
      }
    };

    switch (action) {
      case "PAY":
        apply(`Pago del pedido #${order.code} registrado.`);
        break;
      case "SHIP":
        apply(`Pedido #${order.code} marcado como enviado.`);
        break;
      case "DELIVER":
        apply(`Pedido #${order.code} entregado.`);
        break;
      case "RESCHEDULE":
        apply(`Envío del pedido #${order.code} reprogramado.`);
        break;
      case "CANCEL_SHIPPING":
        confirmAction({
          eyebrow: "Cancelar envío",
          title: `¿Cancelar el envío de #${order.code}?`,
          text: "El pedido se queda sin envío. Podrás reprogramarlo o reembolsar el pago después.",
          button: "Cancelar envío",
          onOk: () => apply(`Envío del pedido #${order.code} cancelado.`),
        });
        break;
      case "CANCEL_PAYMENT": {
        const refund = order.payment === "paid";
        const pieces = summary(order).pieces;
        confirmAction({
          eyebrow: refund ? "Reembolso" : "Cancelar pago",
          title: refund ? `¿Reembolsar el pedido #${order.code}?` : `¿Cancelar el pago de #${order.code}?`,
          text: `Se ${refund ? "reembolsarán" : "cancelarán"} <b>${fmtMoney(order.total)}</b>, el envío se cancela y se devuelven ${pieces} pieza${pieces === 1 ? "" : "s"} al stock. ${refund ? "El monto deja de contar en ventas." : ""}`,
          button: refund ? "Reembolsar" : "Cancelar pago",
          onOk: () => apply(`Pedido #${order.code} ${refund ? "reembolsado" : "cancelado"}.`),
        });
        break;
      }
    }
  }

  // Registrar pedido
  const selectedProduct = () => products.find((p) => p.id === $("#pedProducto").value);
  // Variante con stock suficiente para el color y la talla elegidos
  function selectedVariant(quantity = 1) {
    const p = selectedProduct();
    if (!p) return null;
    const color = $("#pedColor").value;
    const size = $("#pedTalla").value;
    const options = p.variants.filter((v) => v.color === color && v.size === size);
    return options.find((v) => v.stock >= quantity) || options[0] || null;
  }
  function openOrder() {
    const available = products.filter((p) => p.stock > 0);
    if (!available.length) {
      toast("Agrega un producto con stock antes de registrar un pedido.");
      return;
    }
    const f = $("#formPedido");
    f.reset();
    $$(".is-invalid", f).forEach((el) => el.classList.remove("is-invalid"));
    $("#pedProducto").innerHTML =
      '<option value="">Selecciona…</option>' +
      available
        .map((p) => `<option value="${esc(p.id)}">${esc(fullName(p))} · ${esc(p.gender)} · stock ${p.stock}</option>`)
        .join("");
    $("#pedTalla").innerHTML = '<option value="">—</option>';
    $("#pedColor").innerHTML = '<option value="">—</option>';
    $("#pedCantidad").value = 1;
    updateTotal();
    openModal("modalPedido");
    setTimeout(() => $("#pedCliente").focus(), 200);
  }
  function updateTotal() {
    const p = selectedProduct();
    const qty = Math.max(0, parseInt($("#pedCantidad").value, 10) || 0);
    const variant = selectedVariant(qty || 1);
    const unit = variant ? variant.price : p ? colorPrice(p, $("#pedColor").value) : 0;
    $("#pedTotal").textContent = fmtMoney(unit * qty);
    if (p) $("#pedCantidad").max = variant ? variant.stock : p.stock;
  }
  let registering = false;
  async function registerOrder(e) {
    e.preventDefault();
    if (registering) return;
    const p = selectedProduct();
    const qty = parseInt($("#pedCantidad").value, 10);
    const variant = selectedVariant(qty || 1);
    const max = variant ? variant.stock : p ? p.stock : 0;
    const checks = [
      [$("#pedCliente"), $("#pedCliente").value.trim().length >= 2],
      [$("#pedProducto"), !!p],
      [$("#pedTalla"), !!$("#pedTalla").value],
      [$("#pedColor"), !!$("#pedColor").value],
      [$("#pedCantidad"), !!variant && Number.isInteger(qty) && qty >= 1 && qty <= max],
    ];
    $("#pedCantidadError").textContent = variant
      ? `Entre 1 y ${variant.stock}.`
      : p && $("#pedColor").value && $("#pedTalla").value
        ? "Sin stock en ese color y talla."
        : "Cantidad no disponible.";
    let first = null;
    checks.forEach(([el, ok]) => {
      el.classList.toggle("is-invalid", !ok);
      if (!ok && !first) first = el;
    });
    if (first) {
      first.focus();
      return;
    }

    registering = true;
    try {
      const created = toOrder(
        await adminApi.createOrder({
          customerName: $("#pedCliente").value.trim(),
          paid: $("#pedPago").value === "pagado",
          items: [{ productId: variant.id, quantity: qty }],
        }),
      );
      orders = [created, ...orders.filter((o) => o.id !== created.id)];
      await reloadProducts();
      closeModal("modalPedido");
      setTab("pedidos");
      renderKPIs();
      toast(`Pedido #${created.code} registrado por ${fmtMoney(created.total)}.`);
    } catch (error) {
      handleError(error, "No se pudo registrar el pedido.");
    } finally {
      registering = false;
    }
  }

  // Tipos de prenda, tabla tipos_prendas
  function renderGarmentTypes() {
    const sel = $("#prodCategoria");
    const current = sel.value;
    sel.innerHTML =
      '<option value="">Selecciona…</option>' +
      catalogs.garmentTypes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    if (catalogs.garmentTypes.some((c) => String(c.id) === current)) sel.value = current;
    $("#listaCategorias").innerHTML = catalogs.garmentTypes.length
      ? catalogs.garmentTypes
          .map((c) => {
            const n = products.filter((p) => p.garmentTypeId === c.id).length;
            return `<li>${esc(c.name)} <small>${n}</small><button type="button" data-delcat="${c.id}" aria-label="Eliminar categoría ${esc(c.name)}" title="Eliminar">×</button></li>`;
          })
          .join("")
      : '<li class="pure-muted pure-chips__empty">Sin categorías. Agrega la primera.</li>';
  }
  async function addGarmentType(e) {
    e.preventDefault();
    const form = $("#formCategoria");
    const name = $("#catNombre").value.trim().replace(/\s+/g, " ");
    const exists = catalogs.garmentTypes.some((c) => c.name.toLowerCase() === name.toLowerCase());
    if (name.length < 2 || exists) {
      $("#catError").textContent = exists ? `“${name}” ya existe.` : "Escribe al menos 2 caracteres.";
      form.classList.add("has-error");
      $("#catNombre").focus();
      return;
    }
    try {
      await adminApi.createGarmentType(name);
      form.classList.remove("has-error");
      $("#catNombre").value = "";
      await reloadCatalogs();
      renderGarmentTypes();
      toast(`Categoría “${name}” agregada.`);
    } catch (error) {
      if (error?.status === 409 || error?.status === 400) {
        $("#catError").textContent = error.fieldErrors?.name || error.message;
        form.classList.add("has-error");
        return;
      }
      handleError(error, "No se pudo agregar la categoría.");
    }
  }
  function removeGarmentType(id) {
    const type = catalogs.garmentTypes.find((c) => String(c.id) === String(id));
    if (!type) return;
    const used = products.filter((p) => p.garmentTypeId === type.id).length;
    if (used) {
      toast(`No se puede eliminar: ${used} producto${used === 1 ? " usa" : "s usan"} “${type.name}”.`);
      return;
    }
    confirmAction({
      eyebrow: "Eliminar categoría",
      title: `¿Eliminar “${type.name}”?`,
      text: "La categoría dejará de aparecer en el formulario y en la tienda.",
      button: "Eliminar",
      onOk: async () => {
        try {
          await adminApi.deleteGarmentType(type.id);
          await reloadCatalogs();
          renderGarmentTypes();
          toast(`Categoría “${type.name}” eliminada.`);
        } catch (error) {
          handleError(error, "No se pudo eliminar la categoría.");
        }
      },
    });
  }

  // Catalogos del formulario de producto
  function fillSelect(sel, items) {
    const current = sel.value;
    sel.innerHTML =
      '<option value="">Selecciona…</option>' +
      items.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("");
    if (items.some((g) => String(g.id) === current)) sel.value = current;
  }
  const renderGenders = () => fillSelect($("#prodGenero"), catalogs.genders);
  const renderCategories = () => fillSelect($("#prodLinea"), catalogs.categories);
  function renderMaterials() {
    $("#listaMateriales").innerHTML = catalogs.materials.map((m) => `<option value="${esc(m.name)}">`).join("");
  }
  function renderSizes() {
    const checked = $$("#prodTallas input:checked").map((i) => i.value);
    $("#prodTallas").innerHTML = sizeNames()
      .map(
        (t) =>
          `<input type="checkbox" id="talla-${esc(t)}" value="${esc(t)}"${checked.includes(t) ? " checked" : ""}><label for="talla-${esc(t)}">${esc(t)}</label>`,
      )
      .join("");
  }

  // Formulario de producto
  function resetForm() {
    editingCode = null;
    editingStock = null;
    $("#formProducto").reset();
    $("#prodId").value = "";
    $$("#formProducto .is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    $("#formTitulo").textContent = "Nuevo producto.";
    $("#btnGuardar").textContent = "Guardar";
    $("#btnLimpiar").textContent = "Limpiar";
    $("#formAviso").classList.add("d-none");
    $("#descContador").textContent = "0";
    clearImage();
    renderTable();
  }
  function startEdit(code) {
    const p = products.find((x) => x.id === code);
    if (!p) return;
    resetForm();
    editingCode = code;
    // Stock de referencia, si no cambia se conserva el de cada variante
    editingStock = p.variants.length ? p.variants[0].stock : 0;
    $("#prodId").value = p.id;
    $("#prodNombre").value = p.model;
    $("#prodGenero").value = p.genderId ?? "";
    $("#prodCategoria").value = p.garmentTypeId ?? "";
    $("#prodLinea").value = p.categoryId ?? "";
    $("#prodMaterial").value = p.materials.join(", ");
    $("#prodColores").value = p.colors.join(", ");
    $("#prodPrecio").value = minPriceOf(p);
    $("#prodStock").value = editingStock;
    $("#prodImagen").value = p.image || "";
    paintImage();
    $("#prodDescripcion").value = p.description || "";
    $("#descContador").textContent = (p.description || "").length;
    $$("#prodTallas input").forEach((input) => {
      input.checked = p.sizes.includes(input.value);
    });
    $("#formTitulo").textContent = "Editar producto.";
    $("#btnGuardar").textContent = "Guardar cambios";
    $("#btnLimpiar").textContent = "Cancelar";
    const notice = $("#formAviso");
    notice.innerHTML = `Editando <b>${esc(fullName(p))}</b> · ID ${esc(p.id)}`;
    notice.classList.remove("d-none");
    renderTable();
    $("#formProducto").scrollIntoView({ block: "start" });
    $("#prodNombre").focus({ preventScroll: true });
  }

  // Imagen elegida del equipo
  let previewUrl = "";
  const imageFile = () => $("#prodImagenArchivo").files[0] || null;
  function releasePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";
  }
  function paintImage() {
    const file = imageFile();
    const path = $("#prodImagen").value;
    releasePreview();
    if (file && !validateImage(file)) previewUrl = URL.createObjectURL(file);
    const src = previewUrl || imagePath(path);
    const text = file ? `Nueva: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)` : path;
    $("#prodImagenThumb").innerHTML = src ? `<img src="${esc(src)}" alt="" data-fallback>` : ICON.garment;
    $("#prodImagenRuta").textContent = text;
    $("#prodImagenBoton").textContent = file || path ? "Cambiar foto" : "Elegir foto";
    $("#prodImagenVista").hidden = !file && !path;
  }
  function clearImage() {
    $("#prodImagenArchivo").value = "";
    $("#prodImagen").value = "";
    $("#prodImagenArchivo").classList.remove("is-invalid");
    paintImage();
  }
  function checkFile() {
    const input = $("#prodImagenArchivo");
    const error = validateImage(imageFile());
    if (error) $("#prodImagenError").textContent = error;
    input.classList.toggle("is-invalid", !!error);
    paintImage();
  }

  function validateProduct() {
    const f = {
      name: $("#prodNombre"),
      gender: $("#prodGenero"),
      colors: $("#prodColores"),
      garmentType: $("#prodCategoria"),
      category: $("#prodLinea"),
      materials: $("#prodMaterial"),
      price: $("#prodPrecio"),
      stock: $("#prodStock"),
      image: $("#prodImagenArchivo"),
    };
    const sizes = $$("#prodTallas input:checked").map((i) => i.value);
    const colors = splitList(f.colors.value);
    const materials = splitList(f.materials.value);
    const checks = [
      [f.name, f.name.value.trim().length >= 2],
      [f.gender, !!f.gender.value],
      [f.garmentType, !!f.garmentType.value],
      [f.category, !!f.category.value],
      [f.materials, materials.length > 0],
      [f.price, Number(f.price.value) > 0],
      [f.stock, f.stock.value !== "" && Number.isInteger(Number(f.stock.value)) && Number(f.stock.value) >= 0],
      [f.image, !validateImage(imageFile())],
      [f.colors, colors.length > 0],
      [$("#prodTallas"), sizes.length > 0],
    ];
    let first = null;
    checks.forEach(([el, ok]) => {
      el.classList.toggle("is-invalid", !ok);
      if (!ok && !first) first = el;
    });
    if (first) {
      (first.matches("input,select,textarea") ? first : first.querySelector("input")).focus();
      return null;
    }
    const stock = Number(f.stock.value);
    return {
      name: f.name.value.trim(),
      genderId: Number(f.gender.value),
      garmentTypeId: Number(f.garmentType.value),
      categoryId: Number(f.category.value),
      materials,
      colors,
      sizes,
      price: Number(f.price.value),
      stock,
      // En edicion solo se reemplaza el stock de todas las variantes si se cambio el valor
      applyStockToAll: editingCode ? stock !== editingStock : true,
      imageUrl: $("#prodImagen").value.trim() || null,
      description: $("#prodDescripcion").value.trim(),
    };
  }

  // Marca en rojo los campos que rechazo la API
  function showProductErrors(error) {
    let marked = false;
    Object.keys(error?.fieldErrors || {}).forEach((field) => {
      const selector = PRODUCT_FIELDS[field.replace(/\[\d+\].*$/, "")];
      if (!selector) return;
      $(selector).classList.add("is-invalid");
      marked = true;
    });
    return marked;
  }

  // Primero la imagen, luego el producto
  async function saveProduct(e) {
    if (e) e.preventDefault();
    if (saving) return;
    const payload = validateProduct();
    if (!payload) {
      toast("Revisa los campos marcados en rojo.");
      return;
    }
    const garment = catalogs.garmentTypes.find((c) => c.id === payload.garmentTypeId);
    const title = `${garment ? garment.name : ""} ${payload.name}`.trim();
    const btn = $("#btnGuardar");
    const btnText = btn.textContent;
    saving = true;
    btn.disabled = true;
    btn.textContent = "Guardando…";
    try {
      const file = imageFile();
      if (file) {
        payload.imageUrl = await uploadProductImage(file);
        // Si el producto falla, la imagen ya subida se reutiliza en el siguiente intento
        $("#prodImagen").value = payload.imageUrl;
        $("#prodImagenArchivo").value = "";
      }
      const saved = toProduct(
        editingCode ? await adminApi.updateProduct(editingCode, payload) : await adminApi.createProduct(payload),
      );
      toast(editingCode ? `“${title}” se actualizó en la tienda.` : `“${title}” ya aparece en el catálogo.`);
      await Promise.all([reloadProducts(), reloadCatalogs()]);
      if (!products.some((p) => p.id === saved.id)) products = [saved, ...products];
      resetForm();
      setTab("inventario");
      renderAll();
    } catch (error) {
      if (error?.status === 400 || error?.status === 409 || error?.status === 413 || error?.status === 415) {
        showProductErrors(error);
        toast(error.message || "Revisa los campos marcados en rojo.", 6000);
      } else {
        handleError(error, "No se pudo guardar el producto.");
      }
    } finally {
      saving = false;
      btn.disabled = false;
      btn.textContent = btnText;
      paintImage();
    }
  }
  function askDeleteProduct(code) {
    const p = products.find((x) => x.id === code);
    if (!p) return;
    confirmAction({
      eyebrow: "Eliminar producto",
      title: "¿Eliminar este producto?",
      text: `Se eliminará <b>${esc(fullName(p))}</b> del catálogo de la tienda. Los pedidos existentes conservan su nombre. Esta acción no se puede deshacer.`,
      button: "Eliminar",
      onOk: async () => {
        try {
          await adminApi.deleteProduct(code);
          if (editingCode === code) resetForm();
          await reloadProducts();
          renderAll();
          toast(`“${fullName(p)}” se eliminó.`);
        } catch (error) {
          handleError(error, "No se pudo eliminar el producto.");
        }
      },
    });
  }

  // Vuelve a leer todo desde la base de datos
  async function refreshData(showToast = true) {
    try {
      await loadAll();
      renderAll();
      if (showToast) toast("Datos actualizados.");
    } catch (error) {
      renderAll();
      handleError(error, "No se pudieron cargar los datos del panel.");
    }
  }

  // Eventos
  function closeMenus(except) {
    $$(".pure-menu.open").forEach((m) => {
      if (m !== except) {
        m.classList.remove("open");
        const b = $(`[data-menu="${m.id.slice(5)}"]`);
        if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  }
  function bind() {
    $$(".pure-tabs [data-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    $("#buscador").addEventListener("input", renderTable);

    $("#tablaBody").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.edit) startEdit(b.dataset.edit);
      if (b.dataset.del) askDeleteProduct(b.dataset.del);
      if (b.dataset.menu) {
        const m = $("#menu-" + b.dataset.menu);
        closeMenus(m);
        const open = m.classList.toggle("open");
        b.setAttribute("aria-expanded", open);
        e.stopPropagation();
        return;
      }
      if (b.dataset.do) {
        closeMenus();
        runAction(b.dataset.order, b.dataset.do);
      }
      if (b.dataset.go === "agregar") $("#btnAgregar").click();
      if (b.dataset.go === "pedido") openOrder();
    });
    document.addEventListener("click", () => closeMenus());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenus();
    });

    $("#formProducto").addEventListener("submit", saveProduct);
    $("#btnLimpiar").addEventListener("click", resetForm);
    $("#prodImagenArchivo").addEventListener("change", checkFile);
    $("#btnQuitarImagen").addEventListener("click", clearImage);
    $("#prodDescripcion").addEventListener("input", (e) => {
      $("#descContador").textContent = e.target.value.length;
    });
    $("#formProducto").addEventListener("input", (e) => {
      e.target.classList.remove("is-invalid");
      if (e.target.closest("#prodTallas")) $("#prodTallas").classList.remove("is-invalid");
    });
    $("#formProducto").addEventListener("change", (e) => {
      e.target.classList.remove("is-invalid");
      if (e.target.closest("#prodTallas")) $("#prodTallas").classList.remove("is-invalid");
    });

    $("#formCategoria").addEventListener("submit", addGarmentType);
    $("#catNombre").addEventListener("input", () => $("#formCategoria").classList.remove("has-error"));
    $("#listaCategorias").addEventListener("click", (e) => {
      const b = e.target.closest("[data-delcat]");
      if (b) removeGarmentType(b.dataset.delcat);
    });

    $("#btnNuevoPedido").addEventListener("click", openOrder);
    $("#formPedido").addEventListener("submit", registerOrder);
    $("#pedProducto").addEventListener("change", () => {
      const p = selectedProduct();
      $("#pedTalla").innerHTML = p
        ? '<option value="">Selecciona…</option>' + p.sizes.map((t) => `<option>${esc(t)}</option>`).join("")
        : '<option value="">—</option>';
      $("#pedColor").innerHTML = p
        ? '<option value="">Selecciona…</option>' +
          p.colors.map((c) => `<option value="${esc(c)}">${esc(c)} · ${fmtMoney(colorPrice(p, c))}</option>`).join("")
        : '<option value="">—</option>';
      updateTotal();
    });
    $("#pedColor").addEventListener("change", updateTotal);
    $("#pedTalla").addEventListener("change", updateTotal);
    $("#pedCantidad").addEventListener("input", updateTotal);
    $("#formPedido").addEventListener("input", (e) => e.target.classList.remove("is-invalid"));
    $("#formPedido").addEventListener("change", (e) => e.target.classList.remove("is-invalid"));

    $("#btnConfirmar").addEventListener("click", () => {
      const fn = confirmedAction;
      confirmedAction = null;
      closeModal("modalConfirmar");
      if (fn) fn();
    });
    // Cierra modales si Bootstrap no cargo
    $$('[data-bs-dismiss="modal"]').forEach((b) =>
      b.addEventListener("click", () => {
        if (!hasBS()) closeModal(b.closest(".modal").id);
      }),
    );

    $("#btnAgregar").addEventListener("click", () => {
      resetForm();
      $("#formProducto").scrollIntoView({ block: "start" });
      $("#prodNombre").focus({ preventScroll: true });
    });
    $$("[data-reset]").forEach((b) => b.addEventListener("click", () => refreshData(true)));

    $$("[data-admin-nav]").forEach((a) =>
      a.addEventListener("click", () => {
        $$("[data-admin-nav]").forEach((x) => x.classList.toggle("is-active", x.dataset.adminNav === a.dataset.adminNav));
        if (a.dataset.adminNav === "pedidos") setTab("pedidos");
        if (a.dataset.adminNav === "inventario") setTab("inventario");
        // Desplazamiento manual en movil
        if (a.hasAttribute("data-bs-dismiss")) {
          const target = document.querySelector(a.getAttribute("href"));
          if (target) setTimeout(() => target.scrollIntoView({ block: "start" }), 300);
        }
      }),
    );
  }

  // Inicio
  function paintUser() {
    const initials = ADMIN.split("@")[0].slice(0, 2).toUpperCase();
    $$("[data-admin-email]").forEach((el) => (el.textContent = ADMIN));
    $$("[data-admin-initials]").forEach((el) => {
      el.textContent = initials;
      el.title = ADMIN;
    });
  }
  try {
    paintUser();
    bind();
    renderAll();
    setTab("inventario");
    document.documentElement.classList.remove("pure-guard");
    refreshData(false);
  } catch (err) {
    console.error("PURE: error al iniciar el panel", err);
    if (window.PURE_FAIL) window.PURE_FAIL(`Error al iniciar el panel: ${err.message}`);
    else document.documentElement.classList.remove("pure-guard");
  }
})();
