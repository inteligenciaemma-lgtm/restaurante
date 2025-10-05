// backend/services/enhanced/inventoryServiceEnhanced.js
const db = require('../../config/database');
const { RESPONSES } = require('../../API_CONTRACTS');

class InventoryServiceEnhanced {
  constructor() {
    this.notificationService = null; // Se configurará desde el servidor principal
  }

  // Configurar servicio de notificaciones
  setNotificationService(notificationService) {
    this.notificationService = notificationService;
    console.log('🔗 NotificationService configurado en InventoryServiceEnhanced');
  }
  
  static async getAllWithAlerts() {
    try {
      const query = `
        SELECT 
          id, name, unit as category, current_stock as quantity, minimum_stock as minStock, 
          minimum_stock * 2 as maxStock, cost_per_unit as price, cost_per_unit as cost, supplier, 
          updated_at as lastUpdated,
          CASE 
            WHEN current_stock <= 0 THEN 'out'
            WHEN current_stock <= minimum_stock THEN 'critical' 
            WHEN current_stock <= (minimum_stock * 1.5) THEN 'low'
            ELSE 'ok'
          END as status
        FROM restaurant.ingredients 
        ORDER BY 
          CASE 
            WHEN current_stock <= 0 THEN 1
            WHEN current_stock <= minimum_stock THEN 2 
            WHEN current_stock <= (minimum_stock * 1.5) THEN 3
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
        FROM restaurant.orders 
        WHERE item_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `;
      
      const salesResult = await db.query(salesQuery, [itemId]);
      
      if (salesResult.rows.length === 0) {
        return { 
          daysUntilEmpty: 999, 
          suggestedOrder: 0,
          confidence: 0,
          trend: 'stable',
          seasonalFactor: 1.0
        };
      }
      
      // Calcular uso promedio diario y tendencia
      const dailyUsages = salesResult.rows.map(row => parseInt(row.daily_usage));
      const totalUsage = dailyUsages.reduce((sum, usage) => sum + usage, 0);
      const avgDailyUsage = totalUsage / dailyUsages.length;
      
      // Calcular tendencia (últimos 7 días vs anteriores)
      const recent7Days = dailyUsages.slice(0, 7);
      const previous7Days = dailyUsages.slice(7, 14);
      const recentAvg = recent7Days.reduce((sum, usage) => sum + usage, 0) / recent7Days.length;
      const previousAvg = previous7Days.reduce((sum, usage) => sum + usage, 0) / previous7Days.length;
      
      let trend = 'stable';
      if (recentAvg > previousAvg * 1.1) trend = 'increasing';
      else if (recentAvg < previousAvg * 0.9) trend = 'decreasing';
      
      // Obtener stock actual
      const stockQuery = 'SELECT current_stock as quantity, minimum_stock as min_stock FROM restaurant.ingredients WHERE id = $1';
      const stockResult = await db.query(stockQuery, [itemId]);
      const currentStock = stockResult.rows[0]?.quantity || 0;
      const minStock = stockResult.rows[0]?.min_stock || 0;
      
      // Calcular predicciones avanzadas
      const daysUntilEmpty = avgDailyUsage > 0 ? Math.floor(currentStock / avgDailyUsage) : 999;
      const suggestedOrder = Math.max(avgDailyUsage * 14, minStock * 2); // Stock para 2 semanas
      
      // Calcular confianza basada en la consistencia de datos
      const variance = dailyUsages.reduce((sum, usage) => sum + Math.pow(usage - avgDailyUsage, 2), 0) / dailyUsages.length;
      const stdDev = Math.sqrt(variance);
      const confidence = Math.max(0, Math.min(1, 1 - (stdDev / avgDailyUsage)));
      
      return {
        daysUntilEmpty,
        suggestedOrder,
        confidence: Math.round(confidence * 100) / 100,
        trend,
        seasonalFactor: 1.0 // Placeholder para futuras mejoras
      };
      
    } catch (error) {
      console.error('Error in predictStockNeeds:', error);
      return { daysUntilEmpty: 0, suggestedOrder: 0, confidence: 0, trend: 'stable', seasonalFactor: 1.0 };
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
        FROM restaurant.ingredients 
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
      
      // Notificar creación de nuevo item via WebSocket
      if (this.notificationService) {
        await this.notificationService.broadcastNotification({
          type: 'inventory_item_created',
          title: '📦 Nuevo Producto Agregado',
          message: `Producto "${itemData.name}" agregado al inventario`,
          data: result.rows[0]
        });
      }
      
      return result.rows[0];
      
    } catch (error) {
      console.error('Error in createItem:', error);
      throw error;
    }
  }

