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