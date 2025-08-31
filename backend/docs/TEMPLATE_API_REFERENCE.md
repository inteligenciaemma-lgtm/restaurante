# 📝 API Reference para Templates - GastroPyme

## Resumen
Esta documentación especifica las **funciones y endpoints** que cada template (módulo) debe integrar para aprovechar la **Inteligencia Nocturna** e **Inteligencia Activa** del sistema.

Cada template corresponde a un módulo del sistema y debe conectarse a estas APIs para obtener datos inteligentes.

---

## 🏪 Módulo 1: Punto de Venta (POS)

### Template: `pos.html` / Componente POS

#### 🔧 Funciones Principales del Backend
```javascript
// Servicios disponibles
const posService = require('./services/posService');

// Métodos según arquitectura PDF
posService.createOrder(orderData, performingUser)
posService.addItemToOrder(orderId, itemData, performingUser)  // ⚡ PUNTO CLAVE PARA IA ACTIVA
posService.closeOrderAndGenerateBill(orderId, performingUser)
posService.cancelOrder(orderId, reason, performingUser)
```

#### 📡 Endpoints para el Template
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `POST` | `/api/pos/:clientId/orders/:orderId/items` | Añadir producto a orden | ⚡ **Retorna sugerencias de upselling** |
| `PUT` | `/api/pos/:clientId/orders/:orderId/close` | Cerrar orden | ⚡ **Descuento automático de inventario** |
| `POST` | `/api/pos/:clientId/orders/:orderId/cancel` | Cancelar orden | ⚡ **Análisis de fraude en tiempo real** |

#### 🎯 Integración de Sugerencias (CRÍTICO)
Cuando el template añade un producto, **DEBE** procesar las sugerencias:

```javascript
// REQUEST al añadir producto
POST /api/pos/:clientId/orders/:orderId/items
{
  "item": { "productId": "uuid-123", "quantity": 1 },
  "currentItems": [{ "productId": "uuid-456" }]  // ← Enviar items actuales
}

// RESPONSE (con inteligencia activa)
{
  "success": true,
  "data": {
    "order": { /* orden actualizada */ },
    "suggestions": [  // ← PROCESAR ESTAS SUGERENCIAS
      {
        "productId": "uuid-789",
        "name": "Papas Fritas",
        "price": 8500,
        "emoji": "🍟",
        "suggestionReason": "Los clientes suelen pedir esto juntos",
        "confidence": 0.85,
        "type": "frequent_combo"
      }
    ]
  }
}
```

#### 🎨 UX Recomendado para Sugerencias
1. **Mostrar popup/modal** con productos sugeridos
2. **Botón "Añadir"** para cada sugerencia
3. **Explicar el "por qué"** usando `suggestionReason`
4. **Indicador visual** de confianza con `confidence`

---

## 👥 Módulo 2: Gestión de Usuarios y Caja

### Template: `users.html` / Componente Users & Cash

#### 📡 Endpoints para Predicciones de Personal
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/staffing/:clientId/predictions` | Predicciones de personal para próxima semana | 🌙 **Generado por job nocturno** |
| `GET` | `/api/staffing/:clientId/suggestions/today` | Sugerencia de personal para hoy | 🌙 **Pre-calculado de madrugada** |

#### 🔧 Funciones del Backend
```javascript
// Para implementar en userService.js
userService.getStaffingPredictions(clientId, dateRange)
userService.getTodayStaffingSuggestion(clientId)
userService.startShift(userId, shiftType)
userService.closeShift(shiftId, closeoutData)
```

#### 📊 Estructura de Datos de Predicciones
```javascript
// GET /api/staffing/:clientId/predictions
{
  "success": true,
  "data": {
    "predictions": [
      {
        "date": "2024-12-01",
        "shift_type": "full_day",
        "waiters_needed": 3,
        "kitchen_staff_needed": 2,
        "predicted_orders": 65,
        "confidence_score": 0.78,
        "factors": {
          "is_weekend": false,
          "historical_weeks": 8,
          "avg_orders_per_hour": 8.2
        }
      }
    ]
  }
}
```

---

## 📦 Módulo 3: Gestión de Inventario y Costos

### Template: `inventory.html` / Componente Inventory

#### 📡 Endpoints para Sugerencias de Compra
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/inventory/:clientId/purchase-suggestions` | Sugerencias de compra del día | 🌙 **Generado a las 3 AM** |
| `GET` | `/api/inventory/:clientId/stock/critical` | Ingredientes en estado crítico | 🌙 **Análisis nocturno** |

