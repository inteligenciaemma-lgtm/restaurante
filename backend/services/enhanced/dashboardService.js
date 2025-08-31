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