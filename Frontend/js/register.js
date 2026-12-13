import { users } from './Data/users.js';

const form = document.querySelector(".register-form");
const error = document.querySelector(".register-error");

form.addEventListener("submit", (e) => {

    e.preventDefault();

    const nameInput = document.getElementById("name");
    const lastnameInput = document.getElementById("lastname");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");
    const sectorInput = document.getElementById("sector-profesional");
    const passwordInput = document.getElementById("password");
    const confirmPasswordInput = document.getElementById("confirm-password");
    const termsCheckbox = document.getElementById("terms");
    const newsInput = document.getElementById("news");

    const name = nameInput.value.trim();  
    const lastname = lastnameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const sector = sectorInput.value;
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    const terms = termsCheckbox.checked;
    const news = newsInput.checked;


    const emailValidate = users.find(user => user.email === email);
    const passwordsValidate = password === confirmPassword ? true : false;

    if (!emailValidate && passwordsValidate) {

        const newUser = {
            name: name,
            lastname: lastname,
            email: email,
            phone: phone ? phone : "",
            sector: sector,
            password: password,
            confirm_Password: confirmPassword,
            terms: terms,
            news: news
        }

        users.push(newUser)
        localStorage.setItem("users", JSON.stringify(users));

        form.reset();

    } else if (!passwordsValidate) {
        error.innerHTML = `
            <p>
                Los datos no son correctos
            </p>
        `;

        error.style.visibility = "visible"
        return;
    } else { 
        error.style.visibility = "visible"
        return;
    }
});