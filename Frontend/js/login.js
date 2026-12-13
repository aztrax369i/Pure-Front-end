import { users } from './Data/users.js';

// Obtiene los elementos de la página
const btnLogin = document.querySelector(".login-form");
const alert = document.getElementById("form-alert");
const btnRecovery = document.querySelector(".recovery-form");

// Detecta el click del botón iniciar sesión
btnLogin.addEventListener("submit", (e) => {

    e.preventDefault();  

    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    const findUser = users.find(user => user.email === email && user.password === password );

    if (findUser) {

        emailInput.value = "";
        passwordInput.value = "";
        
        localStorage.setItem("user", email);

        window.location.href = "../index.html";

    } else { 
        alert.style.display = "block";
    }
});

// Recupera los datos del usuario si este existe
btnRecovery.addEventListener("submit", (e) => {

    e.preventDefault();

    const emailInputRecovery = document.getElementById("recovery-email");

    const email = emailInputRecovery.value.trim();

    const findUser = users.find(user => user.email === email);

    if (findUser) {
        
        const emailInput = document.getElementById("email");
        const passwordInput = document.getElementById("password");

        emailInput.value = findUser.email;
        passwordInput.value = findUser.password;

        passwordInput.disabled = true;

        emailInputRecovery.value = "";

        window.scrollTo({
            top: 20,
            behavior: "smooth"
        });
    } else {
        emailInputRecovery.value = "";
    }
});