
<!-- Encabezado del proyecto -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:2E313D,100:B0000B&height=210&section=header&text=PURE&fontSize=78&fontColor=E8E7E3&fontAlignY=38&desc=Uniformes%20profesionales%20para%20la%20salud&descSize=18&descAlignY=60" alt="PURE Uniformes profesionales" width="100%">
</p>

<p align="center">
  <a href="https://git.io/typing-svg"><img src="https://readme-typing-svg.demolab.com?font=Montserrat&weight=600&size=20&pause=1200&color=B0000B&center=true&vCenter=true&width=600&lines=Pure.com+%C2%B7+E-commerce+de+uniformes+m%C3%A9dicos;Java+17+%C2%B7+Spring+Boot+4.2.0+%C2%B7+MySQL;HTTP+Basic+%2B+BCrypt+%C2%B7+API+REST;Frontend+vanilla+%2B+panel+de+administraci%C3%B3n" alt="Typing SVG"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 17">
  <img src="https://img.shields.io/badge/Spring%20Boot-4.2.0-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot 4.2.0">
  <img src="https://img.shields.io/badge/Spring%20Security-BCrypt-6DB33F?style=for-the-badge&logo=springsecurity&logoColor=white" alt="Spring Security">
  <img src="https://img.shields.io/badge/Gradle-Groovy-02303A?style=for-the-badge&logo=gradle&logoColor=white" alt="Gradle">
  <img src="https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL">
</p>
<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Bootstrap-5.3.8-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white" alt="Bootstrap 5.3.8">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/estado-en%20desarrollo-D9AC73?style=flat-square" alt="Estado">
  <img src="https://img.shields.io/badge/auth-HTTP%20Basic%20%2B%20BCrypt-2E313D?style=flat-square" alt="Autenticación">
  <img src="https://img.shields.io/badge/API-REST%20%2Fapi%2Fv1-B0000B?style=flat-square" alt="API REST">
  <img src="https://img.shields.io/github/last-commit/aztrax369i/Pure.com?style=flat-square&color=B0000B" alt="Último commit">
  <img src="https://img.shields.io/github/repo-size/aztrax369i/Pure.com?style=flat-square&color=2E313D" alt="Tamaño del repositorio">
</p>

<p align="center">
  E-commerce full stack para la <b>venta</b> de uniformes médicos: tienda en línea, carrito, checkout con pago simulado y un <b>panel de administración</b> que gestiona catálogo, inventario y pedidos directamente en MySQL.
</p>

---

## 📚 Contenido

