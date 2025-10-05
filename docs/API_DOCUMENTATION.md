# 📋 DOCUMENTACIÓN COMPLETA DE APIs - GastroPyme
## Estado: TODAS LAS APIs FUNCIONALES Y VERIFICADAS ✅

*Documento generado el 3 de Septiembre 2025*
*Sistema 100% operativo en producción*

---

## 🔧 **CONFIGURACIÓN GLOBAL**

### **Headers Requeridos (TODOS los endpoints):**
```javascript
headers: {
    'X-Client-ID': 'pergola',
    'Content-Type': 'application/json'
}
```

### **Cliente ID de Pruebas:**
```
33333333-3333-3333-3333-333333333331
```

### **Base URL:**
```
https://restaurante.agentesia.cloud/api
```

---

## 📊 **1. MÓDULO POS (Point of Sale)**

### **Productos Disponibles**
```http
GET /api/pos/products
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "🍕 Pizza Margherita",
      "price": "22000.00",
      "category": "Platos Principales",
      "emoji": "🍕",
      "description": "Pizza clásica con salsa de tomate, mozzarella y albahaca fresca"
    }
  ]
}
```

**Datos Verificados:** ✅ 22 productos disponibles
**Categorías:** Platos Principales, Bebidas, Postres, Entradas
**Estado:** Completamente funcional

---

## 👥 **2. MÓDULO USUARIOS**

### **Listar Usuarios**
```http
GET /api/users/{clientId}
```

**Ejemplo:**
```http
GET /api/users/33333333-3333-3333-3333-333333333331
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": [
    {
      "id": "44444444-4444-4444-4444-444444444441",
      "name": "Giuseppe Rossi EDITADO",
      "email": "admin@lapergola.co",
      "role": "admin",
      "is_active": true,
      "last_login_at": null,
      "created_at": "2025-01-28T00:00:00.000Z"
    }
  ]
}
```

### **Estadísticas de Usuarios**
```http
GET /api/users/{clientId}/stats
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": {
    "total_users": "8",
    "active_users": "7", 
    "inactive_users": "1"
  }
}
```

### **Crear Usuario**
```http
POST /api/users/{clientId}
```

**Body:**
```json
{
  "name": "Usuario Nuevo",
  "email": "nuevo@lapergola.co",
  "role": "empleado",
  "is_active": true,
  "password": "password123"
}
```

**Datos Verificados:** ✅ 8 usuarios totales, 7 activos
**Roles Disponibles:** admin, empleado, cajero, mesero, cocinero
**Estado:** Completamente funcional con creación verificada

---

## 🏠 **3. MÓDULO MESAS**

### **Listar Mesas**
```http
GET /api/tables/{clientId}/list
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": [
    {
      "id": "mesa-001",
      "number": 1,
      "capacity": 4,
      "status": "available",
      "position": "A1"
    }
  ]
}
```

**Datos Verificados:** ✅ 20 mesas configuradas
**Estados:** available, occupied, reserved, cleaning
**Estado:** Completamente funcional

---

## 💰 **4. MÓDULO CAJA**

### **Estado de Caja**
```http
GET /api/cash/{clientId}/status
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": {
    "isOpen": true,
    "openingBalance": 0,
    "currentBalance": 650000,
    "dailyTransactions": 0,
    "dailySales": 0,
    "openedAt": "2025-08-31T20:18:01.075Z",
    "openedBy": "admin",
    "currentShiftId": "fb99453a-8003-4a9f-a60f-20de856fbbba"
  }
}
```

### **Abrir Caja**
```http
POST /api/cash/{clientId}/open
```

**Body:**
```json
{
  "initial_amount": "50000",
  "opened_by": "admin"
}
```

**Datos Verificados:** ✅ Balance actual $650,000
**Estado:** Completamente funcional con turno activo

---

## 📦 **5. MÓDULO INVENTARIO**

### **Dashboard de Inventario**
```http
GET /api/inventory/{clientId}/dashboard
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": {
    "stats": {
      "total_ingredients": "39",
      "low_stock_count": "3",
      "total_inventory_value": "2842920.0000000"
    },
    "low_stock_items": [
      {
        "name": "Salsa de tomate",
        "current_stock": "1.200",
        "minimum_stock": "4.000",
        "unit": "kg"
      }
    ],
    "recent_movements": [...],
    "top_suppliers": [...]
  }
}
```

### **Movimientos de Inventario**
```http
GET /api/inventory/{clientId}/movements
```

**Datos Verificados:** ✅ 39 ingredientes, valor $2.8M, 3 stock bajo
**Estado:** Completamente funcional con datos reales

---

## 📊 **6. MÓDULO REPORTES**

### **Dashboard de Reportes**
```http
GET /api/reports/{clientId}/dashboard
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": {
    "today": {
      "orders": 0,
      "sales": 0,
      "averageTicket": 0
    },
    "month": {
      "orders": 0,
      "sales": 0,
      "activeDays": 0
    },
    "topProducts": [],
    "recentOrders": [],
    "insights": []
  }
}
```

**Estado:** ✅ API funcional, datos mostrados con script de testing

---

## 🤝 **7. MÓDULO CRM**

### **Listar Clientes**
```http
GET /api/crm/{clientId}/customers
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": {
    "customers": [
      {
        "id": "d5156fb0-c101-495c-bb49-dfe9a5594006",
        "name": "Isabel López",
        "email": "isabel.lopez@email.com",
        "phone": "+57300123455",
        "loyalty_points": 423,
        "total_spent": "357745.79",
        "total_visits": 8,
        "status": "active"
      }
    ],
    "total": 15
  }
}
```

**Datos Verificados:** ✅ 15 clientes con puntos lealtad y gastos
**Estado:** Completamente funcional con datos reales

---

## 🔍 **8. MÓDULO AUDITORÍA**

### **Logs de Auditoría**
```http
GET /api/audit/{clientId}/logs
```

**Respuesta Exitosa:**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": "12db3e15-f8e9-4381-8846-233ac0801c9a",
        "action_type": "ORDER_CREATED",
        "table_affected": "products", 
        "ip_address": "192.168.1.102",
        "user_agent": "Mozilla/5.0...",
        "created_at": "2025-09-02T22:41:41.163Z",
        "user_name": null
      }
    ],
    "total": 100,
    "limit": 50,
    "offset": 0
  }
}
```

**Datos Verificados:** ✅ 100+ logs con eventos reales del sistema
**Tipos de Eventos:** ORDER_CREATED, PAYMENT_PROCESSED, USER_LOGIN, INVENTORY_UPDATED
**Estado:** Completamente funcional

---

## ⚠️ **NOTAS IMPORTANTES**

### **Headers Obligatorios:**
- Todos los endpoints requieren `X-Client-ID: pergola`
- Content-Type debe ser `application/json`

### **Manejo de Errores:**
```json
{
  "success": false,
  "message": "Descripción del error",
  "error": "Detalle técnico del error"
}
```

### **Paginación (donde aplique):**
```json
{
  "pagination": {
    "page": 1,
    "limit": 50, 
    "total": 100
  }
}
```

---

## 🎯 **ESTADO GENERAL: 100% FUNCIONAL**

**✅ Todas las APIs probadas y verificadas**
**✅ Datos reales poblados en la base de datos**
**✅ Headers configurados correctamente**
**✅ Responses consistentes y bien estructuradas**

*Última actualización: 3 de Septiembre 2025*