  // =====================================================
  // MÉTODOS AVANZADOS CON INTELIGENCIA ARTIFICIAL
  // =====================================================

  // Análisis de analytics por item
  static async getItemAnalytics(itemId) {
    try {
      const analyticsQuery = `
        SELECT 
          COUNT(*) as total_movements,
          AVG(quantity) as avg_daily_usage,
          MAX(created_at) as last_movement,
          SUM(CASE WHEN quantity > 0 THEN quantity * (SELECT price FROM inventory WHERE id = $1) ELSE 0 END) as revenue_generated
        FROM restaurant.orders 
        WHERE item_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
      `;
      
      const result = await db.query(analyticsQuery, [itemId]);
      const analytics = result.rows[0];
      
      // Calcular turnover rate (rotación de inventario)
      const inventoryQuery = 'SELECT quantity, cost FROM inventory WHERE id = $1';
      const inventoryResult = await db.query(inventoryQuery, [itemId]);
      const currentStock = inventoryResult.rows[0]?.quantity || 0;
      const cost = inventoryResult.rows[0]?.cost || 0;
      
      const totalCost = currentStock * cost;
      const turnoverRate = totalCost > 0 ? parseFloat(analytics.revenue_generated) / totalCost : 0;
      
      return {
        avgDailyUsage: parseFloat(analytics.avg_daily_usage) || 0,
        totalMovements: parseInt(analytics.total_movements) || 0,
        lastMovement: analytics.last_movement,
        turnoverRate: Math.round(turnoverRate * 100) / 100
      };
      
    } catch (error) {
      console.error('Error in getItemAnalytics:', error);
      return {
        avgDailyUsage: 0,
        totalMovements: 0,
        lastMovement: null,
        turnoverRate: 0
      };
    }
  }

  // Obtener categorías con estadísticas
  static async getCategories() {
    try {
      const query = `
        SELECT 
          category,
          COUNT(*) as items_count,
          SUM(quantity * price) as total_value,
          SUM(CASE WHEN quantity <= min_stock THEN 1 ELSE 0 END) as low_stock_items,
          AVG(quantity) as avg_stock_level
        FROM restaurant.ingredients 
        GROUP BY category
        ORDER BY total_value DESC
      `;
      
      const result = await db.query(query);
      return result.rows.map(row => ({
        ...row,
        total_value: parseFloat(row.total_value) || 0,
        avg_stock_level: Math.round(parseFloat(row.avg_stock_level) || 0)
      }));
      
    } catch (error) {
      console.error('Error in getCategories:', error);
      return [];
    }
  }

  // Obtener proveedores con estadísticas
  static async getSuppliers() {
    try {
      const query = `
        SELECT 
          supplier,
          COUNT(*) as items_supplied,
          SUM(quantity * cost) as total_investment,
          AVG(price - cost) as avg_margin,
          SUM(CASE WHEN quantity <= min_stock THEN 1 ELSE 0 END) as items_needing_reorder
        FROM restaurant.ingredients 
        WHERE supplier IS NOT NULL AND supplier != ''
        GROUP BY supplier
        ORDER BY total_investment DESC
      `;
      
      const result = await db.query(query);
      return result.rows.map(row => ({
        ...row,
        total_investment: parseFloat(row.total_investment) || 0,
        avg_margin: parseFloat(row.avg_margin) || 0
      }));
      
    } catch (error) {
      console.error('Error in getSuppliers:', error);
      return [];
    }
  }

