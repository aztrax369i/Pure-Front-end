// URL Base de la API
const URL = "http://localhost:8080/api/v1";

async function request(endpoint, options = {}) { 
    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (token) { 
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && !endpoint.includes("/auth/login")) { 
        localStorage.removeItem("token");

        const loginPath = window.location.pathname.includes("/pages/") ? "./login.html" : "./pages/login.html";
        window.location.href = loginPath;
        throw new Error(data.error || "Tu sesión ha expirado");
        
    }

    if (!response.ok) { 
        throw new Error(data.error || data.message || "Error al conectar con el servidor");
    }

    return data;
}

// Login
export async function loginUser(email, password) { 
    return await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
    });
}

// Register
export async function registerUser(userData) { 
    return await request("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData)
    });
}