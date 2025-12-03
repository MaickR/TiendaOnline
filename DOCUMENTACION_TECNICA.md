# 📘 Documentación Técnica - Super Tienda

Esta documentación está dirigida a desarrolladores que deseen instalar, mantener o extender la funcionalidad de la aplicación **Super Tienda**.

---

## 🏗️ Arquitectura del Proyecto

El proyecto sigue una arquitectura **Cliente-Servidor** moderna, separando claramente la lógica de presentación (Frontend) de la lógica de negocio y datos (Backend).

### 1. Backend (API REST)
*   **Tecnología:** Node.js con Express.
*   **Paradigma:** Programación Orientada a Objetos (POO). Se utilizan **Clases Controlador** para manejar la lógica de cada módulo (ej. `ControladorProductos`, `ControladorAutenticacion`).
*   **Base de Datos:** MySQL 8.0.
*   **Seguridad:**
    *   Encriptación de contraseñas con `bcrypt`.
    *   Autenticación mediante Tokens JWT (JSON Web Tokens).
    *   Protección de cabeceras con `helmet` y gestión de `CORS`.

### 2. Frontend (Cliente Web)
*   **Tecnología:** HTML5, CSS3 (Variables CSS, Flexbox/Grid), JavaScript Vanilla (ES6+).
*   **Paradigma:** POO en el cliente.
    *   `ServicioApi`: Clase centralizada para realizar peticiones `fetch` al backend.
    *   `CarritoCompras`: Clase que gestiona el estado del carrito y la persistencia en `localStorage`.
    *   `GestorAutenticacion`: Clase para manejo de sesiones y UI dependiente del usuario.

---

## 📂 Estructura de Directorios

```
proyecto/
├── backend/
│   ├── basedatos/          # Scripts SQL para creación y poblado de la BD
│   ├── middleware/         # Middlewares de Express (Auth, Admin)
│   ├── routes/             # Definición de rutas de la API
│   ├── services/           # Servicios auxiliares (ej. Correo)
│   ├── db.js               # Configuración de conexión MySQL (Pool)
│   └── server.js           # Punto de entrada del servidor
├── css/                    # Estilos modulares por página
├── js/                     # Lógica del frontend (Clases y scripts)
├── imagenes/               # Recursos estáticos
├── .env                    # Variables de entorno (Credenciales BD, JWT)
├── iniciar-servidor.bat    # Script de arranque rápido para Windows
└── index.html              # Página principal
```

---

## ⚙️ Guía de Instalación y Configuración

### Prerrequisitos
*   **Node.js** (v14 o superior) instalado.
*   **MySQL Server** (v8.0 recomendado) instalado y ejecutándose.

### Paso 1: Base de Datos
1.  Abra su cliente de MySQL (Workbench, consola, etc.).
2.  Localice el script en `backend/basedatos/super_tienda_esquema.sql`.
3.  Ejecute todo el contenido del script. Esto creará la base de datos `super_tienda_db`, las tablas y datos de prueba iniciales.

### Paso 2: Configuración de Credenciales
1.  En la raíz del proyecto, ubique el archivo `.env`.
2.  Edite las variables según su configuración local de MySQL:

```env
BD_HOST=localhost
BD_PUERTO=3306
BD_USUARIO=root        <-- Cambie por su usuario (ej. root)
BD_CONTRASENA=1234     <-- Cambie por su contraseña
BD_NOMBRE=super_tienda_db
```

### Paso 3: Instalación de Dependencias
Abra una terminal en la carpeta raíz del proyecto y ejecute:

```bash
npm install
```

### Paso 4: Ejecución
Para iniciar el servidor, puede usar el script automático en Windows:
*   Doble clic en `iniciar-servidor.bat`.

O manualmente desde la terminal:
```bash
node backend/server.js
```
El servidor iniciará en `http://localhost:3000`.

---

## 🔌 API REST - Referencia Rápida

La API expone los siguientes recursos principales. Todas las respuestas son en formato JSON.

### Autenticación
*   `POST /api/autenticacion/registro`: Crear cuenta.
*   `POST /api/autenticacion/login`: Obtener Token JWT.

### Productos
*   `GET /api/productos`: Listar catálogo (soporta filtros `?categoria=X&precioMin=Y`).
*   `GET /api/productos/:id`: Detalle de producto.
*   `POST /api/productos`: Crear producto (Requiere Token Admin).

### Órdenes
*   `POST /api/ordenes`: Crear nueva compra (Requiere Token).
*   `GET /api/ordenes`: Ver historial de compras (Requiere Token).

---

## 🛠️ Buenas Prácticas Implementadas

1.  **Separación de Responsabilidades:** El frontend no accede a la BD directamente; todo pasa por la API.
2.  **Uso de Async/Await:** Código asíncrono limpio y manejable tanto en servidor como en cliente.
3.  **Validaciones:**
    *   **Frontend:** Validación visual de formularios antes de enviar.
    *   **Backend:** Validación de datos de entrada antes de procesar consultas SQL.
4.  **Seguridad:**
    *   Las contraseñas nunca se guardan en texto plano (se usa Hash).
    *   Uso de `Placeholders` (?) en consultas SQL para prevenir Inyección SQL.
5.  **Modularidad:** El código CSS y JS está dividido en archivos lógicos para facilitar el mantenimiento.

---

## 🧪 Testing

El proyecto incluye un script de pruebas automatizadas para verificar la salud de la API.
Para ejecutarlo (con el servidor corriendo):

```bash
node backend/tests/prueba_api.js
```

---

## 📝 Notas para Desarrolladores

*   **Modificar Estilos:** Los archivos CSS están en la carpeta `css/`. Se recomienda usar las variables definidas en `index.css` para mantener la consistencia de colores.
*   **Agregar Funcionalidad:**
    1.  Cree la ruta en `backend/routes/`.
    2.  Implemente la lógica en un Controlador (Clase).
    3.  Consuma el endpoint desde el frontend usando `ServicioApi`.

---
*Documentación generada para el proyecto Super Tienda - 2025*
