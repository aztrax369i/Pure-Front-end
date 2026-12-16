import { loadComponent } from "./components.js";

loadComponent("navbar", "./components/navbar.html");
loadComponent("footer", "./components/footer.html");

// Guarda la página actual antes de navegar al login
document.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (link && link.getAttribute("href")?.includes("login.html")) { 
        if (!window.location.pathname.includes("login.html") && !window.location.pathname.includes("register.html"))
            localStorage.setItem("returnUrl", window.location.href);       
    }
});