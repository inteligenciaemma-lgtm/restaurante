# Diseño del Sistema GastroPyme

Este documento describe la arquitectura y el diseño de alto nivel para la plataforma GastroPyme, un sistema de gestión de restaurantes (SaaS). El sistema está diseñado para ser modular, permitiendo a los clientes activar o desactivar funcionalidades según sus necesidades.

## Arquitectura General

El sistema sigue una arquitectura cliente-servidor:

-   **Frontend:** Una Single Page Application (SPA) desarrollada preferiblemente en **React**. La interfaz será *responsive* con un enfoque "Tablet-First".
-   **Backend:** Una API REST/GraphQL que gestiona la lógica de negocio y la comunicación con la base de datos.
-   **Base de Datos:** Una base de datos relacional (ej. PostgreSQL) para almacenar todos los datos de la aplicación.

## Módulos del Sistema

A continuación se detallan los 8 módulos principales del sistema.

---

### 1. Punto de Venta (POS)

-   **Descripción:** El núcleo del sistema para la operación diaria. Permite registrar ventas de forma rápida y eficiente.
-   **Componentes Clave:**
    -   Grid de productos visual con imágenes, nombres y precios.
    -   Buscador y filtros de productos por categoría.
    -   Ticket/resumen del pedido actual.
    -   Funcionalidad para modificar cantidades, eliminar ítems y aplicar descuentos.
    -   Modal de pago para finalizar la transacción.
-   **Dependencias:**
    -   **Gestión de Inventario:** Para descontar el stock de los insumos correspondientes a los productos vendidos.
    -   **Gestión de Usuarios:** Para asociar la venta a un empleado.
    -   **CRM y Lealtad:** Para asignar puntos o aplicar recompensas a clientes.
    -   **Informes:** Para registrar los datos de la venta.
-   **Archivos Creados (Backend):**
    -   `backend/routes/pos.js`: Endpoints de la API para procesar ventas y obtener productos.

---

### 2. Gestión de Usuarios y Caja

-   **Descripción:** Control de acceso, roles de usuario y gestión de turnos de caja.
-   **Componentes Clave:**
    -   Gestión de perfiles de empleados (crear, editar, eliminar).
    -   Asignación de roles (Administrador, Empleado).
    -   Funcionalidad de apertura y cierre de caja.
    -   Historial de cierres de caja.
-   **Dependencias:**
    -   **Auditoría:** Para registrar acciones sensibles como la eliminación de un usuario.
-   **Archivos Creados (Backend):**
    -   `backend/routes/users.js`: Endpoints para la gestión de usuarios (CRUD).
    -   `backend/routes/cash.js`: Endpoints para la gestión de la caja.

---

### 3. Gestión de Inventario y Costos

-   **Descripción:** Control de insumos, recetas y costos de productos.
-   **Componentes Clave:**
    -   Tabla de insumos (nombre, stock actual, unidad, costo promedio).
    -   Formularios para añadir insumos, registrar compras y realizar ajustes manuales.
    -   Asociación de insumos a productos para definir recetas y calcular costos.
-   **Dependencias:**
    -   **Punto de Venta (POS):** Descuenta automáticamente el stock al realizar una venta.
-   **Archivos Creados (Backend):**
    -   `backend/routes/inventory.js`: Endpoints de la API para gestionar insumos y productos.

---

### 4. Informes y Estadísticas

-   **Descripción:** Visualización de datos financieros y operativos para la toma de decisiones.
-   **Componentes Clave:**
    -   Selector de rango de fechas.
    -   Reportes: Financiero, Ventas por Producto, Horas Pico.
    -   Gráficos y tablas para visualizar los datos (usando librerías como Chart.js o Recharts).
-   **Dependencias:**
    -   Recopila datos de casi todos los demás módulos (POS, Inventario, CRM).
-   **Archivos Creados (Backend):**
    -   `backend/routes/reports.js`: Endpoints para generar los datos de los informes.

---

### 5. Asesor Inteligente (IA)

-   **Descripción:** Ofrece recomendaciones proactivas para mejorar el negocio analizando los datos del sistema.
-   **Componentes Clave:**
    -   Widget en el dashboard principal con la última recomendación.
    -   Ejemplos: Sugerir promociones en horas de baja afluencia, identificar productos poco rentables.
-   **Dependencias:**
    -   **Informes y Estadísticas:** Utiliza los datos analizados para generar sus recomendaciones.
-   **Archivos Creados (Backend):**
    -   `backend/services/ai_advisor.js`: Lógica para analizar datos y generar insights. Podría ejecutarse como un trabajo programado (cron job).

---

### 6. Gestión de Mesas y Comandas

-   **Descripción:** Mapa digital del restaurante para gestionar el estado de las mesas y el flujo de clientes.
-   **Componentes Clave:**
    -   Editor visual simple (drag-and-drop) para configurar el mapa de mesas.
    -   Visualización del estado de cada mesa en tiempo real (libre, ocupada, pidiendo cuenta).
-   **Dependencias:**
    -   **Punto de Venta (POS):** Las órdenes generadas en el POS se asocian a una mesa.
-   **Archivos Creados (Backend):**
    -   `backend/routes/tables.js`: Endpoints para gestionar el estado y la configuración de las mesas.

---

### 7. CRM y Programa de Lealtad

-   **Descripción:** Gestiona la base de datos de clientes y configura programas de fidelización.
-   **Componentes Clave:**
    -   Tabla de clientes (nombre, contacto, última visita, puntos).
    -   Formulario para configurar reglas de acumulación de puntos y recompensas.
-   **Dependencias:**
    -   **Punto de Venta (POS):** Para que los clientes acumulen puntos con sus compras.
-   **Archivos Creados (Backend):**
    -   `backend/routes/crm.js`: Endpoints de la API para gestionar clientes y el programa de lealtad.

---

### 8. Auditoría y Trazabilidad

-   **Descripción:** Registro inmutable de todas las acciones sensibles realizadas en el sistema.
-   **Componentes Clave:**
    -   Tabla de registros con columnas: Fecha/Hora, Usuario, Acción, Detalles.
    -   Filtros por fecha, usuario y tipo de acción.
-   **Dependencias:**
    -   Es un módulo transversal que se integra con todos los demás para registrar eventos importantes (ej. venta anulada, cambio de precio, eliminación de usuario).
-   **Archivos Creados (Backend):**
    -   `backend/middleware/audit.js`: Un middleware en el backend que intercepta acciones sensibles y las registra en la base de datos.