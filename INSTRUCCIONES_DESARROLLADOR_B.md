# 🎯 INSTRUCCIONES PARA DESARROLLADOR B - BACKEND & SERVICIOS

## 🚀 TU MISIÓN
Eres el **Desarrollador B** - responsable de todo el backend, servicios, APIs y lógica de negocio mientras el Desarrollador A trabaja en el frontend.

## 📋 TAREAS PRIORITARIAS (ORDEN EXACTO)

### 1. **CONFIGURACIÓN INICIAL** (30 min)
```bash
cd /var/www/restaurante.agentesia.cloud/backend

# Crear estructura de carpetas
mkdir -p services/enhanced
mkdir -p api/v2
mkdir -p intelligence
mkdir -p scheduler/jobs
mkdir -p utils/validators

# Verificar dependencias
npm install
```

### 2. **CREAR ARCHIVO DE CONTRATOS API** (15 min)
Crea este archivo exacto:

```javascript
// backend/API_CONTRACTS.js
module.exports = {
  ENDPOINTS: {
    // Dashboard
    dashboard: {
      stats: '/api/dashboard/stats',
      charts: '/api/dashboard/charts',
      alerts: '/api/dashboard/alerts'
    },
    
    // Inventario Avanzado
    inventory: {
      list: '/api/inventory/enhanced',
      create: '/api/inventory/enhanced',
      update: '/api/inventory/enhanced/:id',
      delete: '/api/inventory/enhanced/:id',
      alerts: '/api/inventory/alerts',
      predictions: '/api/inventory/predictions',
      reports: '/api/inventory/reports'
    },
    
    // Reportes
    reports: {
      dashboard: '/api/reports/dashboard',
      inventory: '/api/reports/inventory',
      sales: '/api/reports/sales',
      financial: '/api/reports/financial',
      export: '/api/reports/export/:type'
    },
    
    // CRM
    crm: {
      customers: '/api/crm/customers',
      analytics: '/api/crm/analytics',
      campaigns: '/api/crm/campaigns'
    }
  },

  RESPONSES: {
    DashboardStats: {
      totalRevenue: 0,
      todayRevenue: 0,
      inventoryAlerts: 0,
      ordersToday: 0,
      topProducts: [],
      lowStock: [],
      recentActivity: []
    },
    
    InventoryItem: {
      id: null,
      name: '',
      category: '',
      quantity: 0,
      minStock: 0,
      maxStock: 0,
      price: 0,
      cost: 0,
      supplier: '',
      lastUpdated: null,
      status: '', // 'ok', 'low', 'critical', 'out'
      predictions: {
        daysUntilEmpty: 0,
        suggestedOrder: 0
      }
    }
  }
};
```

### 3. **SERVICIO DE INVENTARIO AVANZADO** (2 horas)
Crea este archivo:

