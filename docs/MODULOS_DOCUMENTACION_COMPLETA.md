# GastroPyme - Documentación Completa de Módulos

## Arquitectura General del Sistema

GastroPyme es un sistema integral de gestión para restaurantes que opera bajo una arquitectura de **microservicios modulares** con dos tipos de inteligencia:

- **Inteligencia Nocturna**: Jobs programados que se ejecutan en la madrugada para análisis pesados
- **Inteligencia Activa**: Procesos en tiempo real que responden a acciones del usuario

## Esquemas de Base de Datos

- **`platform`**: Datos del superadmin y configuración de clientes
- **`restaurant`**: Datos operativos específicos de cada restaurante  
- **`intelligence`**: Datos generados por IA nocturna y activa
- **`system`**: Auditoría, configuración y seguridad

---

# MÓDULO 1: PUNTO DE VENTA (POS) 💳

## Objetivo Principal
Proveer una interfaz rápida y confiable para la toma de pedidos y facturación con sugerencias inteligentes de venta.

## Funcionalidades Principales

### 📱 Interfaz de Punto de Venta
- **Menú digital interactivo** con categorías y productos
- **Carrito de compras** con modificaciones en tiempo real
- **Gestión de mesas** con asignación automática
- **Múltiples métodos de pago**: efectivo, tarjeta, Wompi
- **Impresión de facturas** y tickets de cocina

### 🧠 Inteligencia Activa
- **Sugerencias de venta automáticas** cuando se agrega un producto
- **Análisis de patrones** de compra para upselling
- **Recomendaciones basadas** en histórico de ventas

## Estructura de Contenedores/Tablas

```sql
-- Categorías de productos
restaurant.categories
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── name (VARCHAR(255))
├── description (TEXT)
├── color (VARCHAR(7))
├── sort_order (INTEGER)
└── is_active (BOOLEAN)

-- Productos del menú
restaurant.products
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── category_id (UUID, FK → restaurant.categories)
├── name (VARCHAR(255))
├── description (TEXT)
├── price (DECIMAL(10,2))
├── cost (DECIMAL(10,2))
├── image_url (VARCHAR(500))
├── emoji (VARCHAR(10))
├── sku (VARCHAR(100))
├── is_available (BOOLEAN)
├── preparation_time (INTEGER)
└── allergens (TEXT[])

-- Reglas de venta sugerida
restaurant.upsell_rules
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── trigger_product_id (UUID, FK → restaurant.products)
├── suggested_product_id (UUID, FK → restaurant.products)
├── rule_type (VARCHAR(50)) -- complementary, upgrade, substitute
├── priority (INTEGER)
├── frequency_score (DECIMAL(5,3))
└── is_active (BOOLEAN)

-- Órdenes/ventas
restaurant.orders
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── order_number (VARCHAR(20))
├── table_id (UUID, FK → restaurant.tables)
├── customer_id (UUID, FK → restaurant.customers)
├── user_id (UUID, FK → restaurant.users)
├── status (VARCHAR(50)) -- pending, preparing, ready, served, paid, cancelled
├── order_type (VARCHAR(50)) -- dine_in, takeaway, delivery
├── subtotal (DECIMAL(10,2))
├── tax_amount (DECIMAL(10,2))
├── total_amount (DECIMAL(10,2))
├── payment_method (VARCHAR(50))
└── payment_status (VARCHAR(50))

-- Items de órdenes
restaurant.order_items
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── order_id (UUID, FK → restaurant.orders)
├── product_id (UUID, FK → restaurant.products)
├── quantity (INTEGER)
├── unit_price (DECIMAL(10,2))
├── total_price (DECIMAL(10,2))
├── modifications (JSONB)
└── notes (TEXT)
```

## API Endpoints

```javascript
// Menú y productos
GET    /api/pos/:clientId/menu
GET    /api/pos/:clientId/products/:categoryId

// Órdenes
POST   /api/pos/:clientId/orders           // Crear orden
GET    /api/pos/:clientId/orders/active    // Órdenes activas
PUT    /api/pos/:clientId/orders/:orderId/status
POST   /api/pos/:clientId/orders/:orderId/payment

// Inteligencia activa
POST   /api/pos/:clientId/suggestions      // Obtener sugerencias
```

## Lógica de Negocio

### OrderService
- `createOrder(orderData)`: Crea nueva orden con validaciones
- `addItemToOrder(orderId, itemData)`: **Punto clave para IA Activa**
- `closeOrderAndGenerateBill(orderId)`: Cierre y facturación

### UpsellService (Inteligencia Activa)
- `getSuggestions(productId)`: Obtiene productos complementarios
- Consulta `upsell_rules` para encontrar productos relacionados
- Analiza frecuencia histórica de productos vendidos juntos

---

# MÓDULO 2: GESTIÓN DE USUARIOS Y CAJA 👥

## Objetivo Principal
Controlar el acceso del personal, gestionar turnos de trabajo y asegurar la integridad de los cierres de caja.

## Funcionalidades Principales

### 👤 Gestión de Usuarios
- **Perfiles de empleados** con roles y permisos
- **Control de acceso** por módulos y funcionalidades
- **Historial de sesiones** y actividad
- **Gestión de turnos** de trabajo