#### 🔧 Funciones del Backend
```javascript
// Para implementar en inventoryService.js  
inventoryService.getPurchaseSuggestions(clientId)
inventoryService.getCriticalStock(clientId)
inventoryService.updateStock(ingredientId, newQuantity)
inventoryService.getConsumptionAnalysis(clientId, ingredientId)
```

#### 📊 Estructura de Sugerencias de Compra
```javascript
// GET /api/inventory/:clientId/purchase-suggestions
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "ingredient_name": "Tomate",
        "current_stock": "2.5 kg",
        "suggested_quantity": "15 kg", 
        "estimated_cost": 45000,
        "urgency_level": "critical",  // critical, high, medium, low
        "reason": "Stock insuficiente. Quedan 0.8 días de inventario",
        "consumption_rate": "3.2 kg/día",
        "days_of_stock_remaining": 0.8
      }
    ]
  }
}
```

---

## 📈 Módulo 4: Informes y Analytics

### Template: `reports.html` / Componente Reports

#### 📡 Endpoints para Insights Automáticos
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/reports/:clientId/daily-insights` | Insights del día anterior | 🌙 **Generado a las 4 AM** |
| `GET` | `/api/reports/:clientId/insights/:date` | Insights de fecha específica | 🌙 **Histórico disponible** |

#### 🔧 Funciones del Backend
```javascript
// Para implementar en reportsService.js
reportsService.getDailyInsights(clientId, date)
reportsService.getWeeklyInsights(clientId, weekStart)
reportsService.getTopProducts(clientId, dateRange)
reportsService.getPeakHours(clientId, date)
```

#### 📊 Estructura de Insights
```javascript
// GET /api/reports/:clientId/daily-insights
{
  "success": true,
  "data": {
    "insights": [
      {
        "insight_type": "sales_summary",
        "insight_text": "Se registraron 67 órdenes por un total de $2,450,000",
        "priority": "normal",
        "sort_order": 1
      },
      {
        "insight_type": "product_performance", 
        "insight_text": "Producto estrella: Hamburguesa Clásica 🍔 (23 vendidas)",
        "priority": "normal",
        "sort_order": 2
      },
      {
        "insight_type": "peak_hours",
        "insight_text": "Hora pico: 13:00 hrs con 15 órdenes",
        "priority": "normal", 
        "sort_order": 3
      }
    ]
  }
}
```

---

## 🤖 Módulo 5: Asesor IA

### Template: `advisor.html` / Componente AI Advisor

#### 📡 Endpoints para Recomendaciones Estratégicas
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/advisor/:clientId/strategic-suggestions` | Recomendaciones del día | 🌙 **Generado a las 5 AM** |
| `GET` | `/api/advisor/:clientId/suggestions/:category` | Filtrar por categoría | 🌙 **staffing, inventory, sales, marketing** |

#### 🔧 Funciones del Backend
```javascript
// Para implementar en advisorService.js
advisorService.getStrategicSuggestions(clientId)
advisorService.getSuggestionsByCategory(clientId, category)
advisorService.markSuggestionAsCompleted(suggestionId)
advisorService.dismissSuggestion(suggestionId, reason)
```