  // Valoración total del inventario
  static async getInventoryValuation() {
    try {
      const query = `
        SELECT 
          SUM(quantity * cost) as total_cost,
          SUM(quantity * price) as total_retail_value,
          SUM(quantity * (price - cost)) as total_potential_profit,
          COUNT(*) as total_items,
          SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END) as out_of_stock_items,
          SUM(CASE WHEN quantity <= min_stock THEN 1 ELSE 0 END) as low_stock_items
        FROM restaurant.ingredients
      `;
      
      const result = await db.query(query);
      const valuation = result.rows[0];
      
      return {
        totalCost: parseFloat(valuation.total_cost) || 0,
        totalRetailValue: parseFloat(valuation.total_retail_value) || 0,
        totalPotentialProfit: parseFloat(valuation.total_potential_profit) || 0,
        totalItems: parseInt(valuation.total_items) || 0,
        outOfStockItems: parseInt(valuation.out_of_stock_items) || 0,
        lowStockItems: parseInt(valuation.low_stock_items) || 0,
        marginPercentage: valuation.total_retail_value > 0 ? 
          Math.round((parseFloat(valuation.total_potential_profit) / parseFloat(valuation.total_retail_value)) * 100) : 0
      };
      
    } catch (error) {
      console.error('Error in getInventoryValuation:', error);
      return {
        totalCost: 0,
        totalRetailValue: 0,
        totalPotentialProfit: 0,
        totalItems: 0,
        outOfStockItems: 0,
        lowStockItems: 0,
        marginPercentage: 0
      };
    }
  }

  // Registrar movimiento de inventario
  static async recordMovement(itemId, type, quantity, notes = '', userId = null) {
    try {
      // Insertar movimiento
      const movementQuery = `
        INSERT INTO inventory_movements (item_id, type, quantity, notes, user_id, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING *
      `;
      
      const movementResult = await db.query(movementQuery, [itemId, type, quantity, notes, userId]);
      
      // Actualizar stock si es necesario
      if (type === 'in' || type === 'out') {
        const adjustment = type === 'in' ? quantity : -quantity;
        const updateQuery = `
          UPDATE inventory 
          SET quantity = quantity + $1, updated_at = NOW()
          WHERE id = $2
          RETURNING *
        `;
        
        const updateResult = await db.query(updateQuery, [adjustment, itemId]);
        const updatedItem = updateResult.rows[0];
        
        // Notificar movimiento via WebSocket
        if (this.notificationService && updatedItem) {
          const alertType = this.getStockAlertType(updatedItem.quantity, updatedItem.min_stock);
          
          if (alertType !== 'ok') {
            await this.notificationService.broadcastNotification({
              type: 'inventory_movement',
              title: '📦 Movimiento de Inventario',
              message: `${updatedItem.name}: ${alertType === 'low' ? 'Stock bajo' : alertType === 'critical' ? 'Stock crítico' : 'Sin stock'}`,
              data: {
                itemId: updatedItem.id,
                itemName: updatedItem.name,
                quantity: updatedItem.quantity,
                minStock: updatedItem.min_stock,
                alertType
              },
              priority: alertType === 'critical' || alertType === 'out' ? 'high' : 'normal'
            });
          }
        }
      }
      
      return movementResult.rows[0];
      
    } catch (error) {
      console.error('Error in recordMovement:', error);
      throw error;
    }
  }

  // Obtener movimientos recientes
  static async getRecentMovements(limit = 20) {
    try {
      const query = `
        SELECT 
          im.*,
          i.name as item_name,
          i.category
        FROM restaurant.ingredients_movements im
        JOIN inventory i ON im.item_id = i.id
        ORDER BY im.created_at DESC
        LIMIT $1
      `;
      
      const result = await db.query(query, [limit]);
      return result.rows;
      
    } catch (error) {
      console.error('Error in getRecentMovements:', error);
      return [];
    }
  }

  // Método auxiliar para determinar tipo de alerta
  static getStockAlertType(quantity, minStock) {
    if (quantity <= 0) return 'out';
    if (quantity <= minStock) return 'critical';
    if (quantity <= minStock * 1.5) return 'low';
    return 'ok';
  }

  // Generar reporte de inventario avanzado
  static async generateAdvancedReport() {
    try {
      const valuation = await this.getInventoryValuation();
      const categories = await this.getCategories();
      const suppliers = await this.getSuppliers();
      const recentMovements = await this.getRecentMovements(10);
      const alerts = await this.getInventoryAlerts();
      
      return {
        summary: valuation,
        categories,
        suppliers,
        recentMovements,
        alerts,
        generatedAt: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('Error in generateAdvancedReport:', error);
      throw error;
    }
  }
}

module.exports = InventoryServiceEnhanced;