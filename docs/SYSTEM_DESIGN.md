# Diseño del Sistema GastroPyme (v3)

Este documento describe la arquitectura y el diseño funcional de la plataforma GastroPyme. El sistema está diseñado para ser una base operativa sólida para nuevos restaurantes, con mejoras inteligentes opcionales que añaden valor a medida que el negocio crece.

## Arquitectura del Backend

El backend utiliza una arquitectura en capas:
-   **Rutas (`/routes`):** Manejan las peticiones y respuestas HTTP.
-   **Servicios (`/services`):** Contienen la lógica de negocio. Cada servicio se enfoca en las funcionalidades esenciales de su módulo, con puntos de extensión para capacidades de IA.

---

## Módulos del Sistema: Funcionalidad Esencial y Mejoras Inteligentes

### 1. Punto de Venta (POS)
-   **Funcionalidades Esenciales:**
    -   Crear, modificar y guardar órdenes asociadas a mesas o para llevar.
    -   Registrar pagos (efectivo, tarjeta).
    -   Aplicar descuentos a productos o al total.
    -   Anular ítems o ventas completas (acción auditada).
    -   Dividir una cuenta para permitir pagos separados.
-   **Mejoras con Inteligencia Artificial:**
    -   **Sugerencias de Venta (Upselling):** Mientras se toma la orden, el sistema sugiere productos complementarios basados en patrones históricos de consumo (ej. "añadir queso extra").

### 2. Gestión de Usuarios y Caja
-   **Funcionalidades Esenciales:**
    -   Crear y gestionar usuarios con roles (Admin, Empleado).
    -   Definir permisos básicos por rol.
    -   Realizar aperturas y cierres de caja.
    -   Registrar movimientos de efectivo (entradas/salidas) durante un turno.
-   **Mejoras con Inteligencia Artificial:**
    -   **Optimización de Horarios:** Sugiere el número óptimo de empleados por turno basándose en la predicción de afluencia de clientes.

### 3. Gestión de Inventario y Costos
-   **Funcionalidades Esenciales:**
    -   Registrar insumos y asociarlos a recetas de productos.
    -   Descontar stock automáticamente con cada venta.
    -   Registrar compras a proveedores y mermas (desperdicio).
    -   Generar alertas manuales o automáticas de stock bajo.
-   **Mejoras con Inteligencia Artificial:**
    -   **Órdenes de Compra Predictivas:** Genera una lista de compras sugerida, prediciendo el consumo de insumos para la siguiente semana.

### 4. Informes y Estadísticas
-   **Funcionalidades Esenciales:**
    -   Dashboard con KPIs del día (ventas totales, ticket promedio).
    -   Generar reportes de ventas (por producto, por hora, etc.).
    -   Exportar datos a CSV/PDF.
-   **Mejoras con Inteligencia Artificial:**
    -   **Motor de Insights Automáticos:** En lugar de solo mostrar gráficos, el sistema genera frases que explican los datos (ej. "Las ventas de 'Pizza' han subido un 20% los fines de semana").

### 5. Asesor Inteligente (IA)
-   **Este módulo es inherentemente de IA y actúa como el "cerebro" que potencia las mejoras en los otros módulos.**
-   **Funcionalidades Esenciales (del Módulo):**
    -   Analizar datos de ventas, inventario y clientes.
    -   Generar recomendaciones proactivas para el dueño del negocio.
    -   **Ejemplo:** "El plato 'Salmón a la parrilla' tiene baja rotación y su costo ha subido. Sugerencia: Crear una promoción para liquidar el stock actual."

### 6. Gestión de Mesas y Comandas
-   **Funcionalidades Esenciales:**
    -   Crear un mapa visual del restaurante (mesas y sillas).
    -   Asignar órdenes a mesas y cambiar su estado (libre, ocupada, etc.).
    -   Enviar comandas a centros de preparación (ej. impresoras en cocina/barra).
-   **Mejoras con Inteligencia Artificial:**
    -   **Predicción de Tiempos de Espera:** Estima el tiempo de espera para clientes nuevos cuando el restaurante está lleno.

### 7. CRM y Programa de Lealtad
-   **Funcionalidades Esenciales:**
    -   Crear una base de datos de clientes.
    -   Configurar un programa de lealtad simple (acumulación de puntos).
    -   Permitir el canje de puntos/recompensas en el POS.
    -   Ver el historial de visitas de un cliente.
-   **Mejoras con Inteligencia Artificial:**
    -   **Detección de Clientes en Riesgo:** Identifica a clientes leales que han dejado de visitar y sugiere enviarles una oferta de reactivación.

### 8. Auditoría y Trazabilidad
-   **Funcionalidades Esenciales:**
    -   Registrar automáticamente todas las acciones sensibles: anulaciones, descuentos, cambios de precio, ajustes manuales de inventario.
    -   Permitir al administrador consultar el log de auditoría con filtros.
-   **Mejoras con Inteligencia Artificial:**
    -   **Detección de Anomalías en Transacciones:** Alerta silenciosamente al administrador sobre patrones de operación inusuales que podrían indicar fraude (ej. exceso de anulaciones en efectivo por parte de un empleado).