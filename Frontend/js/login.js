import { loginUser } from "../app.js";

// Obtiene los elementos de la página
const formLogin = document.getElementById("login-form");
const alertBox = document.getElementById("form-alert");


const formRecovery = document.getElementById("recovery-form");
const recoveryAlert = document.getElementById("recovery-alert");

// Detecta el click del botón iniciar sesión
formLogin.addEventListener("submit", async (e) => {

    e.preventDefault();  

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const data = await loginUser(email, password);

        if (!data.token) {
            throw new Error("No se recibio el token de acceso");
        }

        localStorage.setItem("token", data.token);

        formLogin.reset();

        const returnUrl = localStorage.getItem("returnUrl");
        localStorage.removeItem("returnUrl");

        if (returnUrl) {
            window.location.href = returnUrl;
        } else { 
            window.location.href = "../index.html";
        }

    } catch (error) { 
        if (alertBox) { 
            const msgElement = alertBox.querySelector(".form-alert-message");

            if (msgElement) { 
                msgElement.textContent = error.message;
            }

            alertBox.style.display = "block";
        }
    }
});

// Recupera los datos del usuario si este existe
if (formRecovery) { 
    formRecovery.addEventListener("submit", (e) => { 
        e.preventDefault();

        formRecovery.reset();

        if (recoveryAlert) { 
            recoveryAlert.style.display = "block";
        }
    })
}