# 🧪 GUÍA DE TESTING INDIVIDUAL DE BOTONES - GASTROPYME

## 📋 **CHECKLIST COMPLETO DE TESTING**

*Fecha creación: 3 Septiembre 2025*
*Estado: Pendiente de ejecución*

---

## 📱 **MÓDULO 1: POS - TESTING EXHAUSTIVO**

### **🛒 BOTONES DE PRODUCTOS (12 productos):**
```bash
□ Espresso ($6,500) → Clic debe agregar a orden
□ Cappuccino ($7,500) → Verificar precio correcto
□ Bruschetta ($18,500) → Confirmar agregado a carrito
□ Pasta Carbonara ($22,000) → Validar cantidad 1
□ Pizza Margherita ($25,000) → Verificar total actualizado
□ Risotto ($28,000) → Confirmar en orden items
□ Tiramisu ($12,000) → Validar cálculos
□ Gelato ($8,000) → Verificar subtotal
□ Ensalada César ($15,500) → Confirmar IVA 19%
□ Salmón Grill ($35,000) → Validar total final
□ Vino Tinto ($45,000) → Verificar persistencia
□ Panna Cotta ($14,000) → Confirmar en DB

VALIDACIONES POR CADA PRODUCTO:
✓ Se agrega visualmente al carrito
✓ Precio aparece correctamente  
✓ Cantidad inicial = 1
✓ Subtotal se actualiza
✓ IVA se calcula (19%)
✓ Total se recalcula
✓ Toast notification aparece
```

### **🗂️ BOTONES DE ORDEN:**
```bash
□ "Limpiar Orden" → clearOrder()
  ✓ Limpia array orderItems
  ✓ Resetea totales a 0
  ✓ Limpia UI visualmente
  ✓ Muestra mensaje confirmación

□ "Guardar Orden" → saveOrder() 
  ✓ Persiste en localStorage
  ✓ Guarda en PostgreSQL
  ✓ Muestra toast éxito
  ✓ Genera ID único

□ "Procesar Pago" → processPayment()
  ✓ Abre modal de pago
  ✓ Muestra total correcto
  ✓ Habilita métodos pago
  ✓ Valida orden no vacía
```

### **💳 BOTONES DE MÉTODOS DE PAGO:**
```bash
□ "Efectivo" → selectPaymentMethod('cash')
  ✓ Activa campos efectivo
  ✓ Habilita cálculo cambio
  ✓ Muestra input recibido
  ✓ Calcula cambio automático

□ "Tarjeta" → selectPaymentMethod('card')
  ✓ Muestra campos tarjeta
  ✓ Valida número tarjeta
  ✓ Verifica fecha vencimiento
  ✓ Simula procesamiento

□ "Transferencia" → selectPaymentMethod('transfer')
  ✓ Muestra datos transferencia
  ✓ Genera referencia
  ✓ Confirma recepción
  ✓ Actualiza estado

□ "Wompi" → selectPaymentMethod('wompi')
  ✓ Integración real Wompi
  ✓ Abre widget pago
  ✓ Maneja respuesta
  ✓ Confirma transacción
```

### **❌ BOTONES DE ELIMINAR:**
```bash
□ Botón "✕" en cada item → removeFromOrder(productId)
  ✓ Elimina item específico
  ✓ Recalcula totales
  ✓ Actualiza UI
  ✓ Toast confirmación
```

---

## 👥 **MÓDULO 2: USUARIOS - TESTING EXHAUSTIVO**

### **➕ BOTÓN CREAR USUARIO:**
```bash
□ "Nuevo Usuario" → openCreateUserModal()
  ✓ Abre modal crear usuario
  ✓ Formulario vacío inicialmente
  ✓ Campos requeridos marcados
  ✓ Validaciones activas

□ "Crear Usuario" (submit) → createUser()
  ✓ Valida campos requeridos
  ✓ Encripta contraseña
  ✓ Guarda en PostgreSQL
  ✓ Actualiza lista usuarios
  ✓ Cierra modal
  ✓ Muestra toast éxito
```

### **✏️ BOTONES EDITAR (por cada usuario):**
```bash
□ Botón "✏️" → editUser(userId)
  ✓ Abre modal edición
  ✓ Carga datos actuales
  ✓ Permite modificación
  ✓ Valida cambios

□ "Guardar Cambios" → updateUser()
  ✓ Actualiza en PostgreSQL
  ✓ Refresca lista
  ✓ Toast confirmación
  ✓ Cierra modal
```