- [Vista previa](#-vista-previa)
- [Características](#-características)
- [Tecnologías](#-tecnologías)
- [Inicio rápido](#-inicio-rápido)
- [Variables de entorno](#-variables-de-entorno)
- [API REST](#-api-rest)
- [Arquitectura](#-arquitectura)
- [Estructura](#-estructura)
- [Seguridad](#-seguridad)
- [Convenciones](#-convenciones)
- [Roadmap](#-roadmap)
- [Equipo](#-equipo)

## 👀 Vista previa

<p align="center">
  <img src="Frontend/assets/images/brand/og-pure.jpg" alt="Vista previa de PURE" width="720">
</p>

## ✨ Características

| Módulo | Qué incluye |
|---|---|
| 🛍️ Catálogo | Productos desde MySQL, filtros por corte, prenda, color y material, búsqueda sin acentos, orden y paginación |
| 👕 Detalle | Variantes reales por color, talla y material con precio y stock propios |
| 🛒 Carrito | Funciona como invitado y se sincroniza con la tabla `carrito` al iniciar sesión |
| 💳 Checkout | Pedido con descuento atómico de stock, pago simulado y confirmación con folio `PU-0001` |
| 🔐 Cuenta | Registro con BCrypt, inicio de sesión HTTP Basic, rol `CLIENTE` fijo, dominio interno bloqueado |
| 🧭 Panel | Alta, edición y baja de productos, subida de imágenes, ventas en mostrador, estados de pedido y KPIs (solo `ADMIN`) |
| 🧯 Errores | Respuestas JSON uniformes (`400`, `401`, `403`, `404`, `409`, `413`, `500`) que el frontend muestra en español |
| ♿ Accesibilidad | Contraste AA, skip link, `aria-*`, errores anunciados, movimiento reducido |

## 🧰 Tecnologías

<p align="center">
  <b>Backend</b><br>
  <a href="https://skillicons.dev"><img src="https://skillicons.dev/icons?i=java,spring,gradle,mysql,idea&theme=light" alt="Backend"></a>
</p>
<p align="center">
  <b>Frontend</b><br>
  <a href="https://skillicons.dev"><img src="https://skillicons.dev/icons?i=html,css,js,bootstrap,vscode&theme=light" alt="Frontend"></a>
</p>
<p align="center">
  <b>Equipo</b><br>
  <a href="https://skillicons.dev"><img src="https://skillicons.dev/icons?i=git,github,figma,notion&theme=light" alt="Herramientas"></a>
</p>

## 🚀 Inicio rápido

**Requisitos:** JDK 17, MySQL 8 (o MariaDB), VS Code con Live Server.

**1. Base de datos**

```bash
mysql -u root -p < DB/db_pure.sql
# Opcional: 28 modelos de ejemplo con sus variantes
mysql -u root -p < DB/catalogo_inicial.sql
```

**2. API** (puerto `8080`)

```bash
cd Pure-api
export DB_PASSWORD="tu_password_mysql"
export PURE_ADMIN_PASSWORD="UnaClaveSegura2026"
./gradlew bootRun
```

<details>
<summary>Windows PowerShell</summary>

```powershell
cd Pure-api
$env:DB_PASSWORD="tu_password_mysql"
$env:PURE_ADMIN_PASSWORD="UnaClaveSegura2026"
.\gradlew.bat bootRun
```

</details>

Al arrancar, la API crea los roles, los catálogos base (si están vacíos) y la cuenta `admin@pure.mx`. Comprueba con `http://localhost:8080/api/v1/hello`.

**3. Frontend** (puerto `5500`)

Abre la carpeta del proyecto en VS Code y usa **Go Live** sobre `Frontend/index.html`. Los ES Modules no cargan con `file://`.

| Rol | Cómo entrar |
|---|---|
| 🛡️ Administrador | `admin@pure.mx` con el valor de `PURE_ADMIN_PASSWORD`. Si no la defines, la API genera una temporal y la muestra en consola. |
| 👤 Cliente | Crea una cuenta en **Registro**. |

> El panel no aparece en el menú para clientes ni invitados. El administrador entra desde **Iniciar sesión** y el menú muestra **Panel**.

## ⚙️ Variables de entorno

| Variable | Valor por defecto | Uso |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/pure_db?...` | Conexión JDBC |
| `DB_USER` | `root` | Usuario de MySQL |
| `DB_PASSWORD` | vacío | Contraseña de MySQL |
| `DB_DDL` | `none` | Hibernate no toca el esquema de `db_pure.sql` |
| `PURE_ADMIN_EMAIL` | `admin@pure.mx` | Correo del administrador |
| `PURE_ADMIN_PASSWORD` | vacío | Contraseña del administrador, se guarda con BCrypt |
| `CORS_ORIGINS` | `http://localhost:5500,http://127.0.0.1:5500` | Orígenes del frontend |
| `UPLOADS_DIR` | `../Frontend/assets/images/products` | Carpeta de imágenes subidas desde el panel |
| `PURE_SEED_ENABLED` | `true` | Crea roles, catálogos y admin al arrancar |

La URL de la API en el frontend se cambia en la meta `pure-api-base` de cada página.

## 🔌 API REST

Base: `http://localhost:8080/api/v1`

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/hello` | Pública | Estado de la API |
| GET | `/products` · `/products/{code}` | Pública | Catálogo agrupado por modelo con variantes |
| GET | `/catalogs` | Pública | Cortes, tipos, líneas, materiales, colores y tallas |
| POST | `/auth/register` | Pública | Crea cuenta `CLIENTE` |
| GET | `/auth/me` | Basic | Valida credenciales y devuelve el usuario |
| POST | `/auth/password-reset` | Pública | Respuesta neutra `202` |
| POST | `/contact` | Pública | Mensaje de contacto `202` |
| GET · PUT · DELETE | `/cart` | Basic | Carrito guardado en MySQL |
| POST | `/orders` | Basic | Crea pedido y descuenta stock |
| GET | `/orders/mine` | Basic | Pedidos del usuario |
| POST | `/payments` | Basic | Pago simulado del pedido |
| POST · PUT · DELETE | `/admin/products` · `/admin/products/{code}` | ADMIN | Gestión de productos y variantes |
| POST | `/admin/products/image` | ADMIN | Imagen `multipart` campo `file`, máx. 2 MB |
| GET · POST | `/admin/orders` | ADMIN | Pedidos y ventas en panel |
| PUT | `/admin/orders/{id}/status` | ADMIN | `PAY`, `SHIP`, `DELIVER`, `RESCHEDULE`, `CANCEL_SHIPPING`, `CANCEL_PAYMENT` |
| POST · DELETE | `/admin/garment-types` · `/admin/garment-types/{id}` | ADMIN | Tipos de prenda |

```bash
curl -u admin@pure.mx:UnaClaveSegura2026 http://localhost:8080/api/v1/auth/me
```
<!--
Detalle completo en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## 📁 Estructura

```text
Pure.com/
├── DB/
│   ├── db_pure.sql            Esquema pure_db (no se modifica)
│   └── catalogo_inicial.sql   Productos de ejemplo opcionales
├── Pure-api/                  Spring Boot 4.2.0 · Java 17 · Gradle Groovy
│   └── src/main/java/com/pure/api/
│       ├── config/            SecurityConfig, DataInitializer
│       ├── controller/        Endpoints REST públicos y de admin
│       ├── dto/               Records de entrada y salida
│       ├── exception/         Errores de negocio y manejador global
│       ├── model/             Entidades JPA de pure_db
│       ├── repository/        Spring Data JPA
│       ├── security/          UserDetailsService y respuestas JSON 401 y 403
│       ├── service/           Reglas de negocio
│       └── util/              Slugs para códigos, SKU y archivos
├── Frontend/
│   ├── index.html · pages/    Tienda, cuenta, checkout y panel
│   ├── css/ · components/     Estilos y navbar o footer
│   └── js/
│       ├── config.js          URL base, endpoints y claves
│       ├── core/              api, session, validadores, layout
│       ├── services/          auth, product, cart, order, payment, admin, upload
│       └── pages/             Un módulo por página
└── docs/                      ARQUITECTURA.md · AUDITORIA.md
```

## 🔒 Seguridad

- Contraseñas con **BCrypt** en el servidor. El frontend nunca las guarda.
- **HTTP Basic** sin sesión de servidor. La cabecera vive en `sessionStorage` con expiración de 30 min.
- `401` y `403` en JSON y **sin** `WWW-Authenticate`, para evitar el diálogo nativo del navegador.
- CORS solo para los orígenes configurados. Todo endpoint no declarado se rechaza.
- Registro público siempre con rol `CLIENTE`; el dominio `@pure.mx` queda reservado.
- Precios, totales y stock se recalculan en el servidor. Consultas JPA parametrizadas.
- Imágenes validadas por tipo real (firma del archivo), tamaño y nombre seguro, sin sobrescribir.

## 📐 Convenciones

| Tema | Regla |
|---|---|
| Código | Inglés en clases, métodos, variables, DTO y endpoints |
| Comentarios | Español, breves y sin adornos |
| Paquetes | `config`, `controller`, `dto`, `exception`, `model`, `repository`, `security`, `service` |
| Archivos front | kebab-case en español (`detalle-producto.html`) |
| Clases CSS | prefijo `pure-` + BEM |
| Ganchos JS | atributos `data-*`, nunca clases de estilo |

## 📍 Roadmap

- [x] Frontend auditado y desacoplado
- [x] API Spring Boot conectada a `pure_db`
- [x] Panel de administración sin datos locales
- [x] Carrito sincronizado con la base de datos
- [ ] Pasarela de pago real (Stripe, Conekta o Mercado Pago)
- [ ] Envío de correos para contacto y recuperación de contraseña
- [ ] Almacenamiento de imágenes en la nube
- [ ] Pruebas de integración con Testcontainers

## 👥 Equipo

<table align="center">
  <tr>
    <td align="center"><a href="https://github.com/aztrax369i"><img src="https://github.com/aztrax369i.png?size=100" width="90" alt="Rafael Calderón"><br><b>Rafael Calderón</b></a><br><sub>Scrum Master · Integración API</sub></td>
    <td align="center"><a href="https://github.com/ariislas"><img src="https://github.com/ariislas.png?size=100" width="90" alt="Aranza Islas"><br><b>Aranza Islas</b></a><br><sub>Product Owner · Líder Frontend UI/UX</sub></td>
    <td align="center"><a href="https://github.com/AlexanderOlivieri"><img src="https://github.com/AlexanderOlivieri.png?size=100" width="90" alt="Alexander Olivieri"><br><b>Alexander Olivieri</b></a><br><sub>Frontend · Lógica JS</sub></td>
    <td align="center"><a href="https://github.com/RichardTH17"><img src="https://github.com/RichardTH17.png?size=100" width="90" alt="Ricardo Teneyuque"><br><b>Ricardo Teneyuque</b></a><br><sub>Backend · Panel, JPA y REST</sub></td>
    <td align="center"><a href="https://github.com/VictorSerna06"><img src="https://github.com/VictorSerna06.png?size=100" width="90" alt="Víctor Gómez"><br><b>Víctor Gómez</b></a><br><sub>Backend · Seguridad y pagos</sub></td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/aztrax369i/Pure.com/graphs/contributors"><img src="https://contrib.rocks/image?repo=aztrax369i/Pure.com" alt="Contribuidores"></a>
</p>

<!-- Pie del proyecto -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:B0000B,100:2E313D&height=110&section=footer" alt="" width="100%">
</p>


---