#### 📊 Estructura de Recomendaciones
```javascript
// GET /api/advisor/:clientId/strategic-suggestions
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "id": "uuid-123",
        "category": "staffing",
        "title": "Optimización de Personal",
        "description": "Se recomienda 3 meseros y 2 personal de cocina para mañana",
        "priority": "medium",  // low, medium, high, critical
        "action_required": true,
        "is_completed": false,
        "created_date": "2024-12-01"
      },
      {
        "id": "uuid-456", 
        "category": "inventory",
        "title": "Inventario Crítico",
        "description": "⚠️ HAY 3 INGREDIENTES EN ESTADO CRÍTICO",
        "priority": "high",
        "action_required": true,
        "is_completed": false
      }
    ]
  }
}
```

---

## 🪑 Módulo 6: Gestión de Mesas

### Template: `tables.html` / Componente Tables

#### 📡 Endpoints para Gestión Inteligente
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/tables/:clientId/wait-time?partySize=4` | Tiempo de espera estimado | ⚡ **Cálculo en tiempo real** |
| `PUT` | `/api/tables/:clientId/:tableId/status` | Actualizar estado de mesa | ⚡ **Análisis de ocupación automático** |

#### 🔧 Funciones del Backend
```javascript
// Ya implementadas en activeIntelligenceService.js
WaitTimeService.calculateWaitTime(clientId, partySize)
WaitTimeService.updateOccupationTime(clientId, tableId, occupationMinutes)
```

#### 🎯 Integración del Template
```javascript
// Al consultar tiempo de espera
const response = await fetch(`/api/tables/${clientId}/wait-time?partySize=${partySize}`);
const { estimatedWaitMinutes, confidence, message } = response.data;

// Mostrar al cliente: "Tiempo estimado: 15 minutos (confianza: 80%)"

// Al liberar mesa, enviar tiempo de ocupación
await fetch(`/api/tables/${clientId}/${tableId}/status`, {
  method: 'PUT',
  body: JSON.stringify({ 
    status: 'available',
    occupationStartTime: '2024-12-01T14:30:00Z'  // ← IMPORTANTE para análisis
  })
});
```

---

## ❤️ Módulo 7: CRM y Lealtad

### Template: `crm.html` / Componente CRM

#### 📡 Endpoints para Campañas de Reactivación  
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/crm/:clientId/reengagement-campaigns` | Campañas del día | 🌙 **Generado a la 1 AM** |
| `GET` | `/api/crm/:clientId/customers/inactive` | Clientes inactivos | 🌙 **Análisis nocturno** |

#### 🔧 Funciones del Backend
```javascript
// Para implementar en crmService.js
crmService.getReengagementCampaigns(clientId)
crmService.getInactiveCustomers(clientId, daysSinceVisit)
crmService.addLoyaltyPoints(customerId, purchaseAmount)  // Ya existe
crmService.sendReengagementEmail(campaignId)
```

#### 📊 Estructura de Campañas
```javascript
// GET /api/crm/:clientId/reengagement-campaigns
{
  "success": true,
  "data": {
    "campaigns": [
      {
        "id": "uuid-123",
        "customer_name": "María González",
        "customer_email": "maria@email.com",
        "campaign_type": "vip",  // standard, frequent, vip
        "message": "🌟 Cliente VIP: Oferta especial del 20% de descuento!",
        "discount_percent": 20,
        "days_since_last_visit": 45,
        "customer_visit_count": 12,
        "customer_total_spent": 850000,
        "is_sent": false
      }
    ]
  }
}
```

---

## 🔒 Módulo 8: Auditoría y Seguridad

### Template: `audit.html` / Componente Audit

#### 📡 Endpoints para Alertas de Fraude
| Método | Endpoint | Descripción | Inteligencia |
|--------|----------|-------------|--------------|
| `GET` | `/api/audit/:clientId/fraud-alerts` | Alertas de fraude activas | ⚡ **Generadas en tiempo real** |
| `GET` | `/api/audit/:clientId/fraud-alerts/critical` | Solo alertas críticas | ⚡ **Filtro de severidad alta** |
| `PUT` | `/api/audit/:clientId/fraud-alerts/:alertId/resolve` | Marcar alerta como resuelta | Manual |

