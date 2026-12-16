// Panel de control de PURE
// Usa los mismos datos que la tienda por medio de pure-data.js
import * as data from "./pure-data.js";

// Solo entra el administrador
const ADMIN = data.protegerAdmin();

if (ADMIN) (function () {
  // Configuración
  const TALLAS = ["XS", "S", "M", "L", "XL", "XXL"];
  const GENEROS_BASE = ["Hombre", "Mujer", "Unisex"];
  // Suma los cortes que ya existen en el catálogo
  let GENEROS = [...GENEROS_BASE];
  const STOCK_BAJO = 10;

  const PAGO = {
    pagado: { txt: "Pagado", cls: "done" },
    pendiente: { txt: "Pago pendiente", cls: "wait" },
    cancelado: { txt: "Pago cancelado", cls: "cancel" },
    reembolsado: { txt: "Reembolsado", cls: "cancel" },
  };
  const ENVIO = {
    por_enviar: { txt: "Por enviar", cls: "pend" },
    enviado: { txt: "Enviado", cls: "sent" },
    entregado: { txt: "Entregado", cls: "done" },
    cancelado: { txt: "Envío cancelado", cls: "cancel" },
  };

  const ICON = {
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>',
    garment:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3l4 3 4-3 5 2-2 6-3-1v11H8V10l-3 1-2-6z"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
  };

  // Convierte el producto de la tienda al formato del panel y de regreso
  function aVista(c) {
    return {
      id: c.id,
      nombre: c.modelo || "",
      categoria: c.tipoPrenda || "",
      genero: c.genero || "Unisex",
      precio: data.precioBase(c),
      tallas: c.tallas || [],
      stock: c.stock,
      imagen: c.img || "",
      descripcion: c.descripcion || "",
      colores: [...new Set((c.variantes || []).map((v) => v.color))],
      _raw: c,
    };
  }
  function aCatalogo(v) {
    const raw = v._raw || {};
    const previas = raw.variantes || [];
    const delta = previas.length ? v.precio - data.precioBase(raw) : 0;
    const variantes = v.colores.flatMap((color) => {
      const existentes = previas.filter((x) => x.color === color);
      return existentes.length
        ? existentes.map((x) => ({
            ...x,
            precio: Math.max(1, Number(x.precio) + delta),
          }))
        : [{ color, precio: v.precio }];
    });
    return {
      ...raw,
      id: v.id,
      genero: v.genero,
      tipoPrenda: v.categoria,
      modelo: v.nombre,
      img: v.imagen,
      material: raw.material || "Tela anti-fluidos",
      tallas: v.tallas,
      variantes,
      stock: v.stock,
      descripcion: v.descripcion,
    };
  }
  const nombreCompleto = (p) =>
    p ? [p.categoria, p.nombre].filter(Boolean).join(" ") : "";
  const precioColor = (p, color) => {
    const vs = ((p._raw && p._raw.variantes) || []).filter(
      (v) => v.color === color,
    );
    return vs.length ? Math.min(...vs.map((v) => Number(v.precio))) : p.precio;
  };

  // Datos en memoria
  let productos = [];
  let pedidos = [];
  let categorias = [];
  function cargarDatos() {
    productos = data.getCatalogo().map(aVista);
    pedidos = data.getPedidos();
    categorias = data.getCategorias();
    GENEROS = [
      ...new Set([...GENEROS_BASE, ...productos.map((p) => p.genero)]),
    ].filter(Boolean);
  }
  function guardarTodo() {
    data.saveCatalogo(productos.map(aCatalogo));
    data.savePedidos(pedidos);
    data.saveCategorias(categorias);
    cargarDatos();
  }
  cargarDatos();

  // Resumen de un pedido
  const resumen = (p) => {
    const piezas = p.items.reduce((a, i) => a + i.cantidad, 0);
    const primero = p.items[0] || {};
    const extra = p.items.length > 1 ? ` +${p.items.length - 1}` : "";
    const detalle = [primero.talla, primero.color].filter(Boolean).join(" · ");
    return { nombre: `${primero.nombre || "Producto"}${extra}`, piezas, detalle };
  };

  let tabActiva = "inventario";
  let editandoId = null;
  let accionConfirmada = null;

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
  const hoyISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const mesKey = (offset = 0) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offset);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const fmtFecha = (iso) =>
    new Date(iso + "T12:00:00").toLocaleDateString("es-MX", {
      day: "numeric",
      month: "short",
    });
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
  const estadoStock = (s) =>
    s === 0
      ? { txt: "Agotado", cls: "out" }
      : s <= STOCK_BAJO
        ? { txt: "Stock bajo", cls: "low" }
        : { txt: "Activo", cls: "" };
  const pedidoActivo = (p) =>
    p.pago !== "cancelado" && p.pago !== "reembolsado";
  window.PURE_GARMENT = ICON.garment;
  // Ajusta la ruta de la imagen porque el panel está en pages
  const rutaImg = (url) => {
    const u = String(url || "").trim();
    if (!u || /^(https?:|data:|blob:|\/|\.\.\/)/i.test(u)) return u;
    return "../" + u.replace(/^\.\//, "");
  };
  const thumb = (p) => {
    const url = p && p.imagen ? rutaImg(p.imagen) : "";
    return `<div class="pure-thumb">${url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.replaceWith(document.createRange().createContextualFragment(window.PURE_GARMENT))">` : ICON.garment}</div>`;
  };

  function toast(msg) {
    const t = $("#pureToast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2800);
  }

  // Ventanas modales
  const hasBS = () => !!(window.bootstrap && window.bootstrap.Modal);
  function abrirModal(id) {
    const el = document.getElementById(id);
    if (hasBS()) bootstrap.Modal.getOrCreateInstance(el).show();
    else {
      el.classList.add("pure-fallback");
      el.removeAttribute("aria-hidden");
    }
  }
  function cerrarModal(id) {
    const el = document.getElementById(id);
    if (hasBS()) bootstrap.Modal.getOrCreateInstance(el).hide();
    else {
      el.classList.remove("pure-fallback");
      el.setAttribute("aria-hidden", "true");
    }
  }
  function confirmar({
    eyebrow = "Confirmar",
    titulo,
    texto,
    boton = "Confirmar",
    onOk,
  }) {
    $("#modalConfirmarEyebrow").textContent = eyebrow;
    $("#modalConfirmarTitulo").textContent = titulo.replace(/-/g, "\u2011");
    $("#modalConfirmarTexto").innerHTML = texto;
    $("#btnConfirmar").textContent = boton;
    accionConfirmada = onOk;
    abrirModal("modalConfirmar");
  }

  // Indicadores
  function renderKPIs() {
    const ventasMes = (k) =>
      pedidos
        .filter((p) => p.pago === "pagado" && p.fecha.startsWith(k))
        .reduce((a, p) => a + p.total, 0);
    const actual = ventasMes(mesKey(0));
    const anterior = ventasMes(mesKey(-1));
    const pagadosMes = pedidos.filter(
      (p) => p.pago === "pagado" && p.fecha.startsWith(mesKey(0)),
    ).length;
    $("#kpiVentas").textContent = fmtMoney(actual);
    let meta;
    if (anterior > 0) {
      const d = ((actual - anterior) / anterior) * 100;
      meta = `<b>${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(1)}%</b> vs. mes anterior · MXN`;
    } else {
      meta = pagadosMes
        ? `${pagadosMes} pedido${pagadosMes === 1 ? "" : "s"} pagado${pagadosMes === 1 ? "" : "s"} este mes`
        : "Sin ventas registradas este mes";
    }
    $("#kpiVentasMeta").innerHTML = meta;

    const porEnviar = pedidos.filter(
      (p) => pedidoActivo(p) && p.envio === "por_enviar",
    );
    const sinPago = porEnviar.filter((p) => p.pago === "pendiente").length;
    $("#kpiPendientes").textContent = porEnviar.length;
    const metaPend = $("#kpiPendientesMeta");
    metaPend.textContent = !porEnviar.length
      ? "Nada pendiente por enviar"
      : sinPago
        ? `${sinPago} con pago pendiente`
        : "Listos para preparar";
    metaPend.classList.toggle("pure-kpi__meta--alert", porEnviar.length > 0);

    const activos = productos.filter((p) => p.stock > 0).length;
    const agotados = productos.length - activos;
    $("#kpiActivos").textContent = activos;
    $("#kpiActivosMeta").textContent =
      `de ${productos.length} en catálogo · ${agotados} agotado${agotados === 1 ? "" : "s"}`;
    $$("[data-pending-count]").forEach((el) => {
      el.textContent = porEnviar.length;
    });
  }

  // Tabla
  function accionesPedido(p) {
    if (!pedidoActivo(p) || p.envio === "entregado")
      return { primary: null, menu: [] };
    if (p.pago === "pendiente")
      return {
        primary: ["Cobrar", "pagar"],
        menu: [["Cancelar pago", "cancelarPago", true]],
      };
    // Pedido pagado
    if (p.envio === "por_enviar")
      return {
        primary: ["Enviar", "enviar"],
        menu: [
          ["Cancelar envío", "cancelarEnvio", true],
          ["Cancelar pago (reembolso)", "cancelarPago", true],
        ],
      };
    if (p.envio === "enviado")
      return {
        primary: ["Entregado", "entregar"],
        menu: [["Cancelar envío", "cancelarEnvio", true]],
      };
    if (p.envio === "cancelado")
      return {
        primary: ["Reprogramar", "reprogramar"],
        menu: [["Cancelar pago (reembolso)", "cancelarPago", true]],
      };
    return { primary: null, menu: [] };
  }

  function renderTabla() {
    const q = $("#buscador").value.trim().toLowerCase();
    const head = $("#tablaHead"),
      body = $("#tablaBody");

    if (tabActiva === "inventario") {
      head.innerHTML =
        '<tr><th class="c-thumb"><span class="visually-hidden">Imagen</span></th><th>Producto</th><th>Precio</th><th>Stock / Estado</th><th>Acciones</th></tr>';
      const rows = productos.filter(
        (p) =>
          !q ||
          nombreCompleto(p).toLowerCase().includes(q) ||
          p.genero.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q),
      );
      if (!productos.length) {
        body.innerHTML =
          '<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Tu catálogo está vacío.<br><button type="button" class="btn btn-pure btn-pure-red" data-go="agregar">+ Agregar producto</button></td></tr>';
      } else if (!rows.length) {
        body.innerHTML = `<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Sin resultados para “${esc(q)}”.</td></tr>`;
      } else {
        body.innerHTML = rows
          .map((p) => {
            const e = estadoStock(p.stock);
            return `<tr class="${p.id === editandoId ? "is-editing" : ""}">
            <td class="c-thumb">${thumb(p)}</td>
            <td class="c-main"><div class="pure-name">${esc(nombreCompleto(p))}</div><div class="pure-meta">${esc(p.genero)} · ${esc(p.tallas.join(" "))} · ${p.colores.length} color${p.colores.length === 1 ? "" : "es"}</div></td>
            <td class="c-sub1"><span class="pure-price">${p.colores.length > 1 && new Set(((p._raw && p._raw.variantes) || []).map((v) => v.precio)).size > 1 ? "desde " : ""}${fmtMoney(p.precio)}</span></td>
            <td class="c-sub2"><span class="pure-stock"><b>${p.stock}</b><span class="pure-badge ${e.cls}">${e.txt}</span></span></td>
            <td class="c-act"><span class="pure-actions">
              <button type="button" class="pure-act" data-edit="${esc(p.id)}" aria-label="Editar ${esc(nombreCompleto(p))}" title="Editar">${ICON.edit}</button>
              <button type="button" class="pure-act del" data-del="${esc(p.id)}" aria-label="Eliminar ${esc(nombreCompleto(p))}" title="Eliminar">${ICON.del}</button>
            </span></td></tr>`;
          })
          .join("");
      }
      $("#tablaConteo").textContent =
        `Mostrando ${rows.length} de ${productos.length} productos`;
      $(".pure-legend").style.visibility = "visible";
    } else {
      head.innerHTML =
        '<tr><th class="c-thumb"><span class="visually-hidden">Producto</span></th><th>Pedido</th><th>Total</th><th>Pago / Envío</th><th>Acciones</th></tr>';
      const lista = [...pedidos].sort((a, b) => b.num - a.num);
      const rows = lista.filter(
        (p) =>
          !q ||
          p.id.toLowerCase().includes(q) ||
          p.cliente.toLowerCase().includes(q) ||
          p.items.some((i) => String(i.nombre).toLowerCase().includes(q)),
      );
      if (!pedidos.length) {
        body.innerHTML =
          '<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Aún no hay pedidos. Las ventas aparecerán aquí.<br><button type="button" class="btn btn-pure btn-pure-outline" data-go="pedido">Registrar primer pedido</button></td></tr>';
      } else if (!rows.length) {
        body.innerHTML = `<tr class="pure-empty-row"><td colspan="5" class="pure-empty">Sin pedidos para “${esc(q)}”.</td></tr>`;
      } else {
        body.innerHTML = rows
          .map((p) => {
            const prod = productos.find((x) => x.id === p.items[0]?.productoId);
            const r = resumen(p);
            const a = accionesPedido(p);
            const acciones = a.primary
              ? `<span class="pure-row-actions">
                 <button type="button" class="pure-act txt" data-order="${p.id}" data-do="${a.primary[1]}">${a.primary[0]}</button>
                 ${
                   a.menu.length
                     ? `<button type="button" class="pure-act" data-menu="${p.id}" aria-haspopup="true" aria-expanded="false" aria-label="Más acciones para #${p.id}">${ICON.more}</button>
                 <div class="pure-menu" id="menu-${p.id}" role="menu">${a.menu.map(([t, act, danger]) => `<button type="button" role="menuitem" class="${danger ? "danger" : ""}" data-order="${p.id}" data-do="${act}">${t}</button>`).join("")}</div>`
                     : ""
                 }
               </span>`
              : '<span class="pure-muted">—</span>';
            return `<tr>
            <td class="c-thumb">${thumb(prod)}</td>
            <td class="c-main"><div class="pure-name">#${esc(p.id)} · ${esc(p.cliente)}${p.origen === "tienda" ? ' <span class="pure-badge pure-badge--web">Tienda</span>' : ""}</div><div class="pure-meta">${fmtFecha(p.fecha)} · ${esc(r.nombre)} × ${r.piezas}${r.detalle ? ` · ${esc(r.detalle)}` : ""}</div></td>
            <td class="c-sub1"><span class="pure-price">${fmtMoney(p.total)}</span></td>
            <td class="c-sub2"><span class="pure-badges"><span class="pure-badge ${(PAGO[p.pago] || PAGO.pendiente).cls}">${(PAGO[p.pago] || PAGO.pendiente).txt}</span><span class="pure-badge ${(ENVIO[p.envio] || ENVIO.por_enviar).cls}">${(ENVIO[p.envio] || ENVIO.por_enviar).txt}</span></span></td>
            <td class="c-act">${acciones}</td></tr>`;
          })
          .join("");
      }
      $("#tablaConteo").textContent =
        `${rows.length} pedido${rows.length === 1 ? "" : "s"}`;
      $(".pure-legend").style.visibility = "hidden";
    }
  }

  function setTab(tab) {
    tabActiva = tab;
    $$(".pure-tabs [data-tab]").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on);
    });
    $("#buscador").placeholder =
      tab === "inventario" ? "Buscar producto…" : "Buscar pedido o cliente…";
    $("#buscador").value = "";
    renderTabla();
  }

  // Acciones de pedidos
  function devolverStock(p) {
    p.items.forEach((i) => {
      const prod = productos.find((x) => x.id === i.productoId);
      if (prod) prod.stock += i.cantidad;
    });
  }
  function ejecutarAccion(id, accion) {
    let p = pedidos.find((x) => x.id === id);
    if (!p) return;
    const aplicar = (fn, msg) => {
      // Toma el pedido actual por si los datos cambiaron
      p = pedidos.find((x) => x.id === id);
      if (!p) return toast(`El pedido #${id} ya no existe.`);
      fn();
      guardarTodo();
      renderTabla();
      renderKPIs();
      toast(msg);
    };

    switch (accion) {
      case "pagar":
        aplicar(() => {
          p.pago = "pagado";
        }, `Pago del pedido #${id} registrado.`);
        break;
      case "enviar":
        aplicar(() => {
          p.envio = "enviado";
        }, `Pedido #${id} marcado como enviado.`);
        break;
      case "entregar":
        aplicar(() => {
          p.envio = "entregado";
        }, `Pedido #${id} entregado.`);
        break;
      case "reprogramar":
        aplicar(() => {
          p.envio = "por_enviar";
        }, `Envío del pedido #${id} reprogramado.`);
        break;
      case "cancelarEnvio":
        confirmar({
          eyebrow: "Cancelar envío",
          titulo: `¿Cancelar el envío de #${id}?`,
          texto:
            "El pedido se queda sin envío. Podrás reprogramarlo o reembolsar el pago después.",
          boton: "Cancelar envío",
          onOk: () =>
            aplicar(() => {
              p.envio = "cancelado";
            }, `Envío del pedido #${id} cancelado.`),
        });
        break;
      case "cancelarPago": {
        const reembolso = p.pago === "pagado";
        confirmar({
          eyebrow: reembolso ? "Reembolso" : "Cancelar pago",
          titulo: reembolso
            ? `¿Reembolsar el pedido #${id}?`
            : `¿Cancelar el pago de #${id}?`,
          texto: `Se ${reembolso ? "reembolsarán" : "cancelarán"} <b>${fmtMoney(p.total)}</b>, el envío se cancela y se devuelven ${resumen(p).piezas} pieza${resumen(p).piezas === 1 ? "" : "s"} al stock. ${reembolso ? "El monto deja de contar en ventas." : ""}`,
          boton: reembolso ? "Reembolsar" : "Cancelar pago",
          onOk: () =>
            aplicar(
              () => {
                p.pago = reembolso ? "reembolsado" : "cancelado";
                if (p.envio !== "entregado") p.envio = "cancelado";
                devolverStock(p);
              },
              `Pedido #${id} ${reembolso ? "reembolsado" : "cancelado"}.`,
            ),
        });
        break;
      }
    }
  }

  // Registrar pedido
  function abrirPedido() {
    const disponibles = productos.filter((p) => p.stock > 0);
    if (!disponibles.length) {
      toast("Agrega un producto con stock antes de registrar un pedido.");
      return;
    }
    const f = $("#formPedido");
    f.reset();
    $$(".is-invalid", f).forEach((el) => el.classList.remove("is-invalid"));
    $("#pedProducto").innerHTML =
      '<option value="">Selecciona…</option>' +
      disponibles
        .map(
          (p) =>
            `<option value="${esc(p.id)}">${esc(nombreCompleto(p))} · ${esc(p.genero)} · stock ${p.stock}</option>`,
        )
        .join("");
    $("#pedTalla").innerHTML = '<option value="">—</option>';
    $("#pedColor").innerHTML = '<option value="">—</option>';
    $("#pedCantidad").value = 1;
    actualizarTotal();
    abrirModal("modalPedido");
    setTimeout(() => $("#pedCliente").focus(), 200);
  }
  function actualizarTotal() {
    const prod = productos.find(
      (p) => p.id === $("#pedProducto").value,
    );
    const cant = Math.max(0, parseInt($("#pedCantidad").value, 10) || 0);
    const unit = prod ? precioColor(prod, $("#pedColor").value) : 0;
    $("#pedTotal").textContent = fmtMoney(unit * cant);
    if (prod) $("#pedCantidad").max = prod.stock;
  }
  function registrarPedido(e) {
    e.preventDefault();
    const prod = productos.find(
      (p) => p.id === $("#pedProducto").value,
    );
    const cant = parseInt($("#pedCantidad").value, 10);
    const checks = [
      [$("#pedCliente"), $("#pedCliente").value.trim().length >= 2],
      [$("#pedProducto"), !!prod],
      [$("#pedTalla"), !!$("#pedTalla").value],
      [$("#pedColor"), !!$("#pedColor").value],
      [
        $("#pedCantidad"),
        !!prod && Number.isInteger(cant) && cant >= 1 && cant <= prod.stock,
      ],
    ];
    if (prod) $("#pedCantidadError").textContent = `Entre 1 y ${prod.stock}.`;
    let primero = null;
    checks.forEach(([el, ok]) => {
      el.classList.toggle("is-invalid", !ok);
      if (!ok && !primero) primero = el;
    });
    if (primero) {
      primero.focus();
      return;
    }

    const num = data.siguienteNumero(pedidos);
    const precioUnit = precioColor(prod, $("#pedColor").value);
    const pedido = data.normalizarPedido({
      id: `PU-${num}`,
      num,
      cliente: $("#pedCliente").value.trim(),
      fecha: hoyISO(),
      items: [
        {
          productoId: prod.id,
          nombre: nombreCompleto(prod),
          talla: $("#pedTalla").value,
          color: $("#pedColor").value,
          cantidad: cant,
          precioUnit,
        },
      ],
      pago: $("#pedPago").value,
      envio: "por_enviar",
      origen: "panel",
    });
    prod.stock -= cant;
    pedidos.push(pedido);
    guardarTodo();
    cerrarModal("modalPedido");
    setTab("pedidos");
    renderKPIs();
    toast(`Pedido #${pedido.id} registrado por ${fmtMoney(pedido.total)}.`);
  }

  // Categorías
  function renderCategorias() {
    const sel = $("#prodCategoria");
    const actual = sel.value;
    sel.innerHTML =
      '<option value="">Selecciona…</option>' +
      categorias.map((c) => `<option>${esc(c)}</option>`).join("");
    if (categorias.includes(actual)) sel.value = actual;
    $("#listaCategorias").innerHTML = categorias.length
      ? categorias
          .map((c) => {
            const n = productos.filter((p) => p.categoria === c).length;
            return `<li>${esc(c)} <small>${n}</small><button type="button" data-delcat="${esc(c)}" aria-label="Eliminar categoría ${esc(c)}" title="Eliminar">×</button></li>`;
          })
          .join("")
      : '<li class="pure-muted" style="border:0;background:none;padding:0">Sin categorías. Agrega la primera.</li>';
  }
  function agregarCategoria(e) {
    e.preventDefault();
    const form = $("#formCategoria");
    const nombre = $("#catNombre").value.trim().replace(/\s+/g, " ");
    const existe = categorias.some(
      (c) => c.toLowerCase() === nombre.toLowerCase(),
    );
    if (nombre.length < 2 || existe) {
      $("#catError").textContent = existe
        ? `“${nombre}” ya existe.`
        : "Escribe al menos 2 caracteres.";
      form.classList.add("has-error");
      $("#catNombre").focus();
      return;
    }
    form.classList.remove("has-error");
    categorias.push(nombre);
    guardarTodo();
    $("#catNombre").value = "";
    renderCategorias();
    toast(`Categoría “${nombre}” agregada.`);
  }
  function eliminarCategoria(nombre) {
    const usados = productos.filter((p) => p.categoria === nombre).length;
    if (usados) {
      toast(
        `No se puede eliminar: ${usados} producto${usados === 1 ? " usa" : "s usan"} “${nombre}”.`,
      );
      return;
    }
    confirmar({
      eyebrow: "Eliminar categoría",
      titulo: `¿Eliminar “${nombre}”?`,
      texto: "La categoría dejará de aparecer en el formulario y en la tienda.",
      boton: "Eliminar",
      onOk: () => {
        categorias = categorias.filter((c) => c !== nombre);
        guardarTodo();
        renderCategorias();
        toast(`Categoría “${nombre}” eliminada.`);
      },
    });
  }

  // Formulario de producto
  function renderTallas() {
    $("#prodTallas").innerHTML = TALLAS.map(
      (t) =>
        `<input type="checkbox" id="talla-${t}" value="${t}"><label for="talla-${t}">${t}</label>`,
    ).join("");
  }
  function resetForm() {
    editandoId = null;
    $("#formProducto").reset();
    $("#prodId").value = "";
    $$("#formProducto .is-invalid").forEach((el) =>
      el.classList.remove("is-invalid"),
    );
    $("#formTitulo").textContent = "Nuevo producto.";
    $("#btnGuardar").textContent = "Guardar";
    $("#btnLimpiar").textContent = "Limpiar";
    $("#formAviso").classList.add("d-none");
    $("#descContador").textContent = "0";
    renderTabla();
  }
  function startEdit(id) {
    const p = productos.find((x) => x.id === id);
    if (!p) return;
    resetForm();
    editandoId = id;
    $("#prodId").value = p.id;
    $("#prodNombre").value = p.nombre;
    renderGeneros();
    $("#prodGenero").value = p.genero;
    $("#prodColores").value = p.colores.join(", ");
    renderCategorias();
    $("#prodCategoria").value = p.categoria;
    $("#prodPrecio").value = p.precio;
    $("#prodStock").value = p.stock;
    $("#prodImagen").value = p.imagen || "";
    $("#prodDescripcion").value = p.descripcion || "";
    $("#descContador").textContent = (p.descripcion || "").length;
    TALLAS.forEach((t) => {
      $("#talla-" + t).checked = p.tallas.includes(t);
    });
    $("#formTitulo").textContent = "Editar producto.";
    $("#btnGuardar").textContent = "Guardar cambios";
    $("#btnLimpiar").textContent = "Cancelar";
    const aviso = $("#formAviso");
    aviso.innerHTML = `Editando <b>${esc(nombreCompleto(p))}</b> · ID ${esc(p.id)}`;
    aviso.classList.remove("d-none");
    renderTabla();
    $("#formProducto").scrollIntoView({ block: "start" });
    $("#prodNombre").focus({ preventScroll: true });
  }
  // Acepta una URL o una ruta de imagen del proyecto
  const IMG_RE =
    /^(https?:\/\/\S+\.\S+|data:image\/\S+|[^"'<>]+\.(png|jpe?g|webp|gif|svg|avif)(\?\S*)?)$/i;
  const slug = (t) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  // Crea el id con el mismo estilo del catálogo
  function generarId(d) {
    const base = [d.genero, d.categoria]
      .map((t) => slug(t).slice(0, 3))
      .concat(slug(d.nombre))
      .join("-");
    let id = base,
      n = 2;
    while (productos.some((p) => p.id === id)) id = `${base}-${n++}`;
    return id;
  }

  function validarProducto() {
    const f = {
      nombre: $("#prodNombre"),
      genero: $("#prodGenero"),
      colores: $("#prodColores"),
      categoria: $("#prodCategoria"),
      precio: $("#prodPrecio"),
      stock: $("#prodStock"),
      imagen: $("#prodImagen"),
    };
    const tallas = TALLAS.filter((t) => $("#talla-" + t).checked);
    const colores = [
      ...new Set(
        f.colores.value
          .split(",")
          .map((c) => c.trim().replace(/\s+/g, " "))
          .filter(Boolean)
          .map((c) => c.charAt(0).toUpperCase() + c.slice(1)),
      ),
    ];
    const checks = [
      [f.nombre, f.nombre.value.trim().length >= 2],
      [f.genero, GENEROS.includes(f.genero.value)],
      [f.categoria, !!f.categoria.value],
      [f.precio, Number(f.precio.value) > 0],
      [
        f.stock,
        f.stock.value !== "" &&
          Number.isInteger(Number(f.stock.value)) &&
          Number(f.stock.value) >= 0,
      ],
      [
        f.imagen,
        !f.imagen.value.trim() || IMG_RE.test(f.imagen.value.trim()),
      ],
      [f.colores, colores.length > 0],
      [$("#prodTallas"), tallas.length > 0],
    ];
    let primero = null;
    checks.forEach(([el, ok]) => {
      el.classList.toggle("is-invalid", !ok);
      if (!ok && !primero) primero = el;
    });
    if (primero) {
      (primero.matches("input,select,textarea")
        ? primero
        : primero.querySelector("input")
      ).focus();
      return null;
    }
    return {
      nombre: f.nombre.value.trim(),
      genero: f.genero.value,
      colores,
      categoria: f.categoria.value,
      precio: Number(f.precio.value),
      stock: Number(f.stock.value),
      imagen: f.imagen.value.trim(),
      tallas,
      descripcion: $("#prodDescripcion").value.trim(),
    };
  }
  function guardarProducto(e) {
    e.preventDefault();
    const datos = validarProducto();
    if (!datos) {
      toast("Revisa los campos marcados en rojo.");
      return;
    }
    const titulo = `${datos.categoria} ${datos.nombre}`;
    if (editandoId) {
      productos = productos.map((p) =>
        p.id === editandoId ? { ...p, ...datos } : p,
      );
      toast(`“${titulo}” se actualizó en la tienda.`);
    } else {
      const id = generarId(datos);
      productos = [{ id, _raw: {}, ...datos }, ...productos];
      toast(`“${titulo}” ya aparece en el catálogo.`);
    }
    guardarTodo();
    resetForm();
    setTab("inventario");
    renderCategorias();
    renderKPIs();
  }
  function pedirEliminarProducto(id) {
    const p = productos.find((x) => x.id === id);
    if (!p) return;
    confirmar({
      eyebrow: "Eliminar producto",
      titulo: "¿Eliminar este producto?",
      texto: `Se eliminará <b>${esc(nombreCompleto(p))}</b> del catálogo de la tienda. Los pedidos existentes conservan su nombre. Esta acción no se puede deshacer.`,
      boton: "Eliminar",
      onOk: () => {
        productos = productos.filter((x) => x.id !== id);
        if (editandoId === id) resetForm();
        guardarTodo();
        renderTabla();
        renderKPIs();
        renderCategorias();
        toast(`“${nombreCompleto(p)}” se eliminó.`);
      },
    });
  }

  // Restablecer datos
  function restablecer() {
    confirmar({
      eyebrow: "Restablecer datos",
      titulo: "¿Volver al estado inicial?",
      texto:
        "Se borran los pedidos y el catálogo vuelve al original de <b>catalog.js</b> (stock inicial de 20). Las ventas vuelven a <b>$0</b>.",
      boton: "Restablecer",
      onOk: () => {
        data.saveCatalogo(data.catalogoInicial());
        data.savePedidos([]);
        data.saveCategorias([]);
        cargarDatos();
        resetForm();
        renderGeneros();
        renderCategorias();
        setTab("inventario");
        renderKPIs();
        toast("Datos restablecidos.");
      },
    });
  }

  // Eventos
  function cerrarMenus(excepto) {
    $$(".pure-menu.open").forEach((m) => {
      if (m !== excepto) {
        m.classList.remove("open");
        const b = $(`[data-menu="${m.id.slice(5)}"]`);
        if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  }
  function bind() {
    $$(".pure-tabs [data-tab]").forEach((b) =>
      b.addEventListener("click", () => setTab(b.dataset.tab)),
    );
    $("#buscador").addEventListener("input", renderTabla);

    $("#tablaBody").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.edit) startEdit(b.dataset.edit);
      if (b.dataset.del) pedirEliminarProducto(b.dataset.del);
      if (b.dataset.menu) {
        const m = $("#menu-" + b.dataset.menu);
        cerrarMenus(m);
        const open = m.classList.toggle("open");
        b.setAttribute("aria-expanded", open);
        e.stopPropagation();
        return;
      }
      if (b.dataset.do) {
        cerrarMenus();
        ejecutarAccion(b.dataset.order, b.dataset.do);
      }
      if (b.dataset.go === "agregar") $("#btnAgregar").click();
      if (b.dataset.go === "pedido") abrirPedido();
    });
    document.addEventListener("click", () => cerrarMenus());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") cerrarMenus();
    });

    $("#formProducto").addEventListener("submit", guardarProducto);
    $("#btnLimpiar").addEventListener("click", resetForm);
    $("#prodDescripcion").addEventListener("input", (e) => {
      $("#descContador").textContent = e.target.value.length;
    });
    $("#formProducto").addEventListener("input", (e) => {
      e.target.classList.remove("is-invalid");
      if (e.target.closest("#prodTallas"))
        $("#prodTallas").classList.remove("is-invalid");
    });
    $("#formProducto").addEventListener("change", (e) => {
      if (e.target.closest("#prodTallas"))
        $("#prodTallas").classList.remove("is-invalid");
    });

    $("#formCategoria").addEventListener("submit", agregarCategoria);
    $("#catNombre").addEventListener("input", () =>
      $("#formCategoria").classList.remove("has-error"),
    );
    $("#listaCategorias").addEventListener("click", (e) => {
      const b = e.target.closest("[data-delcat]");
      if (b) eliminarCategoria(b.dataset.delcat);
    });

    $("#btnNuevoPedido").addEventListener("click", abrirPedido);
    $("#formPedido").addEventListener("submit", registrarPedido);
    $("#pedProducto").addEventListener("change", () => {
      const prod = productos.find(
        (p) => p.id === $("#pedProducto").value,
      );
      $("#pedTalla").innerHTML = prod
        ? '<option value="">Selecciona…</option>' +
          prod.tallas.map((t) => `<option>${t}</option>`).join("")
        : '<option value="">—</option>';
      $("#pedColor").innerHTML = prod
        ? '<option value="">Selecciona…</option>' +
          prod.colores
            .map(
              (c) =>
                `<option value="${esc(c)}">${esc(c)} · ${fmtMoney(precioColor(prod, c))}</option>`,
            )
            .join("")
        : '<option value="">—</option>';
      actualizarTotal();
    });
    $("#pedColor").addEventListener("change", actualizarTotal);
    $("#pedCantidad").addEventListener("input", actualizarTotal);
    $("#formPedido").addEventListener("input", (e) =>
      e.target.classList.remove("is-invalid"),
    );
    $("#formPedido").addEventListener("change", (e) =>
      e.target.classList.remove("is-invalid"),
    );

    $("#btnConfirmar").addEventListener("click", () => {
      const fn = accionConfirmada;
      accionConfirmada = null;
      cerrarModal("modalConfirmar");
      if (fn) fn();
    });
    // Cierra modales si Bootstrap no cargó
    $$('[data-bs-dismiss="modal"]').forEach((b) =>
      b.addEventListener("click", () => {
        if (!hasBS()) cerrarModal(b.closest(".modal").id);
      }),
    );

    $("#btnAgregar").addEventListener("click", () => {
      resetForm();
      $("#formProducto").scrollIntoView({ block: "start" });
      $("#prodNombre").focus({ preventScroll: true });
    });
    $$("[data-reset]").forEach((b) => b.addEventListener("click", restablecer));
    $$("[data-logout]").forEach((b) =>
      b.addEventListener("click", () => data.cerrarSesion("./login.html")),
    );

    // Actualiza el panel si la tienda cambia datos en otra pestaña
    const claves = [data.KEYS.catalogo, data.KEYS.pedidos, data.KEYS.categorias];
    window.addEventListener("storage", (e) => {
      if (e.key === data.KEYS.usuario && !data.esAdmin()) {
        data.cerrarSesion("./login.html");
        return;
      }
      if (e.key && !claves.includes(e.key)) return;
      cargarDatos();
      renderGeneros();
      renderCategorias();
      renderTabla();
      renderKPIs();
    });

    $$("[data-nav]").forEach((a) =>
      a.addEventListener("click", () => {
        $$("[data-nav]").forEach((x) =>
          x.classList.toggle("is-active", x.dataset.nav === a.dataset.nav),
        );
        if (a.dataset.nav === "pedidos") setTab("pedidos");
        if (a.dataset.nav === "inventario") setTab("inventario");
        // En el menú móvil se hace el desplazamiento a mano
        if (a.hasAttribute("data-bs-dismiss")) {
          const destino = document.querySelector(a.getAttribute("href"));
          if (destino) setTimeout(() => destino.scrollIntoView({ block: "start" }), 300);
        }
      }),
    );
  }

  // Inicio
  function pintarUsuario() {
    const iniciales = ADMIN.split("@")[0].slice(0, 2).toUpperCase();
    $$("[data-admin-email]").forEach((el) => (el.textContent = ADMIN));
    $$("[data-admin-initials]").forEach((el) => {
      el.textContent = iniciales;
      el.title = ADMIN;
    });
    renderGeneros();
  }
  function renderGeneros() {
    const sel = $("#prodGenero");
    const actual = sel.value;
    sel.innerHTML =
      '<option value="">Selecciona…</option>' +
      GENEROS.map((g) => `<option>${esc(g)}</option>`).join("");
    if (GENEROS.includes(actual)) sel.value = actual;
  }
  try {
    pintarUsuario();
    renderTallas();
    renderCategorias();
    bind();
    renderKPIs();
    setTab("inventario");
    document.documentElement.classList.remove("pure-guard");
  } catch (err) {
    console.error("PURE: error al iniciar el panel", err);
    if (window.PURE_FALLO)
      window.PURE_FALLO(`Error al iniciar el panel: ${err.message}`);
    else document.documentElement.classList.remove("pure-guard");
  }
})();