### **🗑️ BOTONES ELIMINAR:**
```bash
□ Botón "🗑️" → deleteUser(userId)
  ✓ Muestra confirmación
  ✓ Elimina de PostgreSQL
  ✓ Actualiza estadísticas
  ✓ Refresca lista
  ✓ Toast confirmación
```

### **🔧 OTROS BOTONES:**
```bash
□ "Cambiar Contraseña" → changePassword()
□ Filtros de rol → filterByRole()
□ Filtros estado → filterByStatus()
□ Paginación → nextPage()/prevPage()
```

---

## 📦 **MÓDULO 3: INVENTARIO - TESTING EXHAUSTIVO**

### **➕ BOTONES AGREGAR:**
```bash
□ "Agregar Item" → addInventoryItem()
  ✓ Abre modal formulario
  ✓ Valida campos requeridos
  ✓ Calcula valores automáticamente
  ✓ Guarda en PostgreSQL
  ✓ Actualiza dashboard
  ✓ Toast confirmación
```

### **📦 BOTONES MOVIMIENTOS:**
```bash
□ "Recibir Mercancía" → receiveInventory()
  ✓ Abre modal recepción
  ✓ Suma al stock actual
  ✓ Registra movimiento
  ✓ Actualiza valorización

□ "Registrar Movimiento" → recordMovement()
  ✓ Permite entrada/salida
  ✓ Calcula nuevo stock
  ✓ Valida stock mínimo
  ✓ Alerta stock bajo

□ "Transferir Items" → transferItems()
  ✓ Valida stock disponible
  ✓ Registra salida origen
  ✓ Registra entrada destino
  ✓ Actualiza ambos stocks
```

### **📊 BOTONES REPORTES:**
```bash
□ "Generar Reporte" → generateInventoryReport()
  ✓ Calcula métricas actuales
  ✓ Genera PDF/Excel
  ✓ Incluye alertas stock
  ✓ Valorización completa
```

---

## 🏠 **MÓDULO 4: MESAS - TESTING EXHAUSTIVO**

### **📅 BOTONES RESERVAS:**
```bash
□ "Nueva Reserva" → createReservation()
  ✓ Abre formulario reserva
  ✓ Valida disponibilidad mesa
  ✓ Confirma fecha/hora
  ✓ Guarda en calendario
  ✓ Envía confirmación

□ "Asignar Mesa" → assignTable()
  ✓ Cambia estado mesa
  ✓ Registra ocupación
  ✓ Inicia timer tiempo
  ✓ Actualiza dashboard
```

### **🚶 BOTONES OPERACIONES:**
```bash
□ "Walk-in" → handleWalkIn()
  ✓ Busca mesa disponible
  ✓ Asigna automáticamente
  ✓ Registra cliente walk-in
  ✓ Actualiza estados

□ "Cambiar Estado Mesa" → changeTableStatus()
  ✓ Disponible → Ocupada
  ✓ Ocupada → Limpieza
  ✓ Limpieza → Disponible
  ✓ Reservada → Ocupada
```

---

## 💰 **MÓDULO 5: CAJA - TESTING EXHAUSTIVO**

### **🔓 BOTONES CAJA:**
```bash
□ "Abrir Caja" → openCashSession()
  ✓ Registra apertura
  ✓ Balance inicial
  ✓ Inicia turno
  ✓ Habilita operaciones

□ "Cerrar Caja" → closeCashSession()
  ✓ Calcula totales día
  ✓ Muestra diferencias
  ✓ Registra cierre
  ✓ Genera reporte
```

### **💸 BOTONES MOVIMIENTOS:**
```bash
□ "Gasto Rápido" → quickExpense()
  ✓ Formulario simplificado
  ✓ Resta del balance
  ✓ Categoriza automático
  ✓ Registra movimiento

□ "Registrar Gasto" → recordExpense()
  ✓ Formulario completo
  ✓ Valida categoría
  ✓ Requiere justificación
  ✓ Actualiza reportes
```

---

## 🤝 **MÓDULO 6: CRM - TESTING EXHAUSTIVO**