#### 🔧 Funciones del Backend
```javascript
// Ya implementadas en activeIntelligenceService.js
FraudDetectionService.analyzeAction(clientId, userId, actionType, details)

// Para implementar en auditService.js
auditService.getFraudAlerts(clientId, severity)
auditService.resolveAlert(alertId, resolutionNotes, resolvingUserId)
auditService.getAuditLogs(clientId, filters)
```

#### 📊 Estructura de Alertas de Fraude
```javascript
// GET /api/audit/:clientId/fraud-alerts
{
  "success": true,
  "data": {
    "alerts": [
      {
        "id": "uuid-123",
        "user_id": "uuid-456",
        "user_name": "Juan Pérez",
        "alert_type": "MULTIPLE_CANCELLATIONS",
        "description": "Usuario canceló 6 ventas en la última hora; Cancelación de venta de alto monto: $125000",
        "severity": "critical",  // low, medium, high, critical
        "evidence": {
          "riskScore": 85,
          "factors": ["excessive_cancellations: 6", "high_amount_cancellation: 125000"]
        },
        "is_resolved": false,
        "created_at": "2024-12-01T15:30:00Z"
      }
    ]
  }
}
```

#### 🚨 UX Recomendado para Alertas
1. **Badge/notificación** en header con count de alertas críticas
2. **Lista priorizada** por severidad
3. **Modal de detalles** con evidencia completa
4. **Botón "Resolver"** con campo de notas

---

## 📊 Endpoints Globales (Para Todos los Templates)

### 🌙 Consulta de Datos de Inteligencia Nocturna
```javascript
// Insights del día (para dashboard)
GET /api/intelligence/:clientId/daily-summary
{
  "staffing": { /* predicciones de personal */ },
  "inventory": { /* alertas de compra */ },
  "insights": { /* reportes automáticos */ },
  "strategic": { /* recomendaciones gerenciales */ },
  "crm": { /* campañas activas */ }
}

// Estado general del sistema
GET /api/intelligence/:clientId/status
{
  "last_run": {
    "staffing": "2024-12-01T02:00:00Z",
    "inventory": "2024-12-01T03:00:00Z", 
    "reporting": "2024-12-01T04:00:00Z"
  },
  "next_run": {
    "staffing": "2024-12-02T02:00:00Z"
  },
  "active_alerts": {
    "fraud": 2,
    "inventory": 5,
    "staffing": 0
  }
}
```

---

## 🎨 Patrones de UX para Templates

### 🔔 **Notificaciones Inteligentes**
Cada template debe mostrar notificaciones basadas en la inteligencia:

```javascript
// Patrón para mostrar alertas
function showIntelligenceAlerts(template, alerts) {
  alerts.forEach(alert => {
    if (alert.priority === 'critical') {
      showCriticalAlert(alert.message);
    } else if (alert.priority === 'high') {
      showWarningBadge(alert.message);
    } else {
      showInfoNotification(alert.message);
    }
  });
}
```

### 💡 **Sugerencias Proactivas**
```javascript
// Patrón para mostrar sugerencias
function displaySuggestions(suggestions) {
  const container = document.getElementById('suggestions-container');
  
  suggestions.forEach(suggestion => {
    const element = createSuggestionCard({
      title: suggestion.name,
      reason: suggestion.suggestionReason,
      confidence: `${Math.round(suggestion.confidence * 100)}%`,
      action: () => addSuggestedProduct(suggestion.productId)
    });
    container.appendChild(element);
  });
}
```