```javascript
// backend/services/enhanced/inventoryServiceEnhanced.js
const db = require('../../config/database');
const { RESPONSES } = require('../../API_CONTRACTS');

class InventoryServiceEnhanced {
  
  static async getAllWithAlerts() {
    try {
      const query = `
        SELECT 
          id, name, category, quantity, min_stock as minStock, 
          max_stock as maxStock, price, cost, supplier, 
          updated_at as lastUpdated,
          CASE 
            WHEN quantity <= 0 THEN 'out'
            WHEN quantity <= min_stock THEN 'critical' 
            WHEN quantity <= (min_stock * 1.5) THEN 'low'
            ELSE 'ok'
          END as status
        FROM inventory 
        ORDER BY 
          CASE 
            WHEN quantity <= 0 THEN 1
            WHEN quantity <= min_stock THEN 2 
            WHEN quantity <= (min_stock * 1.5) THEN 3
            ELSE 4
          END, name
      `;
      
      const result = await db.query(query);
      
      // Añadir predicciones
      const itemsWithPredictions = await Promise.all(
        result.rows.map(async (item) => {
          const predictions = await this.predictStockNeeds(item.id);
          return {
            ...item,
            predictions
          };
        })
      );
      
      return itemsWithPredictions;
      
    } catch (error) {
      console.error('Error in getAllWithAlerts:', error);
      throw error;
    }
  }

  static async predictStockNeeds(itemId) {
    try {
      // Obtener historial de ventas de los últimos 30 días
      const salesQuery = `
        SELECT DATE(created_at) as date, SUM(quantity) as daily_usage
        FROM pos_orders 
        WHERE item_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `;
      
      const salesResult = await db.query(salesQuery, [itemId]);
      
      if (salesResult.rows.length === 0) {
        return { daysUntilEmpty: 999, suggestedOrder: 0 };
      }
      
      // Calcular uso promedio diario
      const totalUsage = salesResult.rows.reduce((sum, row) => sum + parseInt(row.daily_usage), 0);
      const avgDailyUsage = totalUsage / salesResult.rows.length;
      
      // Obtener stock actual
      const stockQuery = 'SELECT quantity, min_stock FROM inventory WHERE id = $1';
      const stockResult = await db.query(stockQuery, [itemId]);
      const currentStock = stockResult.rows[0]?.quantity || 0;
      const minStock = stockResult.rows[0]?.min_stock || 0;
      
      // Calcular predicciones
      const daysUntilEmpty = avgDailyUsage > 0 ? Math.floor(currentStock / avgDailyUsage) : 999;
      const suggestedOrder = avgDailyUsage * 14; // Stock para 2 semanas
      
      return {
        daysUntilEmpty,
        suggestedOrder: Math.max(suggestedOrder, minStock * 2)
      };
      
    } catch (error) {
      console.error('Error in predictStockNeeds:', error);
      return { daysUntilEmpty: 0, suggestedOrder: 0 };
    }
  }

  static async getInventoryAlerts() {
    try {
      const query = `
        SELECT id, name, quantity, min_stock, 
               CASE 
                 WHEN quantity <= 0 THEN 'Sin stock'
                 WHEN quantity <= min_stock THEN 'Stock crítico' 
                 ELSE 'Stock bajo'
               END as alert_type
        FROM inventory 
        WHERE quantity <= (min_stock * 1.5)
        ORDER BY quantity ASC
      `;
      
      const result = await db.query(query);
      return result.rows;
      
    } catch (error) {
      console.error('Error in getInventoryAlerts:', error);
      throw error;
    }
  }

  static async updateItem(id, itemData) {
    try {
      const query = `
        UPDATE inventory 
        SET name = $2, category = $3, quantity = $4, min_stock = $5, 
            max_stock = $6, price = $7, cost = $8, supplier = $9, updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;
      
      const values = [
        id, itemData.name, itemData.category, itemData.quantity,
        itemData.minStock, itemData.maxStock, itemData.price, 
        itemData.cost, itemData.supplier
      ];
      
      const result = await db.query(query, values);
      return result.rows[0];
      
    } catch (error) {
      console.error('Error in updateItem:', error);
      throw error;
    }
  }

  static async createItem(itemData) {
    try {
      const query = `
        INSERT INTO inventory (name, category, quantity, min_stock, max_stock, price, cost, supplier)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;
      
      const values = [
        itemData.name, itemData.category, itemData.quantity,
        itemData.minStock, itemData.maxStock, itemData.price,
        itemData.cost, itemData.supplier
      ];
      
      const result = await db.query(query, values);
      return result.rows[0];
      
    } catch (error) {
      console.error('Error in createItem:', error);
      throw error;
    }
  }
}

module.exports = InventoryServiceEnhanced;
```

### 4. **SERVICIO DE DASHBOARD** (1 hora)
Crea este archivo:

```javascript
// backend/services/enhanced/dashboardService.js
const db = require('../../config/database');

class DashboardService {
  
  static async getDashboardStats() {
    try {
      // Revenue total y de hoy
      const revenueQuery = `
        SELECT 
          SUM(total) as total_revenue,
          SUM(CASE WHEN DATE(created_at) = CURRENT_DATE THEN total ELSE 0 END) as today_revenue
        FROM pos_orders 
        WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
      `;
      
      // Alerts de inventario
      const alertsQuery = `
        SELECT COUNT(*) as inventory_alerts
        FROM inventory 
        WHERE quantity <= min_stock
      `;
      
      // Órdenes de hoy
      const ordersQuery = `
        SELECT COUNT(*) as orders_today
        FROM pos_orders 
        WHERE DATE(created_at) = CURRENT_DATE
      `;
      
      // Top productos
      const topProductsQuery = `
        SELECT item_name, SUM(quantity) as total_sold
        FROM pos_orders 
        WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY item_name
        ORDER BY total_sold DESC
        LIMIT 5
      `;
      
      // Stock bajo
      const lowStockQuery = `
        SELECT id, name, quantity, min_stock
        FROM inventory 
        WHERE quantity <= min_stock
        ORDER BY quantity ASC
        LIMIT 5
      `;
      
      const [revenue, alerts, orders, topProducts, lowStock] = await Promise.all([
        db.query(revenueQuery),
        db.query(alertsQuery),
        db.query(ordersQuery),
        db.query(topProductsQuery),
        db.query(lowStockQuery)
      ]);
      
      return {
        totalRevenue: parseFloat(revenue.rows[0]?.total_revenue || 0),
        todayRevenue: parseFloat(revenue.rows[0]?.today_revenue || 0),
        inventoryAlerts: parseInt(alerts.rows[0]?.inventory_alerts || 0),
        ordersToday: parseInt(orders.rows[0]?.orders_today || 0),
        topProducts: topProducts.rows,
        lowStock: lowStock.rows,
        recentActivity: await this.getRecentActivity()
      };
      
    } catch (error) {
      console.error('Error in getDashboardStats:', error);
      throw error;
    }
  }

  static async getRecentActivity() {
    try {
      const query = `
        SELECT 'order' as type, id, total as amount, created_at
        FROM pos_orders 
        WHERE created_at >= NOW() - INTERVAL '24 hours'
        UNION ALL
        SELECT 'inventory' as type, id, quantity as amount, updated_at as created_at
        FROM inventory 
        WHERE updated_at >= NOW() - INTERVAL '24 hours'
        ORDER BY created_at DESC
        LIMIT 10
      `;
      
      const result = await db.query(query);
      return result.rows;
      
    } catch (error) {
      console.error('Error in getRecentActivity:', error);
      return [];
    }
  }

  static async getChartsData() {
    try {
      // Ventas últimos 7 días
      const salesQuery = `
        SELECT DATE(created_at) as date, SUM(total) as daily_sales
        FROM pos_orders 
        WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
        GROUP BY DATE(created_at)
        ORDER BY date
      `;
      
      // Inventario por categoría
      const inventoryQuery = `
        SELECT category, COUNT(*) as items, SUM(quantity * price) as value
        FROM inventory
        GROUP BY category
      `;
      
      const [sales, inventory] = await Promise.all([
        db.query(salesQuery),
        db.query(inventoryQuery)
      ]);
      
      return {
        salesChart: sales.rows,
        inventoryChart: inventory.rows
      };
      
    } catch (error) {
      console.error('Error in getChartsData:', error);
      throw error;
    }
  }
}

module.exports = DashboardService;
```

### 5. **CREAR RUTAS API** (1 hora)
Crea este archivo:

```javascript
// backend/routes/api/dashboard.js
const express = require('express');
const router = express.Router();
const DashboardService = require('../../services/enhanced/dashboardService');

router.get('/stats', async (req, res) => {
  try {
    const stats = await DashboardService.getDashboardStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/charts', async (req, res) => {
  try {
    const charts = await DashboardService.getChartsData();
    res.json(charts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

```javascript
// backend/routes/api/inventoryEnhanced.js
const express = require('express');
const router = express.Router();
const InventoryServiceEnhanced = require('../../services/enhanced/inventoryServiceEnhanced');

router.get('/enhanced', async (req, res) => {
  try {
    const inventory = await InventoryServiceEnhanced.getAllWithAlerts();
    res.json(inventory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/alerts', async (req, res) => {
  try {
    const alerts = await InventoryServiceEnhanced.getInventoryAlerts();
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/enhanced', async (req, res) => {
  try {
    const newItem = await InventoryServiceEnhanced.createItem(req.body);
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/enhanced/:id', async (req, res) => {
  try {
    const updatedItem = await InventoryServiceEnhanced.updateItem(req.params.id, req.body);
    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

### 6. **ACTUALIZAR SERVER.JS** (15 min)
Añade estas líneas a `backend/server.js`:

```javascript
// Nuevas rutas API
const dashboardAPI = require('./routes/api/dashboard');
const inventoryEnhancedAPI = require('./routes/api/inventoryEnhanced');

// Registrar rutas
app.use('/api/dashboard', dashboardAPI);
app.use('/api/inventory', inventoryEnhancedAPI);
```

### 7. **TESTING** (30 min)
Crea este script de testing:

```javascript
// backend/test/testAPI.js
const axios = require('axios');

const BASE_URL = 'http://localhost:3001';

async function testAPIs() {
  try {
    console.log('🧪 Testing Dashboard API...');
    const dashStats = await axios.get(`${BASE_URL}/api/dashboard/stats`);
    console.log('✅ Dashboard Stats:', dashStats.data);
    
    console.log('🧪 Testing Inventory Enhanced API...');
    const inventory = await axios.get(`${BASE_URL}/api/inventory/enhanced`);
    console.log('✅ Inventory Enhanced:', inventory.data.length, 'items');
    
    console.log('🧪 Testing Inventory Alerts API...');
    const alerts = await axios.get(`${BASE_URL}/api/inventory/alerts`);
    console.log('✅ Inventory Alerts:', alerts.data.length, 'alerts');
    
    console.log('🎉 ALL TESTS PASSED!');
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
  }
}

testAPIs();
```

## 📋 ORDEN DE EJECUCIÓN

1. **Día 1:** Tareas 1-3 (Configuración + Contratos + Servicio Inventario)
2. **Día 2:** Tareas 4-5 (Dashboard Service + Rutas API)  
3. **Día 3:** Tareas 6-7 (Actualizar Server + Testing)

## ✅ CHECKPOINTS DIARIOS

### Checkpoint Día 1:
```bash
# Verificar que funciona:
curl http://localhost:3001/api/inventory/enhanced
# Debe retornar JSON con inventario
```

### Checkpoint Día 2:
```bash
# Verificar dashboard:
curl http://localhost:3001/api/dashboard/stats
# Debe retornar estadísticas
```

### Checkpoint Día 3:
```bash
# Ejecutar tests:
node backend/test/testAPI.js
# Todos los tests deben pasar
```

## 🚨 SI TIENES PROBLEMAS

1. **Error de conexión DB:** Verificar `backend/config/database.js`
2. **Error 404:** Verificar que las rutas están registradas en `server.js`
3. **Error 500:** Revisar logs en consola del servidor

## 💬 COMUNICACIÓN

**Envíame cada día:**
- ✅ Qué completaste
- ⚠️ Qué problemas encontraste  
- 📋 Qué harás mañana

**Yo te enviaré:**
- Estado del frontend
- Cambios en contratos de API
- Nuevos requerimientos

## 🎯 OBJETIVO FINAL

Al final de 3 días tendrás:
- ✅ APIs completamente funcionales
- ✅ Servicios de inventario avanzados
- ✅ Dashboard backend completo
- ✅ Sistema de predicciones
- ✅ Todo probado y funcionando

**¡Comienza cuando estés listo!**