### **👥 BOTONES CLIENTES:**
```bash
□ "Nuevo Cliente" → createClient()
  ✓ Formulario completo cliente
  ✓ Valida información contacto
  ✓ Asigna segmento automático
  ✓ Inicia programa lealtad

□ "Importar Clientes" → importClients()
  ✓ Valida formato archivo
  ✓ Procesa CSV/Excel
  ✓ Elimina duplicados
  ✓ Reporta resultados
```

### **📢 BOTONES CAMPAÑAS:**
```bash
□ "Nueva Campaña" → createCampaign()
  ✓ Define audiencia target
  ✓ Configura mensaje
  ✓ Programa envío
  ✓ Trackea apertura

□ "Activar Campaña" → activateCampaign()
  ✓ Valida configuración
  ✓ Inicia envío masivo
  ✓ Monitorea entrega
  ✓ Registra métricas
```

---

## 📊 **MÓDULO 7: REPORTES - TESTING EXHAUSTIVO**

### **📋 BOTONES GENERACIÓN:**
```bash
□ "Generar Reporte" → generateReport()
  ✓ Valida parámetros
  ✓ Consulta datos PostgreSQL
  ✓ Aplica filtros
  ✓ Genera visualización

□ "Exportar (CSV)" → exportCSV()
  ✓ Formatea datos correctamente
  ✓ Genera archivo descargable
  ✓ Incluye headers
  ✓ Maneja caracteres especiales

□ "Exportar (PDF)" → exportPDF()
  ✓ Genera diseño profesional
  ✓ Incluye gráficos
  ✓ Logo y branding
  ✓ Paginación correcta
```

---

## 🔍 **MÓDULO 8: AUDITORÍA - TESTING EXHAUSTIVO**

### **🔍 BOTONES BÚSQUEDA:**
```bash
□ "Filtrar Logs" → filterAuditLogs()
  ✓ Aplica filtros fecha
  ✓ Filtra por usuario
  ✓ Filtra por acción
  ✓ Filtra severidad

□ "Detectar Fraude" → detectFraud()
  ✓ Analiza patrones
  ✓ Identifica anomalías
  ✓ Genera alertas
  ✓ Reporta incidencias

□ "Escaneo Seguridad" → securityScan()
  ✓ Verifica vulnerabilidades
  ✓ Chequea permisos
  ✓ Valida configuración
  ✓ Genera recomendaciones
```

---

## ✅ **METODOLOGÍA DE TESTING**

### **PASOS POR CADA BOTÓN:**

1. **🖱️ INTERACCIÓN:**
   - Hacer clic en el botón
   - Verificar respuesta visual inmediata
   - Confirmar feedback usuario

2. **📱 UI/UX:**
   - Estados loading aparecen
   - Modales se abren correctamente
   - Formularios se validan
   - Toast notifications

3. **🗄️ BASE DE DATOS:**
   - Datos se guardan PostgreSQL
   - Integridad referencial
   - Transacciones atómicas
   - Rollback en errores

4. **🔍 VALIDACIONES:**
   - Campos requeridos
   - Formatos correctos
   - Rangos válidos
   - Consistencia datos

5. **📊 EFECTOS SECUNDARIOS:**
   - Estadísticas actualizadas
   - Caches invalidados
   - Notificaciones enviadas
   - Logs de auditoría

---

## 📝 **PLANTILLA DE REPORTE**

```bash
BOTÓN TESTEADO: [Nombre del botón]
MÓDULO: [POS/Usuarios/Inventario/etc]
FECHA: [DD/MM/YYYY]
TESTER: [Nombre]

RESULTADOS:
✅ Interacción UI: [OK/FALLO]
✅ Funcionalidad: [OK/FALLO]  
✅ Persistencia DB: [OK/FALLO]
✅ Validaciones: [OK/FALLO]
✅ Efectos secundarios: [OK/FALLO]

ERRORES ENCONTRADOS:
- [Descripción error 1]
- [Descripción error 2]

ESTADO FINAL: [APROBADO/RECHAZADO/PENDIENTE]
```

---

**🎯 OBJETIVO: 80+ BOTONES TESTEADOS Y APROBADOS**

*Guía creada el 3 de Septiembre 2025*
*Para completar el 5% restante del sistema*