import { loadComponent } from "./components.js";

loadComponent("navbar", "./components/navbar.html");
loadComponent("footer", "./components/footer.html");

// Valida que el usuario tiene una sesión activa
const userActive = localStorage.getItem("user");
const ruta = window.location.pathname.includes("/pages/") ? "." : "./pages";

if (!userActive && !window.location.pathname.includes("login.html")) { 
    window.location.href = `${ruta}/login.html`;
}