### 💰 Control de Caja
- **Apertura y cierre** de caja diario
- **Cuadre automático** efectivo vs. ventas digitales
- **Detección de diferencias** y alertas
- **Reportes de caja** por turno y empleado

### 🧠 Inteligencia Nocturna
- **Predicción de personal necesario** por día y hora
- **Análisis de ventas históricas** por día de la semana
- **Factores externos**: clima, días festivos, eventos
- **Sugerencias de staffing** optimizado

## Estructura de Contenedores/Tablas

```sql
-- Usuarios del restaurante
restaurant.users
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── email (VARCHAR(255))
├── password_hash (VARCHAR(255))
├── name (VARCHAR(255))
├── role (VARCHAR(50)) -- admin, employee, manager
├── hourly_rate (DECIMAL(8,2))
├── is_active (BOOLEAN)
├── permissions (JSONB)
└── last_login_at (TIMESTAMP)

-- Turnos de trabajo
restaurant.shifts
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── user_id (UUID, FK → restaurant.users)
├── shift_date (DATE)
├── start_time (TIMESTAMP)
├── end_time (TIMESTAMP)
├── expected_sales (DECIMAL(10,2))
├── actual_sales (DECIMAL(10,2))
└── status (VARCHAR(50))

-- Cierres de caja
restaurant.cash_registers
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── user_id (UUID, FK → restaurant.users)
├── shift_id (UUID, FK → restaurant.shifts)
├── opening_amount (DECIMAL(10,2))
├── closing_amount (DECIMAL(10,2))
├── expected_amount (DECIMAL(10,2))
├── difference (DECIMAL(10,2))
├── cash_sales (DECIMAL(10,2))
├── card_sales (DECIMAL(10,2))
├── digital_sales (DECIMAL(10,2))
└── status (VARCHAR(50)) -- open, closed

-- Sugerencias de personal (IA Nocturna)
intelligence.staffing_suggestions
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── suggestion_date (DATE)
├── day_of_week (INTEGER) -- 1=Monday, 7=Sunday
├── hour_range (VARCHAR(20)) -- "14:00-16:00"
├── suggested_servers (INTEGER)
├── suggested_kitchen_staff (INTEGER)
├── expected_orders (INTEGER)
├── expected_sales (DECIMAL(10,2))
├── confidence_level (DECIMAL(5,2))
└── weather_factor (BOOLEAN)
```

## Jobs de Inteligencia Nocturna

### StaffingPredictionJob (2:00 AM diario)
```javascript
// Pseudocódigo del job nocturno
function staffingPredictionJob(clientId) {
    for (let day = 1; day <= 7; day++) {
        // Obtener ventas históricas por día de semana y hora
        const historicalSales = await getHistoricalSalesByDayAndHour(clientId, day);
        
        // Considerar factores externos
        const weatherForecast = await getWeatherForecast();
        const holidays = await getHolidays();
        
        // Calcular índice de afluencia
        const trafficIndex = calculateTrafficIndex(historicalSales, weatherForecast, holidays);
        
        // Determinar personal recomendado
        const staffingSuggestion = calculateOptimalStaffing(trafficIndex);
        
        // Guardar sugerencia
        await saveStaffingSuggestion(clientId, staffingSuggestion);
    }
}
```

## API Endpoints

```javascript
// Usuarios
GET    /api/users/:clientId/staff
POST   /api/users/:clientId/staff
PUT    /api/users/:clientId/staff/:userId
DELETE /api/users/:clientId/staff/:userId

// Turnos
POST   /api/shifts/:clientId/start         // Iniciar turno
PUT    /api/shifts/:clientId/:shiftId/end  // Finalizar turno

// Caja
POST   /api/cash/:clientId/open           // Abrir caja
POST   /api/cash/:clientId/close          // Cerrar caja
GET    /api/cash/:clientId/status         // Estado actual

// Sugerencias de personal
GET    /api/staffing/:clientId/suggestions/:date
```

---

# MÓDULO 3: GESTIÓN DE INVENTARIO Y COSTOS 📦

## Objetivo Principal
Automatizar el control de inventario, calcular el costo real de los productos y generar órdenes de compra inteligentes.

## Funcionalidades Principales

### 📊 Control de Inventario
- **Seguimiento en tiempo real** del stock de ingredientes
- **Deducción automática** al confirmar órdenes
- **Alertas de stock mínimo** y máximo
- **Gestión de proveedores** y precios

### 💲 Gestión de Costos
- **Cálculo automático del costo** por producto
- **Recetas detalladas** con cantidades exactas
- **Análisis de rentabilidad** por producto
- **Control de desperdicio** y pérdidas

### 🧠 Inteligencia Nocturna
- **Predicción de consumo** por ingrediente
- **Órdenes de compra automáticas** basadas en patrones
- **Optimización de inventario** según rotación
- **Alertas de vencimiento** próximo

## Estructura de Contenedores/Tablas

