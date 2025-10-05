// backend/services/enhanced/advancedReportsService.js
const db = require('../../config/database');
const cache = require('../../utils/cache');

class AdvancedReportsService {
  
  // Reporte financiero completo
  static async getFinancialReport(clientId, startDate, endDate) {
    const cacheKey = `financial_report_${clientId}_${startDate}_${endDate}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Ventas totales
        const salesQuery = `
          SELECT 
            COUNT(*) as total_orders,
            SUM(total_amount) as total_revenue,
            SUM(subtotal) as subtotal,
            SUM(tax_amount) as total_tax,
            AVG(total_amount) as avg_order_value,
            MIN(total_amount) as min_order,
            MAX(total_amount) as max_order
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND created_at BETWEEN $2 AND $3
            AND status = 'paid'
        `;
        
        // Costos (productos vendidos)
        const costsQuery = `
          SELECT 
            SUM(oi.quantity * oi.unit_cost) as total_costs
          FROM restaurant.order_items oi
          JOIN restaurant.orders o ON oi.order_id = o.id
          WHERE o.client_id = $1 
            AND o.created_at BETWEEN $2 AND $3
            AND o.status = 'paid'
        `;
        
        // Ventas por día
        const dailySalesQuery = `
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as orders_count,
            SUM(total_amount) as daily_revenue,
            AVG(total_amount) as avg_ticket
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND created_at BETWEEN $2 AND $3
            AND status = 'paid'
          GROUP BY DATE(created_at)
          ORDER BY date
        `;
        
        // Top productos por revenue
        const topProductsQuery = `
          SELECT 
            p.name,
            p.emoji,
            SUM(oi.quantity) as units_sold,
            SUM(oi.total_price) as revenue,
            SUM(oi.quantity * oi.unit_cost) as costs,
            SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost) as profit
          FROM restaurant.order_items oi
          JOIN restaurant.orders o ON oi.order_id = o.id
          JOIN restaurant.products p ON oi.product_id = p.id
          WHERE o.client_id = $1 
            AND o.created_at BETWEEN $2 AND $3
            AND o.status = 'paid'
          GROUP BY p.id, p.name, p.emoji
          ORDER BY revenue DESC
          LIMIT 10
        `;
        
        // Métodos de pago
        const paymentMethodsQuery = `
          SELECT 
            payment_method,
            COUNT(*) as transactions,
            SUM(total_amount) as amount
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND created_at BETWEEN $2 AND $3
            AND status = 'paid'
          GROUP BY payment_method
          ORDER BY amount DESC
        `;
        
        const [sales, costs, dailySales, topProducts, paymentMethods] = await Promise.all([
          db.query(salesQuery, [clientId, startDate, endDate]),
          db.query(costsQuery, [clientId, startDate, endDate]),
          db.query(dailySalesQuery, [clientId, startDate, endDate]),
          db.query(topProductsQuery, [clientId, startDate, endDate]),
          db.query(paymentMethodsQuery, [clientId, startDate, endDate])
        ]);
        
        const totalRevenue = parseFloat(sales.rows[0]?.total_revenue || 0);
        const totalCosts = parseFloat(costs.rows[0]?.total_costs || 0);
        const grossProfit = totalRevenue - totalCosts;
        const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
        
        return {
          period: { startDate, endDate },
          summary: {
            totalOrders: parseInt(sales.rows[0]?.total_orders || 0),
            totalRevenue,
            totalCosts,
            grossProfit,
            profitMargin: Math.round(profitMargin * 100) / 100,
            averageOrderValue: parseFloat(sales.rows[0]?.avg_order_value || 0),
            totalTax: parseFloat(sales.rows[0]?.total_tax || 0)
          },
          dailySales: dailySales.rows,
          topProducts: topProducts.rows,
          paymentMethods: paymentMethods.rows,
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in getFinancialReport:', error);
        throw error;
      }
    }, 1800); // Cache por 30 minutos
  }
  
  // Reporte de inventario avanzado
  static async getInventoryReport(clientId) {
    const cacheKey = `inventory_report_${clientId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Inventario actual con valores (usando ingredients como inventario)
        const inventoryQuery = `
          SELECT 
            i.name,
            i.unit as category,
            i.current_stock as quantity,
            i.minimum_stock as min_stock,
            i.minimum_stock * 3 as max_stock,
            i.cost_per_unit * 1.3 as price,
            i.cost_per_unit as cost,
            i.current_stock * (i.cost_per_unit * 1.3) as inventory_value,
            i.current_stock * i.cost_per_unit as inventory_cost,
            CASE 
              WHEN i.current_stock <= 0 THEN 'out_of_stock'
              WHEN i.current_stock <= i.minimum_stock THEN 'critical'
              WHEN i.current_stock <= (i.minimum_stock * 1.5) THEN 'low'
              ELSE 'normal'
            END as status
          FROM restaurant.ingredients i
          WHERE i.client_id = $1 AND i.is_active = true
          ORDER BY i.unit, i.name
        `;
        
        // Resumen por categorías
        const categoryQuery = `
          SELECT 
            unit as category,
            COUNT(*) as items_count,
            SUM(current_stock) as total_quantity,
            SUM(current_stock * cost_per_unit * 1.3) as category_value,
            SUM(current_stock * cost_per_unit) as category_cost,
            COUNT(CASE WHEN current_stock <= minimum_stock THEN 1 END) as low_stock_items
          FROM restaurant.ingredients 
          WHERE client_id = $1 AND is_active = true
          GROUP BY unit
          ORDER BY category_value DESC
        `;
        
        // Items más vendidos (últimos 30 días) - usando ingredients
        const topSellingQuery = `
          SELECT 
            i.name,
            i.unit as category,
            COALESCE(SUM(r.quantity_needed * oi.quantity), 0) as units_used,
            COALESCE(SUM(oi.total_price * 0.1), 0) as revenue,
            i.current_stock as current_stock
          FROM restaurant.ingredients i
          LEFT JOIN restaurant.recipes r ON i.id = r.ingredient_id
          LEFT JOIN restaurant.order_items oi ON r.product_id = oi.product_id
          LEFT JOIN restaurant.orders o ON oi.order_id = o.id
          WHERE i.client_id = $1 AND i.is_active = true
            AND (o.created_at >= NOW() - INTERVAL '30 days' OR o.created_at IS NULL)
            AND (o.status = 'paid' OR o.status IS NULL)
          GROUP BY i.id, i.name, i.unit, i.current_stock
          ORDER BY units_used DESC NULLS LAST
          LIMIT 15
        `;
        
        // Alertas de stock
        const alertsQuery = `
          SELECT 
            name,
            unit as category,
            current_stock as quantity,
            minimum_stock as min_stock,
            CASE 
              WHEN current_stock <= 0 THEN 'Sin stock'
              WHEN current_stock <= minimum_stock THEN 'Stock crítico'
              ELSE 'Stock bajo'
            END as alert_level
          FROM restaurant.ingredients 
          WHERE client_id = $1 AND is_active = true AND current_stock <= (minimum_stock * 1.5)
          ORDER BY current_stock ASC
        `;
        
        const [inventory, categories, topSelling, alerts] = await Promise.all([
          db.query(inventoryQuery, [clientId]),
          db.query(categoryQuery, [clientId]),
          db.query(topSellingQuery, [clientId]),
          db.query(alertsQuery, [clientId])
        ]);
        
        // Calcular totales
        const totalValue = inventory.rows.reduce((sum, item) => sum + parseFloat(item.inventory_value || 0), 0);
        const totalCost = inventory.rows.reduce((sum, item) => sum + parseFloat(item.inventory_cost || 0), 0);
        const totalItems = inventory.rows.length;
        const lowStockCount = inventory.rows.filter(item => ['critical', 'low'].includes(item.status)).length;
        
        return {
          summary: {
            totalItems,
            totalValue: Math.round(totalValue * 100) / 100,
            totalCost: Math.round(totalCost * 100) / 100,
            lowStockCount,
            alertsCount: alerts.rows.length
          },
          inventory: inventory.rows,
          categories: categories.rows,
          topSelling: topSelling.rows,
          alerts: alerts.rows,
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in getInventoryReport:', error);
        throw error;
      }
    }, 900); // Cache por 15 minutos
  }
  
  // Reporte de desempeño de productos
  static async getProductPerformanceReport(clientId, days = 30) {
    const cacheKey = `product_performance_${clientId}_${days}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        const performanceQuery = `
          SELECT 
            p.name,
            p.emoji,
            p.category_id,
            c.name as category_name,
            SUM(oi.quantity) as total_sold,
            SUM(oi.total_price) as total_revenue,
            SUM(oi.quantity * oi.unit_cost) as total_costs,
            SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost) as profit,
            AVG(oi.unit_price) as avg_price,
            COUNT(DISTINCT o.id) as orders_count,
            ROUND(SUM(oi.quantity)::numeric / COUNT(DISTINCT DATE(o.created_at)), 2) as avg_daily_sales,
            ROUND((SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost)) / SUM(oi.total_price) * 100, 2) as profit_margin
          FROM restaurant.products p
          LEFT JOIN restaurant.order_items oi ON p.id = oi.product_id
          LEFT JOIN restaurant.orders o ON oi.order_id = o.id
          LEFT JOIN restaurant.categories c ON p.category_id = c.id
          WHERE p.client_id = $1 
            AND (o.created_at >= NOW() - INTERVAL '${days} days' OR o.created_at IS NULL)
            AND (o.status = 'paid' OR o.status IS NULL)
          GROUP BY p.id, p.name, p.emoji, p.category_id, c.name
          ORDER BY total_revenue DESC NULLS LAST
        `;
        
        // Productos sin ventas
        const noSalesQuery = `
          SELECT 
            p.name,
            p.emoji,
            c.name as category_name,
            p.price,
            p.created_at
          FROM restaurant.products p
          LEFT JOIN restaurant.categories c ON p.category_id = c.id
          LEFT JOIN restaurant.order_items oi ON p.id = oi.product_id
          WHERE p.client_id = $1 AND oi.id IS NULL
          ORDER BY p.created_at DESC
        `;
        
        const [performance, noSales] = await Promise.all([
          db.query(performanceQuery, [clientId]),
          db.query(noSalesQuery, [clientId])
        ]);
        
        // Clasificar productos
        const topPerformers = performance.rows
          .filter(p => p.total_sold > 0)
          .slice(0, 10);
          
        const lowPerformers = performance.rows
          .filter(p => p.total_sold > 0 && p.avg_daily_sales < 1)
          .slice(-10);
        
        return {
          period: `${days} días`,
          topPerformers,
          lowPerformers,
          noSalesProducts: noSales.rows,
          allProducts: performance.rows,
          summary: {
            totalProductsTracked: performance.rows.length,
            productsWithSales: performance.rows.filter(p => p.total_sold > 0).length,
            productsWithoutSales: noSales.rows.length
          },
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in getProductPerformanceReport:', error);
        throw error;
      }
    }, 1200); // Cache por 20 minutos
  }
  
  // Reporte de análisis de clientes
  static async getCustomerAnalysisReport(clientId) {
    const cacheKey = `customer_analysis_${clientId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Análisis por tipos de orden
        const orderTypesQuery = `
          SELECT 
            order_type,
            COUNT(*) as orders_count,
            SUM(total_amount) as total_revenue,
            AVG(total_amount) as avg_order_value
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND created_at >= NOW() - INTERVAL '30 days'
            AND status = 'paid'
          GROUP BY order_type
          ORDER BY total_revenue DESC
        `;
        
        // Análisis por franjas horarias
        const hourlyQuery = `
          SELECT 
            EXTRACT(hour FROM created_at) as hour,
            COUNT(*) as orders_count,
            SUM(total_amount) as revenue
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND created_at >= NOW() - INTERVAL '30 days'
            AND status = 'paid'
          GROUP BY EXTRACT(hour FROM created_at)
          ORDER BY hour
        `;
        
        // Análisis por días de la semana
        const weeklyQuery = `
          SELECT 
            EXTRACT(dow FROM created_at) as day_of_week,
            CASE EXTRACT(dow FROM created_at)
              WHEN 0 THEN 'Domingo'
              WHEN 1 THEN 'Lunes'
              WHEN 2 THEN 'Martes'
              WHEN 3 THEN 'Miércoles'
              WHEN 4 THEN 'Jueves'
              WHEN 5 THEN 'Viernes'
              WHEN 6 THEN 'Sábado'
            END as day_name,
            COUNT(*) as orders_count,
            SUM(total_amount) as revenue,
            AVG(total_amount) as avg_order_value
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND created_at >= NOW() - INTERVAL '30 days'
            AND status = 'paid'
          GROUP BY EXTRACT(dow FROM created_at)
          ORDER BY day_of_week
        `;
        
        const [orderTypes, hourly, weekly] = await Promise.all([
          db.query(orderTypesQuery, [clientId]),
          db.query(hourlyQuery, [clientId]),
          db.query(weeklyQuery, [clientId])
        ]);
        
        // Encontrar pico de ventas
        const peakHour = hourly.rows.reduce((max, current) => 
          current.revenue > max.revenue ? current : max, 
          { hour: 0, revenue: 0 }
        );
        
        const bestDay = weekly.rows.reduce((max, current) => 
          current.revenue > max.revenue ? current : max, 
          { day_name: 'N/A', revenue: 0 }
        );
        
        return {
          orderTypes: orderTypes.rows,
          hourlyAnalysis: hourly.rows,
          weeklyAnalysis: weekly.rows,
          insights: {
            peakHour: `${peakHour.hour}:00 - ${peakHour.hour + 1}:00`,
            bestDay: bestDay.day_name,
            peakHourRevenue: parseFloat(peakHour.revenue || 0),
            bestDayRevenue: parseFloat(bestDay.revenue || 0)
          },
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in getCustomerAnalysisReport:', error);
        throw error;
      }
    }, 1800); // Cache por 30 minutos
  }
  
  // Exportar reporte a CSV
  static async exportToCSV(reportData, reportType) {
    try {
      let csv = '';
      
      switch (reportType) {
        case 'financial':
          csv = this.generateFinancialCSV(reportData);
          break;
        case 'inventory':
          csv = this.generateInventoryCSV(reportData);
          break;
        case 'products':
          csv = this.generateProductsCSV(reportData);
          break;
        default:
          throw new Error('Tipo de reporte no soportado para exportación');
      }
      
      return csv;
    } catch (error) {
      console.error('Error exporting to CSV:', error);
      throw error;
    }
  }
  
  // Generar CSV financiero
  static generateFinancialCSV(data) {
    let csv = 'Fecha,Órdenes,Ingresos,Ticket Promedio\n';
    
    data.dailySales.forEach(day => {
      csv += `${day.date},${day.orders_count},${day.daily_revenue},${day.avg_ticket}\n`;
    });
    
    return csv;
  }
  
  // Generar CSV inventario
  static generateInventoryCSV(data) {
    let csv = 'Nombre,Categoría,Stock Actual,Stock Mínimo,Valor,Estado\n';
    
    data.inventory.forEach(item => {
      csv += `${item.name},${item.category},${item.quantity},${item.min_stock},${item.inventory_value},${item.status}\n`;
    });
    
    return csv;
  }
  
  // Generar CSV productos
  static generateProductsCSV(data) {
    let csv = 'Nombre,Categoría,Vendidos,Ingresos,Margen,Promedio Diario\n';
    
    data.allProducts.forEach(product => {
      csv += `${product.name},${product.category_name},${product.total_sold || 0},${product.total_revenue || 0},${product.profit_margin || 0},${product.avg_daily_sales || 0}\n`;
    });
    
    return csv;
  }
}

module.exports = AdvancedReportsService;