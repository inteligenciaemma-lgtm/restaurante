// backend/services/enhanced/dashboardService.js
const db = require('../../config/database');
const cache = require('../../utils/cache');

class DashboardService {
  constructor() {
    this.notificationService = null; // Se configurará desde el servidor principal
    this.realTimeSubscribers = new Map(); // clientId -> intervalId
  }

  // Configurar servicio de notificaciones
  setNotificationService(notificationService) {
    this.notificationService = notificationService;
    console.log('🔗 NotificationService configurado en DashboardService');
  }
  
  static async getDashboardStats(clientId = 'default') {
    const cacheKey = `dashboard_stats_${clientId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Revenue total y de hoy
        const revenueQuery = `
          SELECT 
            SUM(total_amount) as total_revenue,
            SUM(CASE WHEN DATE(created_at) = CURRENT_DATE THEN total_amount ELSE 0 END) as today_revenue
          FROM restaurant.orders 
          WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
        `;
        
        // Alerts de inventario
        const alertsQuery = `
          SELECT COUNT(*) as inventory_alerts
          FROM restaurant.ingredients 
          WHERE current_stock <= minimum_stock
        `;
        
        // Órdenes de hoy
        const ordersQuery = `
          SELECT COUNT(*) as orders_today
          FROM restaurant.orders 
          WHERE DATE(created_at) = CURRENT_DATE
        `;
        
        // Top productos
        const topProductsQuery = `
          SELECT p.name as item_name, SUM(oi.quantity) as total_sold
          FROM restaurant.order_items oi
          JOIN restaurant.products p ON oi.product_id = p.id
          JOIN restaurant.orders o ON oi.order_id = o.id
          WHERE o.created_at >= CURRENT_DATE - INTERVAL '7 days'
          GROUP BY p.name
          ORDER BY total_sold DESC
          LIMIT 5
        `;
        
        // Stock bajo
        const lowStockQuery = `
          SELECT id, name, current_stock as quantity, minimum_stock as min_stock
          FROM restaurant.ingredients 
          WHERE current_stock <= minimum_stock
          ORDER BY current_stock ASC
          LIMIT 5
        `;
        
        const [revenue, alerts, orders, topProducts, lowStock] = await Promise.all([
          db.query(revenueQuery),
          db.query(alertsQuery),
          db.query(ordersQuery),
          db.query(topProductsQuery),
          db.query(lowStockQuery)
        ]);
        
        const stats = {
          totalRevenue: parseFloat(revenue.rows[0]?.total_revenue || 0),
          todayRevenue: parseFloat(revenue.rows[0]?.today_revenue || 0),
          inventoryAlerts: parseInt(alerts.rows[0]?.inventory_alerts || 0),
          ordersToday: parseInt(orders.rows[0]?.orders_today || 0),
          topProducts: topProducts.rows,
          lowStock: lowStock.rows,
          recentActivity: await this.getRecentActivity(clientId),
          timestamp: new Date().toISOString(),
          cached: false
        };

        console.log(`📊 Dashboard stats generadas para cliente: ${clientId}`);
        return stats;
        
      } catch (error) {
        console.error('Error in getDashboardStats:', error);
        throw error;
      }
    }, 300); // Cache por 5 minutos
  }

  static async getRecentActivity(clientId = 'default') {
    const cacheKey = `recent_activity_${clientId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        const query = `
          SELECT 'order' as type, id, total as amount, created_at
          FROM restaurant.orders 
          WHERE created_at >= NOW() - INTERVAL '24 hours'
          UNION ALL
          SELECT 'inventory' as type, id, quantity as amount, updated_at as created_at
          FROM restaurant.ingredients 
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
    }, 180); // Cache por 3 minutos
  }

  static async getChartsData(clientId = 'default') {
    const cacheKey = `charts_data_${clientId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Ventas últimos 7 días
        const salesQuery = `
          SELECT DATE(created_at) as date, SUM(total) as daily_sales
          FROM restaurant.orders 
          WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
          GROUP BY DATE(created_at)
          ORDER BY date
        `;
        
        // Inventario por categoría
        const inventoryQuery = `
          SELECT category, COUNT(*) as items, SUM(quantity * price) as value
          FROM restaurant.ingredients
          GROUP BY category
        `;
        
        const [sales, inventory] = await Promise.all([
          db.query(salesQuery),
          db.query(inventoryQuery)
        ]);
        
        return {
          salesChart: sales.rows,
          inventoryChart: inventory.rows,
          timestamp: new Date().toISOString(),
          cached: false
        };
        
      } catch (error) {
        console.error('Error in getChartsData:', error);
        throw error;
      }
    }, 600); // Cache por 10 minutos
  }

  // Método para invalidar cache
  static clearCache(clientId = 'default') {
    const keys = [
      `dashboard_stats_${clientId}`,
      `recent_activity_${clientId}`,
      `charts_data_${clientId}`
    ];
    
    keys.forEach(key => cache.delete(key));
    console.log(`🗑️ Cache limpiado para cliente: ${clientId}`);
  }

  // Método para obtener estadísticas del cache
  static getCacheStats() {
    return cache.getStats();
  }

  // =====================================================
  // FUNCIONALIDADES AVANZADAS CON WEBSOCKET
  // =====================================================

  // Obtener KPIs avanzados en tiempo real
  async getAdvancedKPIs(clientId = 'default') {
    try {
      const kpisQuery = `
        SELECT 
          -- Revenue KPIs
          SUM(CASE WHEN DATE(created_at) = CURRENT_DATE THEN total ELSE 0 END) as today_revenue,
          SUM(CASE WHEN DATE(created_at) = CURRENT_DATE - INTERVAL '1 day' THEN total ELSE 0 END) as yesterday_revenue,
          SUM(CASE WHEN created_at >= DATE_TRUNC('week', CURRENT_DATE) THEN total ELSE 0 END) as week_revenue,
          SUM(CASE WHEN created_at >= DATE_TRUNC('month', CURRENT_DATE) THEN total ELSE 0 END) as month_revenue,
          
          -- Order KPIs
          COUNT(CASE WHEN DATE(created_at) = CURRENT_DATE THEN 1 END) as today_orders,
          COUNT(CASE WHEN DATE(created_at) = CURRENT_DATE - INTERVAL '1 day' THEN 1 END) as yesterday_orders,
          AVG(CASE WHEN DATE(created_at) = CURRENT_DATE THEN total END) as avg_order_today,
          
          -- Customer KPIs
          COUNT(DISTINCT CASE WHEN DATE(created_at) = CURRENT_DATE THEN customer_id END) as today_customers,
          COUNT(DISTINCT CASE WHEN DATE(created_at) = CURRENT_DATE - INTERVAL '1 day' THEN customer_id END) as yesterday_customers
          
        FROM pos_orders 
        WHERE created_at >= CURRENT_DATE - INTERVAL '31 days'
      `;

      const result = await db.query(kpisQuery);
      const kpis = result.rows[0];

      // Calcular growth rates
      const revenueGrowth = kpis.yesterday_revenue > 0 
        ? ((kpis.today_revenue - kpis.yesterday_revenue) / kpis.yesterday_revenue) * 100 
        : 0;

      const ordersGrowth = kpis.yesterday_orders > 0 
        ? ((kpis.today_orders - kpis.yesterday_orders) / kpis.yesterday_orders) * 100 
        : 0;

      const customersGrowth = kpis.yesterday_customers > 0 
        ? ((kpis.today_customers - kpis.yesterday_customers) / kpis.yesterday_customers) * 100 
        : 0;

      const advancedKPIs = {
        revenue: {
          today: parseFloat(kpis.today_revenue) || 0,
          yesterday: parseFloat(kpis.yesterday_revenue) || 0,
          week: parseFloat(kpis.week_revenue) || 0,
          month: parseFloat(kpis.month_revenue) || 0,
          growth: Math.round(revenueGrowth * 100) / 100
        },
        orders: {
          today: parseInt(kpis.today_orders) || 0,
          yesterday: parseInt(kpis.yesterday_orders) || 0,
          averageValue: parseFloat(kpis.avg_order_today) || 0,
          growth: Math.round(ordersGrowth * 100) / 100
        },
        customers: {
          today: parseInt(kpis.today_customers) || 0,
          yesterday: parseInt(kpis.yesterday_customers) || 0,
          growth: Math.round(customersGrowth * 100) / 100
        },
        timestamp: new Date().toISOString()
      };

      // Enviar actualización vía WebSocket si está disponible
      if (this.notificationService) {
        await this.notificationService.broadcastToClients('dashboard', {
          type: 'kpi_update',
          data: advancedKPIs
        });
      }

      return advancedKPIs;

    } catch (error) {
      console.error('Error in getAdvancedKPIs:', error);
      return {
        revenue: { today: 0, yesterday: 0, week: 0, month: 0, growth: 0 },
        orders: { today: 0, yesterday: 0, averageValue: 0, growth: 0 },
        customers: { today: 0, yesterday: 0, growth: 0 },
        timestamp: new Date().toISOString()
      };
    }
  }

  // Iniciar actualizaciones en tiempo real
  startRealTimeUpdates(clientId) {
    // Limpiar intervalo existente si existe
    this.stopRealTimeUpdates(clientId);

    // Configurar nuevo intervalo
    const intervalId = setInterval(async () => {
      try {
        const kpis = await this.getAdvancedKPIs(clientId);
        const stats = await DashboardService.getDashboardStats(clientId);

        if (this.notificationService) {
          await this.notificationService.broadcastToClients('dashboard', {
            type: 'dashboard_realtime_update',
            data: {
              kpis,
              stats,
              timestamp: new Date().toISOString()
            }
          });
        }

      } catch (error) {
        console.error('Error en actualización tiempo real:', error);
      }
    }, 30000); // Cada 30 segundos

    this.realTimeSubscribers.set(clientId, intervalId);
    console.log(`📊 Actualizaciones en tiempo real iniciadas para cliente: ${clientId}`);
  }

  // Detener actualizaciones en tiempo real
  stopRealTimeUpdates(clientId) {
    const intervalId = this.realTimeSubscribers.get(clientId);
    if (intervalId) {
      clearInterval(intervalId);
      this.realTimeSubscribers.delete(clientId);
      console.log(`📊 Actualizaciones en tiempo real detenidas para cliente: ${clientId}`);
    }
  }

  // Obtener alertas del dashboard
  async getDashboardAlerts() {
    try {
      const alerts = [];

      // Alertas de inventario crítico
      const criticalInventoryQuery = `
        SELECT id, name, quantity, min_stock
        FROM inventory 
        WHERE quantity <= 0
        ORDER BY quantity ASC
        LIMIT 5
      `;

      const criticalInventory = await db.query(criticalInventoryQuery);
      
      criticalInventory.rows.forEach(item => {
        alerts.push({
          id: `inv_critical_${item.id}`,
          type: 'inventory_critical',
          severity: 'critical',
          title: 'Producto sin stock',
          message: `${item.name} está fuera de stock`,
          data: item,
          timestamp: new Date().toISOString()
        });
      });

      // Alertas de ventas bajas
      const lowSalesQuery = `
        SELECT COUNT(*) as orders_today, SUM(total) as revenue_today
        FROM pos_orders 
        WHERE DATE(created_at) = CURRENT_DATE
      `;

      const salesData = await db.query(lowSalesQuery);
      const todayRevenue = parseFloat(salesData.rows[0]?.revenue_today) || 0;
      const todayOrders = parseInt(salesData.rows[0]?.orders_today) || 0;

      // Obtener promedio de días anteriores para comparación
      const avgRevenueQuery = `
        SELECT AVG(daily_revenue) as avg_revenue, AVG(daily_orders) as avg_orders
        FROM (
          SELECT DATE(created_at) as date, SUM(total) as daily_revenue, COUNT(*) as daily_orders
          FROM restaurant.orders 
          WHERE created_at >= CURRENT_DATE - INTERVAL '7 days' 
            AND created_at < CURRENT_DATE
          GROUP BY DATE(created_at)
        ) daily_stats
      `;

      const avgData = await db.query(avgRevenueQuery);
      const avgRevenue = parseFloat(avgData.rows[0]?.avg_revenue) || 0;
      const avgOrders = parseFloat(avgData.rows[0]?.avg_orders) || 0;

      // Alerta si las ventas están 30% por debajo del promedio
      if (avgRevenue > 0 && todayRevenue < avgRevenue * 0.7) {
        alerts.push({
          id: 'low_sales_today',
          type: 'sales_performance',
          severity: 'warning',
          title: 'Ventas por debajo del promedio',
          message: `Las ventas de hoy ($${todayRevenue.toFixed(2)}) están ${Math.round(((avgRevenue - todayRevenue) / avgRevenue) * 100)}% por debajo del promedio`,
          data: { todayRevenue, avgRevenue, todayOrders, avgOrders },
          timestamp: new Date().toISOString()
        });
      }

      return alerts;

    } catch (error) {
      console.error('Error in getDashboardAlerts:', error);
      return [];
    }
  }

  // Obtener datos para gráficos avanzados
  async getAdvancedCharts(period = '7days') {
    try {
      let dateFilter = '';
      let groupBy = 'DATE(created_at)';
      
      switch (period) {
        case '24hours':
          dateFilter = "created_at >= NOW() - INTERVAL '24 hours'";
          groupBy = 'DATE_TRUNC(\'hour\', created_at)';
          break;
        case '7days':
          dateFilter = "created_at >= CURRENT_DATE - INTERVAL '7 days'";
          groupBy = 'DATE(created_at)';
          break;
        case '30days':
          dateFilter = "created_at >= CURRENT_DATE - INTERVAL '30 days'";
          groupBy = 'DATE(created_at)';
          break;
        case '90days':
          dateFilter = "created_at >= CURRENT_DATE - INTERVAL '90 days'";
          groupBy = 'DATE_TRUNC(\'week\', created_at)';
          break;
      }

      // Gráfico de ventas por período
      const salesChartQuery = `
        SELECT 
          ${groupBy} as period,
          SUM(total) as revenue,
          COUNT(*) as orders,
          AVG(total) as avg_order_value
        FROM pos_orders 
        WHERE ${dateFilter}
        GROUP BY ${groupBy}
        ORDER BY period
      `;

      // Gráfico de productos más vendidos
      const topProductsQuery = `
        SELECT 
          item_name,
          SUM(quantity) as total_sold,
          SUM(quantity * price) as revenue
        FROM pos_orders 
        WHERE ${dateFilter}
        GROUP BY item_name
        ORDER BY total_sold DESC
        LIMIT 10
      `;

      // Gráfico de categorías de inventario
      const categoryChartQuery = `
        SELECT 
          category,
          COUNT(*) as items,
          SUM(quantity * price) as value,
          SUM(CASE WHEN quantity <= min_stock THEN 1 ELSE 0 END) as low_stock_items
        FROM inventory
        GROUP BY category
        ORDER BY value DESC
      `;

      const [salesChart, topProducts, categoryChart] = await Promise.all([
        db.query(salesChartQuery),
        db.query(topProductsQuery),
        db.query(categoryChartQuery)
      ]);

      return {
        salesChart: {
          labels: salesChart.rows.map(row => row.period),
          revenue: salesChart.rows.map(row => parseFloat(row.revenue) || 0),
          orders: salesChart.rows.map(row => parseInt(row.orders) || 0),
          avgOrderValue: salesChart.rows.map(row => parseFloat(row.avg_order_value) || 0)
        },
        topProducts: topProducts.rows.map(row => ({
          ...row,
          total_sold: parseInt(row.total_sold) || 0,
          revenue: parseFloat(row.revenue) || 0
        })),
        categoryChart: categoryChart.rows.map(row => ({
          ...row,
          items: parseInt(row.items) || 0,
          value: parseFloat(row.value) || 0,
          low_stock_items: parseInt(row.low_stock_items) || 0
        })),
        period,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAdvancedCharts:', error);
      return {
        salesChart: { labels: [], revenue: [], orders: [], avgOrderValue: [] },
        topProducts: [],
        categoryChart: [],
        period,
        generatedAt: new Date().toISOString()
      };
    }
  }

  // Enviar notificación de métricas críticas
  async checkAndNotifyCriticalMetrics() {
    try {
      if (!this.notificationService) return;

      const alerts = await this.getDashboardAlerts();
      
      for (const alert of alerts) {
        if (alert.severity === 'critical') {
          await this.notificationService.broadcastNotification({
            type: 'critical_alert',
            title: alert.title,
            message: alert.message,
            data: alert.data,
            priority: 'high',
            action: alert.type === 'inventory_critical' ? 'inventory' : 'dashboard'
          });
        }
      }

    } catch (error) {
      console.error('Error in checkAndNotifyCriticalMetrics:', error);
    }
  }

  // Obtener resumen ejecutivo
  async getExecutiveSummary() {
    try {
      const kpis = await this.getAdvancedKPIs();
      const alerts = await this.getDashboardAlerts();
      const charts = await this.getAdvancedCharts('30days');

      const summary = {
        performance: {
          revenue: kpis.revenue,
          orders: kpis.orders,
          customers: kpis.customers
        },
        alerts: {
          total: alerts.length,
          critical: alerts.filter(a => a.severity === 'critical').length,
          warning: alerts.filter(a => a.severity === 'warning').length,
          items: alerts.slice(0, 3) // Top 3 alertas más importantes
        },
        trends: {
          salesTrend: this.calculateTrend(charts.salesChart.revenue),
          ordersTrend: this.calculateTrend(charts.salesChart.orders),
          topPerformingCategory: charts.categoryChart.length > 0 ? charts.categoryChart[0].category : 'N/A'
        },
        generatedAt: new Date().toISOString()
      };

      return summary;

    } catch (error) {
      console.error('Error in getExecutiveSummary:', error);
      return {
        performance: { revenue: {}, orders: {}, customers: {} },
        alerts: { total: 0, critical: 0, warning: 0, items: [] },
        trends: { salesTrend: 'stable', ordersTrend: 'stable', topPerformingCategory: 'N/A' },
        generatedAt: new Date().toISOString()
      };
    }
  }

  // Método auxiliar para calcular tendencia
  calculateTrend(dataArray) {
    if (dataArray.length < 2) return 'stable';
    
    const recent = dataArray.slice(-3); // Últimos 3 puntos
    const previous = dataArray.slice(-6, -3); // 3 puntos anteriores
    
    if (recent.length === 0 || previous.length === 0) return 'stable';
    
    const recentAvg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
    const previousAvg = previous.reduce((sum, val) => sum + val, 0) / previous.length;
    
    const changePercent = previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;
    
    if (changePercent > 10) return 'increasing';
    if (changePercent < -10) return 'decreasing';
    return 'stable';
  }

  // Limpiar todas las suscripciones (para cleanup)
  cleanup() {
    this.realTimeSubscribers.forEach((intervalId, clientId) => {
      clearInterval(intervalId);
      console.log(`🧹 Limpiado intervalo para cliente: ${clientId}`);
    });
    this.realTimeSubscribers.clear();
  }
}

// Singleton instance
const dashboardService = new DashboardService();

module.exports = DashboardService;