```sql
-- Ingredientes/insumos
restaurant.ingredients
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── name (VARCHAR(255))
├── unit (VARCHAR(50)) -- kg, gr, unidad, litro
├── current_stock (DECIMAL(10,3))
├── minimum_stock (DECIMAL(10,3))
├── maximum_stock (DECIMAL(10,3))
├── cost_per_unit (DECIMAL(10,4))
├── last_purchase_price (DECIMAL(10,4))
├── supplier (VARCHAR(255))
├── category (VARCHAR(100))
├── expiration_days (INTEGER)
└── storage_location (VARCHAR(100))

-- Recetas (ingredientes por producto)
restaurant.recipes
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── product_id (UUID, FK → restaurant.products)
├── ingredient_id (UUID, FK → restaurant.ingredients)
├── quantity_needed (DECIMAL(10,3))
└── waste_percentage (DECIMAL(5,2))

-- Movimientos de inventario
restaurant.inventory_movements
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── ingredient_id (UUID, FK → restaurant.ingredients)
├── movement_type (VARCHAR(50)) -- purchase, usage, adjustment, waste
├── quantity (DECIMAL(10,3))
├── cost_per_unit (DECIMAL(10,4))
├── total_cost (DECIMAL(10,2))
├── reference_id (UUID) -- order_id u otro
├── reference_type (VARCHAR(50))
├── supplier (VARCHAR(255))
├── invoice_number (VARCHAR(100))
├── expiration_date (DATE)
└── user_id (UUID, FK → restaurant.users)

-- Sugerencias de órdenes de compra (IA Nocturna)
intelligence.purchase_order_suggestions
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── ingredient_id (UUID, FK → restaurant.ingredients)
├── suggestion_date (DATE)
├── current_stock (DECIMAL(10,3))
├── suggested_quantity (DECIMAL(10,3))
├── consumption_velocity (DECIMAL(10,3)) -- unidades por día
├── days_until_stockout (INTEGER)
├── suggested_supplier (VARCHAR(255))
├── estimated_cost (DECIMAL(10,2))
├── urgency_level (VARCHAR(50)) -- critical, high, medium, low
└── status (VARCHAR(50)) -- pending, ordered, dismissed
```

## Jobs de Inteligencia Nocturna

### InventoryPredictionJob (3:00 AM diario)
```javascript
function inventoryPredictionJob(clientId) {
    const ingredients = await getActiveIngredients(clientId);
    
    for (const ingredient of ingredients) {
        // Analizar consumo histórico
        const consumptionVelocity = await calculateConsumptionVelocity(
            ingredient.id, 
            last30Days
        );
        
        // Calcular días hasta agotamiento
        const daysUntilStockout = ingredient.current_stock / consumptionVelocity;
        
        // Si stock está por debajo del umbral de seguridad
        if (daysUntilStockout <= 3) {
            const suggestedQuantity = calculateOptimalOrderQuantity(
                consumptionVelocity,
                ingredient.minimum_stock,
                ingredient.maximum_stock
            );
            
            await createPurchaseOrderSuggestion({
                ingredient_id: ingredient.id,
                suggested_quantity: suggestedQuantity,
                consumption_velocity: consumptionVelocity,
                days_until_stockout: daysUntilStockout,
                urgency_level: determineUrgencyLevel(daysUntilStockout)
            });
        }
    }
}
```

## Triggers Automáticos

### Deducción Automática de Inventario
```sql
-- Trigger que se ejecuta cuando una orden cambia a 'preparing'
CREATE TRIGGER deduct_inventory_on_order_status_change
    AFTER UPDATE ON restaurant.orders FOR EACH ROW
    EXECUTE FUNCTION deduct_inventory_on_order();
```

## API Endpoints

```javascript
// Ingredientes
GET    /api/inventory/:clientId/ingredients
POST   /api/inventory/:clientId/ingredients
PUT    /api/inventory/:clientId/ingredients/:ingredientId
DELETE /api/inventory/:clientId/ingredients/:ingredientId

// Recetas
GET    /api/inventory/:clientId/recipes/:productId
POST   /api/inventory/:clientId/recipes
PUT    /api/inventory/:clientId/recipes/:recipeId

// Movimientos
GET    /api/inventory/:clientId/movements
POST   /api/inventory/:clientId/movements

// Órdenes de compra
GET    /api/inventory/:clientId/purchase-suggestions
POST   /api/inventory/:clientId/purchase-orders
PUT    /api/inventory/:clientId/purchase-suggestions/:suggestionId/approve
```

---

# MÓDULO 4: INFORMES Y ANALÍTICA 📈

## Objetivo Principal
Proporcionar informes detallados y análisis automatizados para la toma de decisiones basada en datos.

## Funcionalidades Principales

### 📊 Dashboards Interactivos
- **Ventas en tiempo real** con gráficos dinámicos
- **Productos más vendidos** y menos populares
- **Análisis de tendencias** por períodos
- **Comparativas** mes a mes, año a año

### 📋 Reportes Automáticos
- **Informes diarios** de ventas y rendimiento
- **Análisis de rentabilidad** por producto
- **Reportes de inventario** y rotación
- **Métricas de personal** y productividad

### 🧠 Inteligencia Nocturna
- **Insights automáticos** generados diariamente
- **Detección de patrones** y anomalías
- **Recomendaciones** basadas en análisis
- **Alertas** de oportunidades y riesgos

## Estructura de Contenedores/Tablas