### 📊 **Dashboards Inteligentes**
```javascript
// Patrón para dashboards con IA
function loadIntelligentDashboard(clientId) {
  Promise.all([
    fetch(`/api/intelligence/${clientId}/daily-summary`),
    fetch(`/api/reports/${clientId}/daily-insights`),
    fetch(`/api/advisor/${clientId}/strategic-suggestions`)
  ]).then(([summary, insights, suggestions]) => {
    renderDashboard({ summary, insights, suggestions });
  });
}
```

---

## 🔗 Integración Between Templates

### 📋 **Flujo Inter-Modular**
1. **POS Template** añade producto → Genera sugerencias → **CRM Template** puede ver impacto en loyalty
2. **POS Template** cierra orden → Descuenta inventario → **Inventory Template** ve stock actualizado  
3. **Users Template** programa personal → **POS Template** ve predicciones de demanda
4. **Audit Template** detecta fraude → **Users Template** recibe alerta de supervisor

### 🔄 **Eventos en Tiempo Real (Recomendado)**
```javascript
// WebSockets o Server-Sent Events para sincronizar templates
const eventSource = new EventSource(`/api/events/${clientId}`);

eventSource.addEventListener('fraud-alert', (event) => {
  const alert = JSON.parse(event.data);
  showCriticalAlert(`🚨 Alerta de fraude: ${alert.description}`);
});

eventSource.addEventListener('low-stock', (event) => {
  const stock = JSON.parse(event.data);
  showWarning(`📦 Stock bajo: ${stock.ingredient} (${stock.remaining})`);
});
```

---

## 🧪 Testing para Templates

### Endpoints de Testing (Desarrollo)
```javascript
// Para probar las integraciones en desarrollo
GET /api/intelligence/test/upselling?productId=uuid-123
GET /api/intelligence/test/wait-time?partySize=4
GET /api/intelligence/test/fraud-simulation
GET /api/intelligence/test/inventory-deduction?orderId=uuid-789
```

### Scripts de Desarrollo
```bash
# Generar datos de prueba para todos los módulos
npm run intelligence:generate-test-data

# Simular job nocturno para ver resultados inmediatos
npm run intelligence:run staffing

# Ver logs detallados de inteligencia activa
npm run dev  # Modo desarrollo con logs completos
```

---

## 📋 Checklist de Integración por Template

### ✅ Template POS
- [ ] Procesar objeto `suggestions` en response de añadir producto
- [ ] Mostrar sugerencias con UX atractiva  
- [ ] Manejar errores de inventario insuficiente
- [ ] Manejar bloqueos por detección de fraude

### ✅ Template Users & Cash
- [ ] Mostrar predicciones de personal para próxima semana
- [ ] Alertas de sugerencias diarias de staffing
- [ ] Integrar cierre de turno con análisis de caja

### ✅ Template Inventory  
- [ ] Dashboard con sugerencias de compra prioritizadas
- [ ] Alertas de ingredientes críticos
- [ ] Histórico de consumo por ingrediente

### ✅ Template Reports
- [ ] Dashboard con insights automáticos del día
- [ ] Visualización de productos estrella y horas pico
- [ ] Tendencias y comparativas automáticas

### ✅ Template AI Advisor
- [ ] Panel de recomendaciones estratégicas
- [ ] Filtros por categoría y prioridad
- [ ] Acciones para marcar sugerencias como completadas

### ✅ Template Tables
- [ ] Calculadora de tiempo de espera en tiempo real
- [ ] Mapa de mesas con estados inteligentes
- [ ] Análisis de rotación y ocupación

### ✅ Template CRM
- [ ] Campañas de reactivación generadas automáticamente
- [ ] Segmentación inteligente de clientes
- [ ] Tracking de efectividad de campañas

### ✅ Template Audit
- [ ] Dashboard de alertas de fraude
- [ ] Sistema de resolución de alertas
- [ ] Reportes de seguridad automáticos

---

**🎯 Resultado Final:** Cada template tendrá funcionalidad inteligente automática que mejora la operación del restaurante sin intervención manual.