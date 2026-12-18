// Oculta el panel hasta validar
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("pure-guard");

  // Aviso visible si algo falla
  window.PURE_FAIL = function (message) {
    if (window.PURE_REDIRECTING) return;
    root.classList.remove("pure-guard");
    var paint = function () {
      if (document.getElementById("pureFatal")) return;
      var notice = document.createElement("div");
      notice.id = "pureFatal";
      notice.className = "pure-fatal";
      notice.setAttribute("role", "alert");
      var title = document.createElement("strong");
      title.textContent = "El panel no pudo iniciar. ";
      var detail = document.createElement("span");
      detail.textContent = message + " Abre el sitio con un servidor local como Live Server.";
      notice.append(title, detail);
      document.body.prepend(notice);
    };
    if (document.body) paint();
    else document.addEventListener("DOMContentLoaded", paint);
  };

  if (location.protocol === "file:") {
    window.addEventListener("DOMContentLoaded", function () {
      window.PURE_FAIL("El archivo se abrió sin servidor.");
    });
  }

  window.addEventListener("error", function (e) {
    if (root.classList.contains("pure-guard") && e.message) window.PURE_FAIL(e.message);
  });

  setTimeout(function () {
    if (root.classList.contains("pure-guard")) window.PURE_FAIL("El panel tardó demasiado en iniciar.");
  }, 6000);
})();