```sql
-- Insights diarios generados por IA nocturna
intelligence.daily_insights
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── insight_date (DATE)
├── insight_type (VARCHAR(50)) -- sales, products, customers, inventory
├── title (VARCHAR(255))
├── description (TEXT)
├── priority (INTEGER) -- 1=high, 2=medium, 3=low
├── metrics (JSONB)
├── recommendations (JSONB)
└── created_at (TIMESTAMP)

-- Métricas de ventas pre-calculadas
intelligence.sales_metrics
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── metric_date (DATE)
├── period_type (VARCHAR(50)) -- daily, weekly, monthly
├── total_sales (DECIMAL(10,2))
├── total_orders (INTEGER)
├── average_ticket (DECIMAL(10,2))
├── total_customers (INTEGER)
├── new_customers (INTEGER)
├── returning_customers (INTEGER)
├── peak_hour (INTEGER)
├── peak_hour_sales (DECIMAL(10,2))
├── top_selling_product_id (UUID)
├── top_selling_product_qty (INTEGER)
├── weather_condition (VARCHAR(50))
└── is_holiday (BOOLEAN)
```

## Jobs de Inteligencia Nocturna

### ReportingJob (1:00 AM diario)
```javascript
function dailyReportingJob(clientId) {
    const yesterday = new Date() - 1;
    
    // Generar métricas diarias
    const salesMetrics = await calculateDailySalesMetrics(clientId, yesterday);
    await saveSalesMetrics(salesMetrics);
    
    // Generar insights automáticos
    const insights = [];
    
    // Insight de producto estrella
    if (salesMetrics.top_selling_product_qty > threshold) {
        insights.push({
            type: 'products',
            title: 'Producto Estrella del Día',
            description: `El producto '${salesMetrics.top_selling_product_name}' tuvo su pico de ventas con ${salesMetrics.top_selling_product_qty} unidades vendidas`,
            priority: 1,
            recommendations: [
                'Asegurar stock suficiente para mañana',
                'Considerar promociones de productos complementarios'
            ]
        });
    }
    
    // Insight de hora pico
    insights.push({
        type: 'sales',
        title: 'Análisis de Hora Pico',
        description: `La hora de mayor actividad fue a las ${salesMetrics.peak_hour}:00 con ventas por $${salesMetrics.peak_hour_sales}`,
        priority: 2,
        recommendations: [
            'Programar más personal durante esta hora',
            'Preparar ingredientes con anticipación'
        ]
    });
    
    // Guardar insights
    for (const insight of insights) {
        await saveDailyInsight(clientId, insight);
    }
}
```

## API Endpoints

```javascript
// Dashboards
GET    /api/reports/:clientId/dashboard
GET    /api/reports/:clientId/sales-summary/:period
GET    /api/reports/:clientId/products-performance
GET    /api/reports/:clientId/customer-analytics

// Insights
GET    /api/reports/:clientId/insights/:date
GET    /api/reports/:clientId/insights/latest

// Métricas
GET    /api/reports/:clientId/metrics/:period
GET    /api/reports/:clientId/trends/:metric/:days

// Exportes
GET    /api/reports/:clientId/export/sales/:format
GET    /api/reports/:clientId/export/products/:format
```

---

# MÓDULO 5: ASESOR IA 🤖

## Objetivo Principal
Actuar como consultor personal inteligente que analiza todos los datos del restaurante y proporciona consejos estratégicos proactivos.

## Funcionalidades Principales

### 🎯 Consejos Estratégicos
- **Optimización de precios** basada en demanda y costos
- **Estrategias de marketing** personalizadas
- **Recomendaciones operativas** para eficiencia
- **Alertas de oportunidades** de negocio

### 📈 Análisis Predictivo
- **Predicción de demanda** por producto y horario
- **Proyecciones de ventas** mensuales y anuales
- **Análisis de estacionalidad** y tendencias
- **Factores de impacto** externos

### 🧠 Inteligencia Nocturna
- **Consolidación de todos los análisis** de otros módulos
- **Generación de reporte gerencial** integral
- **Priorización de acciones** por impacto
- **Seguimiento de implementación** de sugerencias

## Estructura de Contenedores/Tablas

```sql
-- Sugerencias estratégicas generadas por IA nocturna
intelligence.strategic_suggestions
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── suggestion_date (DATE)
├── category (VARCHAR(50)) -- pricing, staffing, inventory, marketing, operations
├── title (VARCHAR(255))
├── description (TEXT)
├── expected_impact (VARCHAR(50)) -- high, medium, low
├── estimated_revenue_increase (DECIMAL(10,2))
├── implementation_difficulty (VARCHAR(50)) -- easy, medium, hard
├── priority_score (INTEGER)
├── status (VARCHAR(50)) -- pending, implemented, dismissed
├── implementation_notes (TEXT)
└── created_at (TIMESTAMP)
```

## Jobs de Inteligencia Nocturna

