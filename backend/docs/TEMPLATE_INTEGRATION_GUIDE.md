# 🎯 Guía de Integración por Template - GastroPyme

## Para el Equipo de Templates

Cada template (módulo) debe integrar funciones específicas para aprovechar la **Inteligencia Artificial** del sistema. Esta guía detalla **exactamente qué debe hacer cada template**.

---

## 🏪 **Template 1: POS (Punto de Venta)**
**Archivo Template:** `pos.html` o `pos-component.js`

### 🎯 **Funciones Críticas a Implementar**

#### 1. **Integración de Sugerencias de Upselling** ⚡ CRÍTICO
```javascript
// CUANDO el usuario añade un producto al ticket:
async function addProductToOrder(productId, quantity) {
    const response = await fetch(`/api/pos/${clientId}/orders/${orderId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            item: { productId, quantity },
            currentItems: getCurrentOrderItems() // ← Enviar items actuales
        })
    });
    
    const result = await response.json();
    
    // PROCESAR SUGERENCIAS AUTOMÁTICAS
    if (result.data.suggestions && result.data.suggestions.length > 0) {
        showUpsellingSuggestions(result.data.suggestions);  // ← IMPLEMENTAR ESTA FUNCIÓN
    }
    
    updateOrderDisplay(result.data.order);
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function showUpsellingSuggestions(suggestions) {
    // Mostrar modal/popup con productos sugeridos
    const modal = createSuggestionModal();
    
    suggestions.forEach(suggestion => {
        const button = createSuggestionButton({
            text: `${suggestion.emoji} ${suggestion.name} - $${suggestion.price}`,
            subtitle: suggestion.suggestionReason,
            confidence: `${Math.round(suggestion.confidence * 100)}% confianza`,
            onClick: () => addSuggestedProduct(suggestion.productId)
        });
        modal.appendChild(button);
    });
    
    showModal(modal);
}
```

#### 2. **Manejo de Errores de Inventario**
```javascript
// AL cerrar una orden:
async function closeOrder(orderId) {
    const response = await fetch(`/api/pos/${clientId}/orders/${orderId}/close`, {
        method: 'PUT'
    });
    
    const result = await response.json();
    
    if (!result.success && result.error === 'insufficient_stock') {
        // MOSTRAR ingredientes faltantes
        showInsufficientStockDialog(result.details);  // ← IMPLEMENTAR
        return;
    }
    
    // MOSTRAR advertencias de stock bajo
    if (result.data.inventory.lowStockWarnings.length > 0) {
        showLowStockWarning(result.data.inventory.lowStockWarnings);  // ← IMPLEMENTAR  
    }
    
    proceedToPayment(result.data.order);
}
```

#### 3. **Manejo de Alertas de Fraude**
```javascript
// AL cancelar una orden:
async function cancelOrder(orderId, reason) {
    const response = await fetch(`/api/pos/${clientId}/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason, amount: orderAmount })
    });
    
    const result = await response.json();
    
    if (!result.success && result.error === 'authorization_required') {
        // REQUERIR autorización del supervisor
        const approval = await requestSupervisorApproval({  // ← IMPLEMENTAR
            message: result.message,
            riskScore: result.riskScore
        });
        
        if (!approval) {
            showError('Cancelación no autorizada');
            return;
        }
    }
    
    confirmOrderCancellation(result.data);
}
```

---

## 👥 **Template 2: Users & Cash (Gestión de Usuarios)**
**Archivo Template:** `users.html` o `users-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Dashboard de Predicciones de Personal** 🌙
```javascript
// CARGAR al iniciar el template
async function loadStaffingDashboard() {
    const predictions = await fetch(`/api/staffing/${clientId}/predictions`);
    const todaySuggestion = await fetch(`/api/staffing/${clientId}/suggestions/today`);
    
    const predictionsData = await predictions.json();
    const todayData = await todaySuggestion.json();
    
    // MOSTRAR predicciones de la semana
    renderWeeklyStaffingPredictions(predictionsData.data.predictions);  // ← IMPLEMENTAR
    
    // DESTACAR sugerencia de hoy
    if (todayData.success) {
        showTodayStaffingAlert(todayData.data);  // ← IMPLEMENTAR
    }
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function renderWeeklyStaffingPredictions(predictions) {
    const calendar = document.getElementById('staffing-calendar');
    
    predictions.forEach(prediction => {
        const dayCard = createStaffingDayCard({
            date: prediction.date,
            waiters: prediction.waiters_needed,
            kitchen: prediction.kitchen_staff_needed,
            expectedOrders: prediction.predicted_orders,
            confidence: `${Math.round(prediction.confidence_score * 100)}%`
        });
        calendar.appendChild(dayCard);
    });
}
```

#### 2. **Cierre de Caja Inteligente**
```javascript
// AL cerrar turno
async function closeShift(shiftId, cashCounted) {
    const closeoutData = {
        actualCash: cashCounted,
        notes: document.getElementById('closeout-notes').value
    };
    
    const response = await fetch(`/api/users/${clientId}/shifts/${shiftId}/close`, {
        method: 'PUT',
        body: JSON.stringify(closeoutData)
    });
    
    const result = await response.json();
    
    // MOSTRAR diferencias y análisis
    if (result.data.difference !== 0) {
        showCashVarianceAlert(result.data);  // ← IMPLEMENTAR
    }
}
```

---

## 📦 **Template 3: Inventory (Gestión de Inventario)**
**Archivo Template:** `inventory.html` o `inventory-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Dashboard de Sugerencias de Compra** 🌙
```javascript
// CARGAR al iniciar template
async function loadInventoryIntelligence() {
    const suggestions = await fetch(`/api/inventory/${clientId}/purchase-suggestions`);
    const critical = await fetch(`/api/inventory/${clientId}/stock/critical`);
    
    const suggestionsData = await suggestions.json();
    const criticalData = await critical.json();
    
    // PRIORIZAR items críticos
    renderCriticalStockAlerts(criticalData.data);  // ← IMPLEMENTAR
    
    // MOSTRAR sugerencias de compra
    renderPurchaseSuggestions(suggestionsData.data.suggestions);  // ← IMPLEMENTAR
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function renderPurchaseSuggestions(suggestions) {
    const container = document.getElementById('purchase-suggestions');
    
    // ORDENAR por urgencia
    const sorted = suggestions.sort((a, b) => {
        const urgencyOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
        return urgencyOrder[b.urgency_level] - urgencyOrder[a.urgency_level];
    });
    
    sorted.forEach(suggestion => {
        const card = createPurchaseSuggestionCard({
            ingredient: suggestion.ingredient_name,
            currentStock: suggestion.current_stock,
            suggestedQuantity: suggestion.suggested_quantity,
            estimatedCost: suggestion.estimated_cost,
            urgency: suggestion.urgency_level,
            reason: suggestion.reason,
            daysRemaining: suggestion.days_of_stock_remaining
        });
        container.appendChild(card);
    });
}
```

#### 2. **Alertas de Stock en Tiempo Real**
```javascript
// MOSTRAR alertas cuando el inventario se actualiza automáticamente
function handleLowStockWarnings(warnings) {
    warnings.forEach(warning => {
        const alert = createStockAlert({
            ingredient: warning.ingredient,
            remaining: warning.remaining,
            unit: warning.unit,
            severity: warning.remaining < 5 ? 'critical' : 'warning'
        });
        
        showTemporaryAlert(alert, 5000); // 5 segundos
    });
}
```

---

## 📈 **Template 4: Reports (Informes)**
**Archivo Template:** `reports.html` o `reports-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Insights Automáticos Diarios** 🌙
```javascript
// CARGAR insights generados automáticamente
async function loadDailyInsights() {
    const insights = await fetch(`/api/reports/${clientId}/daily-insights`);
    const data = await insights.json();
    
    renderAutomaticInsights(data.data.insights);  // ← IMPLEMENTAR
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function renderAutomaticInsights(insights) {
    const container = document.getElementById('auto-insights');
    
    insights.forEach(insight => {
        const card = createInsightCard({
            type: insight.insight_type,
            text: insight.insight_text,
            priority: insight.priority,
            icon: getInsightIcon(insight.insight_type)  // sales_summary: 📊, product_performance: 🍔
        });
        container.appendChild(card);
    });
}

function getInsightIcon(type) {
    const icons = {
        'sales_summary': '📊',
        'product_performance': '🍔', 
        'peak_hours': '⏰',
        'customer_analysis': '👥'
    };
    return icons[type] || '💡';
}
```

---

## 🤖 **Template 5: AI Advisor (Asesor IA)**
**Archivo Template:** `advisor.html` o `advisor-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Dashboard de Recomendaciones Estratégicas** 🌙
```javascript
// CARGAR recomendaciones del día
async function loadStrategicDashboard() {
    const suggestions = await fetch(`/api/advisor/${clientId}/strategic-suggestions`);
    const data = await suggestions.json();
    
    renderStrategicSuggestions(data.data.suggestions);  // ← IMPLEMENTAR
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function renderStrategicSuggestions(suggestions) {
    const container = document.getElementById('strategic-suggestions');
    
    // AGRUPAR por categoría
    const grouped = groupBy(suggestions, 'category');
    
    Object.keys(grouped).forEach(category => {
        const section = createCategorySection(category);
        
        grouped[category].forEach(suggestion => {
            const card = createSuggestionCard({
                title: suggestion.title,
                description: suggestion.description,
                priority: suggestion.priority,
                actionRequired: suggestion.action_required,
                onComplete: () => markSuggestionCompleted(suggestion.id),  // ← IMPLEMENTAR
                onDismiss: () => dismissSuggestion(suggestion.id)  // ← IMPLEMENTAR
            });
            section.appendChild(card);
        });
        
        container.appendChild(section);
    });
}

// FUNCIONES DE ACCIÓN QUE DEBE IMPLEMENTAR
async function markSuggestionCompleted(suggestionId) {
    await fetch(`/api/advisor/${clientId}/suggestions/${suggestionId}/complete`, {
        method: 'PUT'
    });
    loadStrategicDashboard(); // Recargar
}
```

---

## 🪑 **Template 6: Tables (Gestión de Mesas)**
**Archivo Template:** `tables.html` o `tables-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Calculadora de Tiempo de Espera** ⚡
```javascript
// CUANDO un cliente pregunta por mesa
async function checkWaitTime(partySize) {
    const response = await fetch(`/api/tables/${clientId}/wait-time?partySize=${partySize}`);
    const data = await response.json();
    
    const waitInfo = data.data;
    
    if (waitInfo.estimatedWaitMinutes === 0) {
        showAvailableTableMessage();  // ← IMPLEMENTAR
    } else {
        showWaitTimeEstimate({  // ← IMPLEMENTAR
            minutes: waitInfo.estimatedWaitMinutes,
            confidence: waitInfo.confidence,
            message: waitInfo.message
        });
    }
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function showWaitTimeEstimate({ minutes, confidence, message }) {
    const popup = createWaitTimePopup({
        title: 'Tiempo de Espera Estimado',
        time: `${minutes} minutos`,
        confidence: `Confianza: ${Math.round(confidence * 100)}%`,
        message: message,
        actions: [
            { text: 'Esperar', action: 'wait' },
            { text: 'Reservar', action: 'reserve' },
            { text: 'Para llevar', action: 'takeout' }
        ]
    });
    
    showModal(popup);
}
```

#### 2. **Actualización Inteligente de Estado de Mesa**
```javascript
// CUANDO se libera una mesa
async function releaseTable(tableId, occupationStartTime) {
    await fetch(`/api/tables/${clientId}/${tableId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            status: 'available',
            occupationStartTime: occupationStartTime  // ← CRÍTICO para análisis
        })
    });
    
    // El sistema automáticamente actualizará tiempos promedio
    updateTableDisplay(tableId, 'available');
}
```

---

## ❤️ **Template 7: CRM (Gestión de Clientes)**
**Archivo Template:** `crm.html` o `crm-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Dashboard de Campañas de Reactivación** 🌙
```javascript
// CARGAR campañas generadas automáticamente
async function loadCRMDashboard() {
    const campaigns = await fetch(`/api/crm/${clientId}/reengagement-campaigns`);
    const data = await campaigns.json();
    
    renderReengagementCampaigns(data.data.campaigns);  // ← IMPLEMENTAR
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function renderReengagementCampaigns(campaigns) {
    const container = document.getElementById('crm-campaigns');
    
    // AGRUPAR por tipo de campaña
    const grouped = {
        vip: campaigns.filter(c => c.campaign_type === 'vip'),
        frequent: campaigns.filter(c => c.campaign_type === 'frequent'),
        standard: campaigns.filter(c => c.campaign_type === 'standard')
    };
    
    Object.keys(grouped).forEach(type => {
        if (grouped[type].length > 0) {
            const section = createCampaignSection({
                title: getCampaignTypeTitle(type),
                campaigns: grouped[type],
                onSendCampaign: (campaignId) => sendReengagementCampaign(campaignId)  // ← IMPLEMENTAR
            });
            container.appendChild(section);
        }
    });
}

// FUNCIONES DE ACCIÓN
async function sendReengagementCampaign(campaignId) {
    const response = await fetch(`/api/crm/${clientId}/campaigns/${campaignId}/send`, {
        method: 'POST'
    });
    
    if (response.ok) {
        showSuccess('Campaña enviada exitosamente');
        loadCRMDashboard(); // Recargar
    }
}
```

---

## 🔒 **Template 8: Audit (Auditoría)**
**Archivo Template:** `audit.html` o `audit-component.js`

### 🎯 **Funciones a Implementar**

#### 1. **Dashboard de Alertas de Fraude** ⚡
```javascript
// CARGAR alertas en tiempo real
async function loadFraudAlerts() {
    const alerts = await fetch(`/api/audit/${clientId}/fraud-alerts`);
    const critical = await fetch(`/api/audit/${clientId}/fraud-alerts/critical`);
    
    const alertsData = await alerts.json();
    const criticalData = await critical.json();
    
    // MOSTRAR alertas críticas prominentemente
    if (criticalData.data.alerts.length > 0) {
        showCriticalFraudAlerts(criticalData.data.alerts);  // ← IMPLEMENTAR
    }
    
    renderFraudAlertsList(alertsData.data.alerts);  // ← IMPLEMENTAR
}

// FUNCIÓN QUE DEBE IMPLEMENTAR EL TEMPLATE
function showCriticalFraudAlerts(criticalAlerts) {
    const banner = createCriticalAlertBanner({
        count: criticalAlerts.length,
        message: `🚨 ${criticalAlerts.length} alertas críticas de seguridad`,
        action: () => showFraudDetailsModal(criticalAlerts)
    });
    
    // MOSTRAR en la parte superior del template
    document.body.insertBefore(banner, document.body.firstChild);
}

// RESOLVER alertas
async function resolveFraudAlert(alertId, resolutionNotes) {
    await fetch(`/api/audit/${clientId}/fraud-alerts/${alertId}/resolve`, {
        method: 'PUT',
        body: JSON.stringify({ resolutionNotes })
    });
    
    loadFraudAlerts(); // Recargar
}
```

---

## 📊 **Template Dashboard Principal**
**Archivo Template:** `dashboard.html` o `dashboard-component.js`

### 🎯 **Resumen Inteligente Global**

```javascript
// CARGAR resumen de toda la inteligencia del sistema
async function loadIntelligenceDashboard() {
    const summary = await fetch(`/api/intelligence/${clientId}/daily-summary`);
    const status = await fetch(`/api/intelligence/${clientId}/status`);
    
    const summaryData = await summary.json();
    const statusData = await status.json();
    
    renderIntelligenceSummary(summaryData.data);  // ← IMPLEMENTAR
    renderSystemStatus(statusData.data);  // ← IMPLEMENTAR
}

// WIDGETS INTELIGENTES PARA EL DASHBOARD
function renderIntelligenceSummary(data) {
    // WIDGET 1: Alertas críticas
    if (data.critical_alerts > 0) {
        showCriticalAlertsWidget(data.critical_alerts);
    }
    
    // WIDGET 2: Sugerencias pendientes
    if (data.pending_actions > 0) {
        showPendingActionsWidget(data.pending_actions);
    }
    
    // WIDGET 3: Estado del inventario
    showInventoryStatusWidget(data.inventory_status);
    
    // WIDGET 4: Predicciones del día
    showTodayPredictionsWidget(data.today_predictions);
}
```

---

## 🔗 **Integración Entre Templates**

### 📨 **Comunicación en Tiempo Real**
```javascript
// TODOS los templates deben escuchar eventos globales
const eventSource = new EventSource(`/api/events/${clientId}`);

// EVENTOS CRÍTICOS que todos los templates deben manejar
eventSource.addEventListener('fraud-alert', (event) => {
    const alert = JSON.parse(event.data);
    showGlobalAlert(`🚨 Alerta de seguridad: ${alert.description}`);
});

eventSource.addEventListener('critical-stock', (event) => {
    const stock = JSON.parse(event.data);
    showGlobalWarning(`📦 Stock crítico: ${stock.ingredient}`);
});

eventSource.addEventListener('system-message', (event) => {
    const message = JSON.parse(event.data);
    showSystemNotification(message.text, message.type);
});
```

### 🔄 **Headers Inteligentes**
```javascript
// TODOS los templates deben mostrar en el header:
function updateIntelligentHeader() {
    // Badge de alertas críticas
    updateAlertsBadge(criticalAlertsCount);
    
    // Indicador de sistema de IA activo
    showAISystemStatus(isActive);
    
    // Resumen rápido del día
    showDailySummary(todayStats);
}
```

---

## 🎨 **Componentes UI Recomendados**

### 🔔 **Alertas y Notificaciones**
```css
/* Estilos sugeridos para elementos de IA */
.ai-suggestion {
    border-left: 4px solid #4CAF50;
    background: linear-gradient(45deg, #f0f9ff, #e0f2fe);
}

.fraud-alert {
    border-left: 4px solid #f44336;
    background: linear-gradient(45deg, #fff8f8, #ffebee);
    animation: pulse 2s infinite;
}

.stock-critical {
    border-left: 4px solid #FF9800;
    background: linear-gradient(45deg, #fffbf0, #fff3e0);
}

.ai-processing {
    opacity: 0.8;
    position: relative;
}

.ai-processing::after {
    content: "🤖";
    position: absolute;
    top: 5px;
    right: 5px;
    font-size: 12px;
}
```

### 🎯 **Botones de Acción Inteligente**
```html
<!-- Botón para sugerencias -->
<button class="ai-suggestion-btn" onclick="addSuggestedProduct(productId)">
    <span class="emoji">🍟</span>
    <span class="name">Papas Fritas</span>
    <span class="price">$8,500</span>
    <small class="reason">Los clientes suelen pedir esto juntos</small>
    <span class="confidence">85% confianza</span>
</button>

<!-- Badge de alerta crítica -->
<div class="critical-alert-badge">
    <span class="icon">🚨</span>
    <span class="count">3</span>
    <span class="text">Alertas críticas</span>
</div>
```

---

## 📋 **Checklist de Implementación**

### ✅ **Para CADA Template:**

#### Backend Integration
- [ ] Integrar endpoints específicos del módulo
- [ ] Manejar respuestas con datos de inteligencia
- [ ] Procesar errores específicos (stock, fraude, etc.)
- [ ] Implementar WebSockets/SSE para actualizaciones en tiempo real

#### Frontend UX  
- [ ] Mostrar sugerencias/recomendaciones automáticas
- [ ] Alertas visuales para situaciones críticas
- [ ] Dashboards con datos pre-calculados de jobs nocturnos
- [ ] Indicadores de confianza/precisión de las predicciones

#### User Experience
- [ ] Transiciones suaves entre estados
- [ ] Explicaciones claras de por qué se sugiere algo
- [ ] Opciones para aceptar/rechazar sugerencias
- [ ] Feedback visual de acciones de IA

#### Performance
- [ ] Cache de respuestas de IA cuando sea apropiado
- [ ] Loading states para cálculos en tiempo real
- [ ] Fallbacks cuando la IA no está disponible
- [ ] Optimización de requests múltiples

---

## 🚀 **Testing de Integración**

### Por Template:
```bash
# 1. POS Template
curl -X POST "localhost:3001/api/pos/demo-client/orders/demo-order/items" \
  -H "Content-Type: application/json" \
  -d '{"item": {"productId": "prod-123", "quantity": 1}, "currentItems": []}'

# 2. Tables Template  
curl "localhost:3001/api/tables/demo-client/wait-time?partySize=4"

# 3. Inventory Template
curl "localhost:3001/api/inventory/demo-client/purchase-suggestions"

# 4. Fraud Detection
curl -X POST "localhost:3001/api/pos/demo-client/orders/demo-order/cancel" \
  -H "Content-Type: application/json" \
  -d '{"reason": "cliente cambió opinión", "amount": 50000}'
```

**🎉 ¡Con esta documentación, el equipo de templates puede integrar completamente la IA en cada módulo!**