### StrategicAdvisorJob (4:00 AM diario)
```javascript
function strategicAdvisorJob(clientId) {
    // Recopilar resultados de otros jobs
    const staffingSuggestions = await getLatestStaffingSuggestions(clientId);
    const inventoryAlerts = await getInventoryAlerts(clientId);
    const salesInsights = await getLatestSalesInsights(clientId);
    
    const suggestions = [];
    
    // Análisis de precios
    const pricingOpportunities = await analyzePricingOpportunities(clientId);
    if (pricingOpportunities.length > 0) {
        suggestions.push({
            category: 'pricing',
            title: 'Oportunidad de Optimización de Precios',
            description: `Se identificaron ${pricingOpportunities.length} productos con potencial de mejora en precio`,
            expected_impact: 'high',
            estimated_revenue_increase: pricingOpportunities.reduce((sum, p) => sum + p.estimated_increase, 0),
            implementation_difficulty: 'easy',
            priority_score: 90
        });
    }
    
    // Análisis de inventario
    const lowStockItems = await getLowStockItems(clientId);
    if (lowStockItems.length > 3) {
        suggestions.push({
            category: 'inventory',
            title: 'Optimización de Inventario Requerida',
            description: `${lowStockItems.length} ingredientes requieren atención inmediata`,
            expected_impact: 'medium',
            implementation_difficulty: 'medium',
            priority_score: 70
        });
    }
    
    // Análisis de personal
    if (staffingSuggestions.some(s => s.confidence_level < 60)) {
        suggestions.push({
            category: 'staffing',
            title: 'Revisión de Programación de Personal',
            description: 'Los patrones de demanda han cambiado, se recomienda ajustar horarios',
            expected_impact: 'medium',
            implementation_difficulty: 'medium',
            priority_score: 65
        });
    }
    
    // Guardar sugerencias
    for (const suggestion of suggestions) {
        await saveStrategicSuggestion(clientId, suggestion);
    }
    
    // Generar reporte gerencial
    await generateManagerialReport(clientId, suggestions);
}
```

## API Endpoints

```javascript
// Sugerencias estratégicas
GET    /api/advisor/:clientId/suggestions
GET    /api/advisor/:clientId/suggestions/:category
PUT    /api/advisor/:clientId/suggestions/:suggestionId/implement
PUT    /api/advisor/:clientId/suggestions/:suggestionId/dismiss

// Análisis específicos
GET    /api/advisor/:clientId/pricing-analysis
GET    /api/advisor/:clientId/market-opportunities
GET    /api/advisor/:clientId/operational-efficiency

// Reportes gerenciales
GET    /api/advisor/:clientId/managerial-report/:period
GET    /api/advisor/:clientId/kpis-summary
```

---

# MÓDULO 6: GESTIÓN DE MESAS 🪑

## Objetivo Principal
Proporcionar un mapa digital del restaurante con estado de mesas en tiempo real y optimización de rotación.

## Funcionalidades Principales

### 🗺️ Mapa Visual
- **Layout interactivo** del restaurante
- **Estado en tiempo real** de cada mesa
- **Códigos QR** para pedidos digitales
- **Gestión de capacidad** por mesa

### 📅 Sistema de Reservaciones
- **Reservas online** y telefónicas
- **Gestión de listas de espera**
- **Confirmaciones automáticas**
- **Control de no-shows**

### 🧠 Inteligencia Activa
- **Cálculo de tiempo de espera** en tiempo real
- **Sugerencias de asignación** óptima de mesas
- **Predicción de liberación** de mesas
- **Optimización de rotación**

## Estructura de Contenedores/Tablas

```sql
-- Mesas del restaurante
restaurant.tables
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── table_number (VARCHAR(10))
├── capacity (INTEGER)
├── area (VARCHAR(50)) -- terraza, interior, vip
├── status (VARCHAR(50)) -- available, occupied, reserved, maintenance
├── position_x (DECIMAL(5,2))
├── position_y (DECIMAL(5,2))
├── qr_code (VARCHAR(255))
└── is_active (BOOLEAN)

-- Reservaciones
restaurant.reservations
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── customer_id (UUID, FK → restaurant.customers)
├── table_id (UUID, FK → restaurant.tables)
├── customer_name (VARCHAR(255))
├── customer_phone (VARCHAR(50))
├── party_size (INTEGER)
├── reservation_date (TIMESTAMP)
├── duration_minutes (INTEGER)
├── status (VARCHAR(50)) -- confirmed, seated, completed, cancelled, no_show
├── special_requests (TEXT)
└── created_at (TIMESTAMP)
```

## Lógica de Inteligencia Activa

### WaitTimeService
```javascript
class WaitTimeService {
    // Calcular tiempo de espera estimado
    async calculateWaitTime(clientId, partySize) {
        // Obtener mesas ocupadas
        const occupiedTables = await getOccupiedTables(clientId);
        
        // Calcular tiempo promedio de ocupación
        const averageOccupancyTime = await getAverageOccupancyTime(clientId, partySize);
        
        // Considerar mesas disponibles
        const availableTables = await getAvailableTablesForPartySize(clientId, partySize);
        
        if (availableTables.length > 0) {
            return 0; // Mesa disponible inmediatamente
        }
        
        // Calcular tiempo hasta la próxima mesa disponible
        const nextAvailableTime = Math.min(
            ...occupiedTables
                .filter(table => table.capacity >= partySize)
                .map(table => table.estimated_time_remaining)
        );
        
        return nextAvailableTime;
    }
    
    // Sugerir mejor mesa para un grupo
    async suggestOptimalTable(clientId, partySize, preferences = {}) {
        const availableTables = await getAvailableTablesForPartySize(clientId, partySize);
        
        if (availableTables.length === 0) {
            return await getNextAvailableTable(clientId, partySize);
        }
        
        // Scoring de mesas basado en preferencias
        const scoredTables = availableTables.map(table => ({
            ...table,
            score: calculateTableScore(table, partySize, preferences)
        }));
        
        return scoredTables.sort((a, b) => b.score - a.score)[0];
    }
}
```

## API Endpoints

```javascript
// Gestión de mesas
GET    /api/tables/:clientId/layout          // Layout del restaurante
GET    /api/tables/:clientId/status          // Estado de todas las mesas
PUT    /api/tables/:clientId/:tableId/status // Cambiar estado de mesa
POST   /api/tables/:clientId/assign          // Asignar mesa a grupo

// Reservaciones
GET    /api/reservations/:clientId/today
POST   /api/reservations/:clientId
PUT    /api/reservations/:clientId/:reservationId
DELETE /api/reservations/:clientId/:reservationId

// Inteligencia activa
GET    /api/tables/:clientId/wait-time/:partySize
POST   /api/tables/:clientId/suggest-table
GET    /api/tables/:clientId/occupancy-forecast
```

---

# MÓDULO 7: CRM Y LEALTAD ❤️

## Objetivo Principal
Convertir clientes ocasionales en clientes leales mediante programas de fidelización y marketing personalizado.

## Funcionalidades Principales

### 👥 Gestión de Clientes
- **Base de datos centralizada** de clientes
- **Historial completo** de visitas y pedidos
- **Segmentación automática** por comportamiento
- **Preferencias y restricciones** alimentarias

### 🎁 Programa de Lealtad
- **Sistema de puntos** configurable
- **Recompensas automáticas** por frecuencia
- **Ofertas personalizadas** por segmento
- **Comunicación directa** vía WhatsApp/SMS

### 🧠 Inteligencia Nocturna
- **Identificación de clientes** en riesgo de abandono
- **Campañas de reactivación** automáticas
- **Análisis de valor** del cliente (LTV)
- **Segmentación predictiva**

## Estructura de Contenedores/Tablas

```sql
-- Clientes del restaurante
restaurant.customers
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── name (VARCHAR(255))
├── email (VARCHAR(255))
├── phone (VARCHAR(50))
├── birth_date (DATE)
├── loyalty_points (INTEGER)
├── total_visits (INTEGER)
├── total_spent (DECIMAL(10,2))
├── average_ticket (DECIMAL(10,2))
├── last_visit_at (TIMESTAMP)
├── first_visit_at (TIMESTAMP)
├── preferred_table_type (VARCHAR(50))
├── dietary_restrictions (TEXT[])
├── preferences (JSONB)
├── customer_segment (VARCHAR(50)) -- vip, regular, occasional, new
└── is_active (BOOLEAN)

-- Programas de lealtad
restaurant.loyalty_programs
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── name (VARCHAR(255))
├── description (TEXT)
├── points_per_peso (DECIMAL(8,6))
├── points_expiration_days (INTEGER)
└── is_active (BOOLEAN)

-- Transacciones de puntos
restaurant.loyalty_transactions
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── customer_id (UUID, FK → restaurant.customers)
├── order_id (UUID, FK → restaurant.orders)
├── transaction_type (VARCHAR(50)) -- earned, redeemed, expired, adjusted
├── points (INTEGER)
├── description (TEXT)
└── created_at (TIMESTAMP)

-- Campañas de marketing
restaurant.marketing_campaigns
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── name (VARCHAR(255))
├── description (TEXT)
├── campaign_type (VARCHAR(50)) -- email, sms, whatsapp, push
├── target_segment (VARCHAR(50))
├── start_date (DATE)
├── end_date (DATE)
├── discount_percentage (DECIMAL(5,2))
├── minimum_purchase (DECIMAL(10,2))
├── max_uses_per_customer (INTEGER)
├── total_budget (DECIMAL(10,2))
└── status (VARCHAR(50))
```

## Jobs de Inteligencia Nocturna

### CRMAuditorJob (5:00 AM diario)
```javascript
function crmAuditorJob(clientId) {
    // Buscar clientes en riesgo de abandono
    const loyalCustomers = await getLoyalCustomers(clientId); // visitCount > X
    const riskyCustomers = loyalCustomers.filter(customer => {
        const daysSinceLastVisit = (new Date() - customer.last_visit_at) / (1000 * 60 * 60 * 24);
        return daysSinceLastVisit > 30; // Más de 30 días sin visitar
    });
    
    // Crear campaña de reactivación
    for (const customer of riskyCustomers) {
        await createReEngagementCampaign({
            customer_id: customer.id,
            campaign_type: 'whatsapp',
            message: `¡Hola ${customer.name}! Te extrañamos. Tenemos una oferta especial del 20% de descuento en tu próxima visita.`,
            discount_percentage: 20,
            expires_in_days: 15
        });
    }
    
    // Segmentación automática de clientes
    const customers = await getAllActiveCustomers(clientId);
    for (const customer of customers) {
        const newSegment = calculateCustomerSegment(customer);
        if (newSegment !== customer.customer_segment) {
            await updateCustomerSegment(customer.id, newSegment);
        }
    }
    
    // Identificar oportunidades de upselling
    const vipCustomers = customers.filter(c => c.customer_segment === 'vip');
    for (const customer of vipCustomers) {
        const upsellOpportunity = await identifyUpsellOpportunity(customer);
        if (upsellOpportunity) {
            await createPersonalizedOffer(customer.id, upsellOpportunity);
        }
    }
}

function calculateCustomerSegment(customer) {
    if (customer.total_visits >= 50 && customer.average_ticket >= 40000) {
        return 'vip';
    } else if (customer.total_visits >= 10 && customer.average_ticket >= 25000) {
        return 'regular';
    } else if (customer.total_visits >= 3) {
        return 'occasional';
    } else {
        return 'new';
    }
}
```

## API Endpoints

```javascript
// Gestión de clientes
GET    /api/crm/:clientId/customers
GET    /api/crm/:clientId/customers/:customerId
POST   /api/crm/:clientId/customers
PUT    /api/crm/:clientId/customers/:customerId

// Programa de lealtad
GET    /api/crm/:clientId/loyalty/points/:customerId
POST   /api/crm/:clientId/loyalty/redeem
GET    /api/crm/:clientId/loyalty/transactions/:customerId

// Campañas de marketing
GET    /api/crm/:clientId/campaigns
POST   /api/crm/:clientId/campaigns
PUT    /api/crm/:clientId/campaigns/:campaignId/activate

// Segmentación
GET    /api/crm/:clientId/segments
GET    /api/crm/:clientId/segments/:segment/customers
POST   /api/crm/:clientId/segments/analyze

// Reactivación
GET    /api/crm/:clientId/at-risk-customers
POST   /api/crm/:clientId/reactivation-campaign
```

---

# MÓDULO 8: AUDITORÍA Y SEGURIDAD 🔒

## Objetivo Principal
Proporcionar un registro inborrable de todas las acciones del sistema con detección automática de fraudes y anomalías.

## Funcionalidades Principales

### 📋 Auditoría Completa
- **Registro detallado** de todas las operaciones
- **Trazabilidad completa** de cambios
- **Historial inmutable** de transacciones
- **Reportes de auditoría** por período

### 🛡️ Detección de Fraudes
- **Alertas automáticas** por patrones sospechosos
- **Análisis de comportamiento** anómalo
- **Control de cancelaciones** excesivas
- **Monitoreo de descuentos** no autorizados

### 🧠 Inteligencia Activa
- **Detección en tiempo real** de actividades sospechosas
- **Alertas inmediatas** al administrador
- **Bloqueo automático** de acciones de alto riesgo
- **Análisis forense** de incidentes

## Estructura de Contenedores/Tablas

```sql
-- Registro de auditoría detallado
system.audit_log
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── user_id (UUID)
├── user_type (VARCHAR(50)) -- super_admin, admin, employee
├── action (VARCHAR(100))
├── table_name (VARCHAR(100))
├── record_id (UUID)
├── old_values (JSONB)
├── new_values (JSONB)
├── ip_address (INET)
├── user_agent (TEXT)
├── session_id (UUID)
├── risk_level (VARCHAR(50)) -- low, medium, high, critical
└── created_at (TIMESTAMP)

-- Alertas de seguridad
system.security_alerts
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── user_id (UUID)
├── alert_type (VARCHAR(50)) -- fraud_detection, unusual_activity, security_breach
├── severity (VARCHAR(50)) -- low, medium, high, critical
├── title (VARCHAR(255))
├── description (TEXT)
├── metadata (JSONB)
├── status (VARCHAR(50)) -- open, investigating, resolved, false_positive
├── resolved_at (TIMESTAMP)
├── resolved_by (UUID)
└── resolution_notes (TEXT)

-- Configuraciones del sistema
system.configurations
├── id (UUID, PK)
├── client_id (UUID, FK → platform.clients)
├── config_key (VARCHAR(100))
├── config_value (JSONB)
├── description (TEXT)
├── is_global (BOOLEAN)
├── is_encrypted (BOOLEAN)
└── updated_at (TIMESTAMP)

-- Sesiones de usuario
system.user_sessions
├── id (UUID, PK)
├── user_id (UUID)
├── user_type (VARCHAR(50))
├── client_id (UUID, FK → platform.clients)
├── session_token (VARCHAR(255))
├── expires_at (TIMESTAMP)
├── ip_address (INET)
├── user_agent (TEXT)
├── device_fingerprint (VARCHAR(255))
└── is_active (BOOLEAN)
```

## Lógica de Inteligencia Activa

### FraudDetectionService
```javascript
class FraudDetectionService {
    // EventListener que se ejecuta en cada acción crítica
    async onCriticalAction(action, userId, metadata) {
        const riskLevel = await calculateRiskLevel(action, userId, metadata);
        
        if (riskLevel === 'high' || riskLevel === 'critical') {
            await createSecurityAlert({
                user_id: userId,
                alert_type: 'fraud_detection',
                severity: riskLevel,
                title: `Actividad sospechosa detectada: ${action}`,
                description: await generateAlertDescription(action, metadata),
                metadata: metadata
            });
            
            // Notificar inmediatamente al administrador
            await sendImmediateAlert(userId, action, riskLevel);
        }
    }
    
    // Analizar patrones de cancelaciones
    async analyzeCancellationPatterns(userId) {
        const recentCancellations = await getRecentCancellations(userId, last1Hour);
        
        if (recentCancellations.length > 3) {
            await this.onCriticalAction('excessive_cancellations', userId, {
                cancellation_count: recentCancellations.length,
                time_window: '1 hour',
                orders: recentCancellations.map(c => c.order_id)
            });
        }
    }
    
    // Detectar descuentos anómalos
    async detectAnomalousDiscounts(discountData) {
        const { amount, percentage, userId, orderId } = discountData;
        
        // Reglas de detección
        const isExcessiveDiscount = percentage > 50;
        const isUnauthorizedUser = !await userCanApplyDiscounts(userId, percentage);
        const isOffHours = !await isBusinessHours();
        
        if (isExcessiveDiscount || isUnauthorizedUser || isOffHours) {
            await this.onCriticalAction('suspicious_discount', userId, {
                discount_amount: amount,
                discount_percentage: percentage,
                order_id: orderId,
                is_excessive: isExcessiveDiscount,
                is_unauthorized: isUnauthorizedUser,
                is_off_hours: isOffHours
            });
        }
    }
}
```

## Triggers de Auditoría

```sql
-- Trigger para auditar todas las operaciones importantes
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO system.audit_log (
        client_id, user_id, user_type, action, table_name, record_id,
        old_values, new_values, ip_address, risk_level
    ) VALUES (
        COALESCE(NEW.client_id, OLD.client_id),
        current_setting('audit.user_id', true)::uuid,
        current_setting('audit.user_type', true),
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP = 'INSERT' THEN to_jsonb(NEW) 
             WHEN TG_OP = 'UPDATE' THEN to_jsonb(NEW) 
             ELSE NULL END,
        inet_client_addr(),
        'low'
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Aplicar a tablas críticas
CREATE TRIGGER audit_orders AFTER INSERT OR UPDATE OR DELETE ON restaurant.orders
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER audit_payments AFTER INSERT OR UPDATE OR DELETE ON restaurant.cash_registers
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
```

## API Endpoints

```javascript
// Auditoría
GET    /api/audit/:clientId/logs
GET    /api/audit/:clientId/logs/:userId
GET    /api/audit/:clientId/logs/table/:tableName
POST   /api/audit/:clientId/search

// Alertas de seguridad
GET    /api/security/:clientId/alerts
GET    /api/security/:clientId/alerts/:alertId
PUT    /api/security/:clientId/alerts/:alertId/resolve
POST   /api/security/:clientId/alerts/:alertId/investigate

// Reportes de auditoría
GET    /api/audit/:clientId/reports/daily
GET    /api/audit/:clientId/reports/user-activity/:userId
GET    /api/audit/:clientId/reports/risk-assessment

// Configuración de seguridad
GET    /api/security/:clientId/settings
PUT    /api/security/:clientId/settings
POST   /api/security/:clientId/fraud-rules
```

---

# ARQUITECTURA TÉCNICA Y CONTENEDORES

## Stack Tecnológico Recomendado

### Backend
- **Node.js** con Express.js
- **PostgreSQL** como base de datos principal
- **Redis** para cache y sesiones
- **Node-cron** para jobs nocturnos

### Contenedores Docker

```yaml
# docker-compose.yml
version: '3.8'
services:
  # Base de datos principal
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: gastropyme
      POSTGRES_USER: gastropyme_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/complete_gastropyme_schema.sql:/docker-entrypoint-initdb.d/01-schema.sql
    ports:
      - "5432:5432"

  # Cache y sesiones
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"

  # Backend API
  backend:
    build: ./backend
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: gastropyme
      DB_USER: gastropyme_user
      DB_PASSWORD: ${DB_PASSWORD}
      REDIS_URL: redis://redis:6379
    depends_on:
      - postgres
      - redis
    ports:
      - "3001:3001"
    volumes:
      - ./backend:/app
      - /app/node_modules

  # Jobs de Inteligencia Nocturna
  intelligence-jobs:
    build: ./backend
    command: node scheduler/nightlyJobs.js
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: gastropyme
      DB_USER: gastropyme_user
      DB_PASSWORD: ${DB_PASSWORD}
    depends_on:
      - postgres
      - redis

  # Frontend (opcional)
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
```

## Estructura de Directorios

```
gastropyme/
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   └── intelligence.js
│   ├── routes/
│   │   ├── pos.js
│   │   ├── users.js
│   │   ├── inventory.js
│   │   ├── reports.js
│   │   ├── advisor.js
│   │   ├── tables.js
│   │   ├── crm.js
│   │   └── audit.js
│   ├── services/
│   │   ├── posService.js
│   │   ├── userService.js
│   │   ├── inventoryService.js
│   │   ├── crmService.js
│   │   ├── auditService.js
│   │   └── activeIntelligenceService.js
│   ├── scheduler/
│   │   ├── nightlyJobs.js
│   │   ├── staffingPredictionJob.js
│   │   ├── inventoryPredictionJob.js
│   │   ├── reportingJob.js
│   │   ├── strategicAdvisorJob.js
│   │   └── crmAuditorJob.js
│   ├── database/
│   │   ├── complete_gastropyme_schema.sql
│   │   └── migrations/
│   └── server.js
├── frontend/
├── docs/
│   └── MODULOS_DOCUMENTACION_COMPLETA.md
└── docker-compose.yml
```

Este sistema integral proporciona una solución completa para restaurantes con capacidades avanzadas de inteligencia artificial, seguridad y escalabilidad multi-tenant.