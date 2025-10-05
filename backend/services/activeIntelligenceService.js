// backend/services/activeIntelligenceService.js
const { query } = require('../config/database');

/**
 * INTELIGENCIA ACTIVA - Servicios que se ejecutan en tiempo real
 * 
 * Implementa la lógica de "Inteligencia Activa" del PDF técnico:
 * funciones que se ejecutan instantáneamente en respuesta a acciones del usuario.
 */

/**
 * Módulo 1: POS - Sugerencias de Upselling en Tiempo Real
 * Se dispara cuando se añade un producto a una orden
 */
class UpsellService {
  /**
   * Obtiene sugerencias de productos complementarios al añadir un item
   * @param {string} clientId - ID del cliente/restaurante
   * @param {string} productId - ID del producto recién añadido
   * @param {Array<string>} currentItemIds - IDs de productos ya en la orden
   * @returns {Array<object>} Lista de productos sugeridos
   */
  static async getSuggestions(clientId, productId, currentItemIds = []) {
    try {
      console.log(`🤖 [INTELIGENCIA ACTIVA] Generando sugerencias de upselling para producto ${productId}`);
      
      // 1. Buscar reglas de upselling predefinidas
      const predefinedRules = await query(`
        SELECT 
          ur.suggested_product_id,
          ur.rule_type,
          ur.confidence_score,
          ur.message,
          p.name,
          p.price,
          p.emoji,
          p.description
        FROM restaurant.upsell_rules ur
        JOIN restaurant.products p ON ur.suggested_product_id = p.id
        WHERE ur.client_id = $1 
          AND ur.trigger_product_id = $2
          AND ur.is_active = true
          AND p.is_available = true
          AND p.is_active = true
        ORDER BY ur.confidence_score DESC
        LIMIT 3
      `, [clientId, productId]);
      
      const suggestions = [];
      
      // Agregar sugerencias de reglas predefinidas
      for (const rule of predefinedRules.rows) {
        // No sugerir productos que ya están en la orden
        if (!currentItemIds.includes(rule.suggested_product_id)) {
          suggestions.push({
            productId: rule.suggested_product_id,
            name: rule.name,
            price: parseFloat(rule.price),
            emoji: rule.emoji,
            description: rule.description,
            suggestionReason: rule.message || this.getDefaultMessage(rule.rule_type),
            confidence: parseFloat(rule.confidence_score),
            source: 'predefined_rule',
            type: rule.rule_type
          });
        }
      }
      
      // 2. Si no hay suficientes sugerencias, usar análisis histórico
      if (suggestions.length < 2) {
        const historicalSuggestions = await this.getHistoricalBasedSuggestions(
          clientId, 
          productId, 
          currentItemIds
        );
        suggestions.push(...historicalSuggestions);
      }
      
      // 3. Limitar a máximo 3 sugerencias y ordenar por confianza
      const finalSuggestions = suggestions
        .slice(0, 3)
        .sort((a, b) => b.confidence - a.confidence);
      
      console.log(`✅ Generadas ${finalSuggestions.length} sugerencias de upselling`);
      return finalSuggestions;
      
    } catch (error) {
      console.error('❌ Error generando sugerencias de upselling:', error);
      return [];
    }
  }
  
  /**
   * Genera sugerencias basadas en patrones históricos de compra
   */
  static async getHistoricalBasedSuggestions(clientId, productId, currentItemIds) {
    try {
      // Buscar productos que frecuentemente se compran junto al producto trigger
      const historicalData = await query(`
        SELECT 
          p2.id as suggested_product_id,
          p2.name,
          p2.price,
          p2.emoji,
          p2.description,
          COUNT(*) as frequency,
          COUNT(*) * 100.0 / total_orders.count as confidence_percentage
        FROM restaurant.order_items oi1
        JOIN restaurant.order_items oi2 ON oi1.order_id = oi2.order_id AND oi1.product_id != oi2.product_id
        JOIN restaurant.products p2 ON oi2.product_id = p2.id
        JOIN restaurant.orders o ON oi1.order_id = o.id
        CROSS JOIN (
          SELECT COUNT(DISTINCT order_id) as count
          FROM restaurant.order_items oi_total
          JOIN restaurant.orders o_total ON oi_total.order_id = o_total.id
          WHERE oi_total.product_id = $2 
            AND o_total.client_id = $1
            AND o_total.status = 'paid'
            AND o_total.created_at >= NOW() - INTERVAL '3 months'
        ) as total_orders
        WHERE oi1.product_id = $2
          AND o.client_id = $1
          AND o.status = 'paid'
          AND o.created_at >= NOW() - INTERVAL '3 months'
          AND p2.is_available = true
          AND p2.is_active = true
        GROUP BY p2.id, p2.name, p2.price, p2.emoji, p2.description, total_orders.count
        HAVING COUNT(*) >= 2  -- Al menos 2 veces comprados juntos
        ORDER BY frequency DESC, confidence_percentage DESC
        LIMIT 5
      `, [clientId, productId]);
      
      const suggestions = [];
      
      for (const item of historicalData.rows) {
        if (!currentItemIds.includes(item.suggested_product_id)) {
          const confidence = Math.min(parseFloat(item.confidence_percentage) / 100, 0.90);
          
          suggestions.push({
            productId: item.suggested_product_id,
            name: item.name,
            price: parseFloat(item.price),
            emoji: item.emoji,
            description: item.description,
            suggestionReason: `Los clientes suelen pedir esto juntos (${item.frequency} veces)`,
            confidence: confidence,
            source: 'historical_analysis',
            type: 'frequent_combo'
          });
        }
      }
      
      return suggestions;
      
    } catch (error) {
      console.error('❌ Error en análisis histórico:', error);
      return [];
    }
  }
  
  /**
   * Genera mensajes por defecto según el tipo de regla
   */
  static getDefaultMessage(ruleType) {
    const messages = {
      'complement': '¿Te gustaría agregarlo como acompañamiento?',
      'upgrade': '¿Prefieres la versión premium?',
      'combo': '¡Combínalo y ahorra!',
      'frequent_combo': 'Otros clientes también pidieron esto'
    };
    
    return messages[ruleType] || '¿Te interesa este producto?';
  }
}

/**
 * Módulo 6: Gestión de Mesas - Cálculo de Tiempo de Espera en Tiempo Real
 */
class WaitTimeService {
  /**
   * Calcula el tiempo de espera estimado para una mesa
   * @param {string} clientId - ID del cliente/restaurante
   * @param {integer} partySize - Número de personas
   * @param {string} timeOfDay - Hora actual (opcional, usa la actual si no se proporciona)
   * @returns {object} Estimación de tiempo de espera
   */
  static async calculateWaitTime(clientId, partySize, timeOfDay = null) {
    try {
      console.log(`🤖 [INTELIGENCIA ACTIVA] Calculando tiempo de espera para ${partySize} personas`);
      
      const currentTime = timeOfDay || new Date();
      const dayOfWeek = currentTime.getDay();
      const hourOfDay = currentTime.getHours();
      
      // 1. Obtener mesas disponibles para el tamaño de grupo
      const availableTables = await query(`
        SELECT COUNT(*) as available_count
        FROM restaurant.tables
        WHERE client_id = $1 
          AND status = 'available'
          AND capacity >= $2
          AND is_active = true
      `, [clientId, partySize]);
      
      // Si hay mesas disponibles, no hay tiempo de espera
      if (parseInt(availableTables.rows[0].available_count) > 0) {
        return {
          estimatedWaitMinutes: 0,
          confidence: 1.0,
          availableTables: parseInt(availableTables.rows[0].available_count),
          message: '¡Mesa disponible inmediatamente!'
        };
      }
      
      // 2. Obtener tiempo promedio de ocupación para este tipo de mesa
      const historicalData = await query(`
        SELECT 
          AVG(wte.avg_occupation_time) as avg_time,
          COUNT(*) as data_points
        FROM restaurant.wait_time_estimates wte
        WHERE wte.client_id = $1
          AND wte.table_capacity >= $2
          AND wte.day_of_week = $3
          AND wte.hour_of_day BETWEEN $4 - 1 AND $4 + 1
      `, [clientId, partySize, dayOfWeek, hourOfDay]);
      
      let avgOccupationTime = 60; // Default: 60 minutos
      let confidence = 0.5;
      
      if (historicalData.rows.length > 0 && historicalData.rows[0].avg_time) {
        avgOccupationTime = parseInt(historicalData.rows[0].avg_time);
        const dataPoints = parseInt(historicalData.rows[0].data_points);
        confidence = Math.min(dataPoints / 10, 0.9); // Más datos = más confianza
      }
      
      // 3. Contar cuántas mesas están ocupadas actualmente
      const occupiedTables = await query(`
        SELECT 
          COUNT(*) as occupied_count,
          AVG(EXTRACT(EPOCH FROM (NOW() - t.last_occupied_at))/60) as avg_occupied_minutes
        FROM restaurant.tables t
        WHERE t.client_id = $1 
          AND t.status = 'occupied'
          AND t.capacity >= $2
          AND t.is_active = true
      `, [clientId, partySize]);
      
      const occupiedCount = parseInt(occupiedTables.rows[0].occupied_count) || 0;
      const avgOccupiedMinutes = parseFloat(occupiedTables.rows[0].avg_occupied_minutes) || 0;
      
      // 4. Calcular tiempo de espera estimado
      let estimatedWait = 0;
      
      if (occupiedCount > 0) {
        // Tiempo restante estimado = tiempo promedio de ocupación - tiempo ya ocupado
        const remainingTime = Math.max(avgOccupationTime - avgOccupiedMinutes, 15);
        estimatedWait = Math.round(remainingTime);
        
        // Ajustar por hora pico
        if (hourOfDay >= 12 && hourOfDay <= 14 || hourOfDay >= 19 && hourOfDay <= 21) {
          estimatedWait = Math.round(estimatedWait * 1.2); // +20% en horas pico
          confidence *= 0.8;
        }
      }
      
      // 5. Generar mensaje apropiado
      let message;
      if (estimatedWait <= 10) {
        message = 'Mesa disponible muy pronto';
      } else if (estimatedWait <= 30) {
        message = 'Tiempo de espera moderado';
      } else {
        message = 'Mayor tiempo de espera esperado';
      }
      
      console.log(`✅ Tiempo de espera calculado: ${estimatedWait} minutos`);
      
      return {
        estimatedWaitMinutes: estimatedWait,
        confidence: Math.round(confidence * 100) / 100,
        availableTables: 0,
        occupiedTables: occupiedCount,
        message: message,
        factors: {
          avgOccupationTime,
          avgOccupiedMinutes: Math.round(avgOccupiedMinutes),
          isPeakHour: (hourOfDay >= 12 && hourOfDay <= 14 || hourOfDay >= 19 && hourOfDay <= 21)
        }
      };
      
    } catch (error) {
      console.error('❌ Error calculando tiempo de espera:', error);
      return {
        estimatedWaitMinutes: 30, // Fallback conservador
        confidence: 0.1,
        availableTables: 0,
        message: 'Estimación no disponible',
        error: true
      };
    }
  }
  
  /**
   * Actualiza los tiempos promedio de ocupación cuando una mesa se libera
   */
  static async updateOccupationTime(clientId, tableId, occupationMinutes) {
    try {
      const currentTime = new Date();
      const dayOfWeek = currentTime.getDay();
      const hourOfDay = currentTime.getHours();
      
      // Obtener información de la mesa
      const tableInfo = await query(`
        SELECT capacity FROM restaurant.tables 
        WHERE id = $1 AND client_id = $2
      `, [tableId, clientId]);
      
      if (tableInfo.rows.length === 0) return;
      
      const capacity = parseInt(tableInfo.rows[0].capacity);
      
      // Actualizar o insertar estimación de tiempo
      await query(`
        INSERT INTO restaurant.wait_time_estimates (
          client_id, table_capacity, avg_occupation_time, day_of_week, hour_of_day
        ) VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (client_id, table_capacity, day_of_week, hour_of_day)
        DO UPDATE SET 
          avg_occupation_time = (wait_time_estimates.avg_occupation_time + EXCLUDED.avg_occupation_time) / 2,
          last_updated = NOW()
      `, [clientId, capacity, occupationMinutes, dayOfWeek, hourOfDay]);
      
      console.log(`📊 Actualizado tiempo de ocupación: ${occupationMinutes}min para mesa capacidad ${capacity}`);
      
    } catch (error) {
      console.error('❌ Error actualizando tiempo de ocupación:', error);
    }
  }
}

/**
 * Módulo 8: Auditoría - Detección de Fraude en Tiempo Real
 */
class FraudDetectionService {
  /**
   * Analiza una acción sensible en busca de patrones sospechosos
   * @param {string} clientId - ID del cliente/restaurante
   * @param {string} userId - ID del usuario que realiza la acción
   * @param {string} actionType - Tipo de acción ('SALE_CANCELLED', 'DISCOUNT_APPLIED', etc.)
   * @param {object} actionDetails - Detalles de la acción
   * @returns {object} Resultado del análisis de fraude
   */
  static async analyzeAction(clientId, userId, actionType, actionDetails) {
    try {
      console.log(`🤖 [INTELIGENCIA ACTIVA] Analizando acción ${actionType} de usuario ${userId}`);
      
      const alerts = [];
      const riskScore = { total: 0, factors: [] };
      
      // 1. Análisis por tipo de acción
      switch (actionType) {
        case 'SALE_CANCELLED':
          await this.analyzeCancellations(clientId, userId, actionDetails, alerts, riskScore);
          break;
          
        case 'DISCOUNT_APPLIED':
          await this.analyzeDiscounts(clientId, userId, actionDetails, alerts, riskScore);
          break;
          
        case 'REFUND_PROCESSED':
          await this.analyzeRefunds(clientId, userId, actionDetails, alerts, riskScore);
          break;
          
        case 'PAYMENT_VOID':
          await this.analyzeVoids(clientId, userId, actionDetails, alerts, riskScore);
          break;
      }
      
      // 2. Análisis de patrones temporales
      await this.analyzeTemporalPatterns(clientId, userId, actionType, alerts, riskScore);
      
      // 3. Determinar severidad del riesgo
      let severity = 'low';
      if (riskScore.total >= 80) severity = 'critical';
      else if (riskScore.total >= 60) severity = 'high';
      else if (riskScore.total >= 40) severity = 'medium';
      
      // 4. Crear alertas críticas si es necesario
      if (severity === 'critical' || severity === 'high') {
        await this.createFraudAlert(clientId, userId, actionType, alerts, severity, riskScore);
      }
      
      console.log(`✅ Análisis de fraude completado - Riesgo: ${severity} (${riskScore.total})`);
      
      return {
        riskScore: riskScore.total,
        severity,
        alerts: alerts.length,
        requiresReview: severity === 'critical' || severity === 'high',
        factors: riskScore.factors
      };
      
    } catch (error) {
      console.error('❌ Error en análisis de fraude:', error);
      return { riskScore: 0, severity: 'unknown', alerts: 0, error: true };
    }
  }
  
  /**
   * Analiza patrones sospechosos en cancelaciones
   */
  static async analyzeCancellations(clientId, userId, actionDetails, alerts, riskScore) {
    // Contar cancelaciones del usuario en la última hora
    const recentCancellations = await query(`
      SELECT COUNT(*) as count
      FROM restaurant.audit_logs
      WHERE client_id = $1 
        AND user_id = $2
        AND action_type = 'SALE_CANCELLED'
        AND created_at >= NOW() - INTERVAL '1 hour'
    `, [clientId, userId]);
    
    const cancellationsCount = parseInt(recentCancellations.rows[0].count);
    
    if (cancellationsCount >= 5) {
      alerts.push(`Usuario canceló ${cancellationsCount} ventas en la última hora`);
      riskScore.total += 30;
      riskScore.factors.push(`excessive_cancellations: ${cancellationsCount}`);
    } else if (cancellationsCount >= 3) {
      alerts.push(`Usuario canceló ${cancellationsCount} ventas en la última hora`);
      riskScore.total += 15;
      riskScore.factors.push(`multiple_cancellations: ${cancellationsCount}`);
    }
    
    // Verificar cancelaciones de montos altos
    if (actionDetails.amount && parseFloat(actionDetails.amount) > 100000) {
      alerts.push(`Cancelación de venta de alto monto: $${actionDetails.amount}`);
      riskScore.total += 20;
      riskScore.factors.push(`high_amount_cancellation: ${actionDetails.amount}`);
    }
  }
  
  /**
   * Analiza patrones sospechosos en descuentos
   */
  static async analyzeDiscounts(clientId, userId, actionDetails, alerts, riskScore) {
    const discountPercent = parseFloat(actionDetails.discountPercent) || 0;
    
    // Descuentos excesivos
    if (discountPercent >= 50) {
      alerts.push(`Descuento excesivo aplicado: ${discountPercent}%`);
      riskScore.total += 25;
      riskScore.factors.push(`excessive_discount: ${discountPercent}%`);
    }
    
    // Frecuencia de descuentos
    const recentDiscounts = await query(`
      SELECT COUNT(*) as count, AVG(CAST(new_values->>'discountPercent' AS DECIMAL)) as avg_discount
      FROM restaurant.audit_logs
      WHERE client_id = $1 
        AND user_id = $2
        AND action_type = 'DISCOUNT_APPLIED'
        AND created_at >= NOW() - INTERVAL '4 hours'
    `, [clientId, userId]);
    
    const discountsCount = parseInt(recentDiscounts.rows[0].count);
    if (discountsCount >= 10) {
      alerts.push(`Usuario aplicó ${discountsCount} descuentos en 4 horas`);
      riskScore.total += 20;
      riskScore.factors.push(`frequent_discounts: ${discountsCount}`);
    }
  }
  
  /**
   * Analiza patrones temporales sospechosos
   */
  static async analyzeTemporalPatterns(clientId, userId, actionType, alerts, riskScore) {
    const currentHour = new Date().getHours();
    
    // Actividad fuera de horario normal (después de las 11 PM o antes de las 6 AM)
    if (currentHour >= 23 || currentHour <= 5) {
      alerts.push(`Actividad sensible fuera de horario normal: ${currentHour}:00`);
      riskScore.total += 15;
      riskScore.factors.push(`off_hours_activity: ${currentHour}:00`);
    }
    
    // Múltiples acciones sensibles en poco tiempo
    const recentActions = await query(`
      SELECT COUNT(*) as count
      FROM restaurant.audit_logs
      WHERE client_id = $1 
        AND user_id = $2
        AND action_type IN ('SALE_CANCELLED', 'DISCOUNT_APPLIED', 'REFUND_PROCESSED', 'PAYMENT_VOID')
        AND created_at >= NOW() - INTERVAL '30 minutes'
    `, [clientId, userId]);
    
    const actionsCount = parseInt(recentActions.rows[0].count);
    if (actionsCount >= 8) {
      alerts.push(`${actionsCount} acciones sensibles en 30 minutos`);
      riskScore.total += 25;
      riskScore.factors.push(`rapid_fire_actions: ${actionsCount}`);
    }
  }
  
  /**
   * Crea una alerta de fraude en la base de datos
   */
  static async createFraudAlert(clientId, userId, actionType, alerts, severity, riskScore) {
    const description = alerts.join('; ');
    const evidence = {
      riskScore: riskScore.total,
      factors: riskScore.factors,
      triggeredBy: actionType,
      timestamp: new Date().toISOString()
    };
    
    await query(`
      INSERT INTO restaurant.fraud_alerts (
        client_id, user_id, alert_type, description, severity, evidence
      ) VALUES ($1, $2, $3, $4, $5, $6)
    `, [clientId, userId, actionType, description, severity, JSON.stringify(evidence)]);
    
    // TODO: Enviar notificación inmediata al administrador
    console.log(`🚨 ALERTA DE FRAUDE CREADA - Severidad: ${severity} - Usuario: ${userId}`);
  }
}

/**
 * Módulo 3: Inventario - Descuento Automático de Stock
 */
class InventoryService {
  /**
   * Descuenta ingredientes automáticamente al cerrar una orden
   * @param {string} clientId - ID del cliente/restaurante
   * @param {string} orderId - ID de la orden que se está cerrando
   * @returns {object} Resultado del descuento de inventario
   */
  static async deductIngredientsForOrder(clientId, orderId) {
    try {
      console.log(`🤖 [INTELIGENCIA ACTIVA] Descontando ingredientes para orden ${orderId}`);
      
      // Obtener todos los items de la orden con sus recetas
      const orderItems = await query(`
        SELECT 
          oi.product_id,
          oi.quantity as order_quantity,
          p.name as product_name,
          rc.ingredient_id,
          rc.quantity_needed,
          i.name as ingredient_name,
          i.current_stock,
          i.unit
        FROM restaurant.order_items oi
        JOIN restaurant.products p ON oi.product_id = p.id
        JOIN restaurant.recipe_components rc ON p.id = rc.product_id
        JOIN restaurant.ingredients i ON rc.ingredient_id = i.id
        WHERE oi.order_id = $1 AND oi.client_id = $2
        ORDER BY oi.product_id, rc.ingredient_id
      `, [orderId, clientId]);
      
      const deductions = [];
      const insufficientStock = [];
      
      // Agrupar por ingrediente para calcular el total a descontar
      const ingredientTotals = new Map();
      
      for (const item of orderItems.rows) {
        const ingredientId = item.ingredient_id;
        const totalNeeded = parseFloat(item.quantity_needed) * parseInt(item.order_quantity);
        
        if (ingredientTotals.has(ingredientId)) {
          ingredientTotals.get(ingredientId).totalNeeded += totalNeeded;
        } else {
          ingredientTotals.set(ingredientId, {
            ingredientId,
            name: item.ingredient_name,
            unit: item.unit,
            currentStock: parseFloat(item.current_stock),
            totalNeeded,
            products: []
          });
        }
        
        // Agregar producto que usa este ingrediente
        const ingredient = ingredientTotals.get(ingredientId);
        const existingProduct = ingredient.products.find(p => p.productId === item.product_id);
        if (existingProduct) {
          existingProduct.quantity += parseInt(item.order_quantity);
        } else {
          ingredient.products.push({
            productId: item.product_id,
            productName: item.product_name,
            quantity: parseInt(item.order_quantity)
          });
        }
      }
      
      // Verificar stock suficiente antes de descontar
      for (const [ingredientId, ingredient] of ingredientTotals) {
        if (ingredient.currentStock < ingredient.totalNeeded) {
          insufficientStock.push({
            ingredientId,
            name: ingredient.name,
            needed: ingredient.totalNeeded,
            available: ingredient.currentStock,
            shortage: ingredient.totalNeeded - ingredient.currentStock,
            unit: ingredient.unit,
            affectedProducts: ingredient.products
          });
        }
      }
      
      // Si hay stock insuficiente, retornar error detallado
      if (insufficientStock.length > 0) {
        console.log(`❌ Stock insuficiente para ${insufficientStock.length} ingredientes`);
        return {
          success: false,
          error: 'insufficient_stock',
          details: insufficientStock,
          message: `Stock insuficiente para ${insufficientStock.length} ingrediente(s)`
        };
      }
      
      // Proceder con los descuentos
      for (const [ingredientId, ingredient] of ingredientTotals) {
        const newStock = ingredient.currentStock - ingredient.totalNeeded;
        
        await query(`
          UPDATE restaurant.ingredients 
          SET current_stock = $1, updated_at = NOW()
          WHERE id = $2 AND client_id = $3
        `, [newStock, ingredientId, clientId]);
        
        deductions.push({
          ingredientId,
          name: ingredient.name,
          previousStock: ingredient.currentStock,
          deducted: ingredient.totalNeeded,
          newStock,
          unit: ingredient.unit,
          usedByProducts: ingredient.products
        });
        
        // Verificar si el stock está por debajo del mínimo
        const minStockCheck = await query(`
          SELECT minimum_stock FROM restaurant.ingredients 
          WHERE id = $1 AND client_id = $2
        `, [ingredientId, clientId]);
        
        if (minStockCheck.rows.length > 0) {
          const minimumStock = parseFloat(minStockCheck.rows[0].minimum_stock);
          if (newStock <= minimumStock) {
            console.log(`⚠️ Ingrediente ${ingredient.name} por debajo del stock mínimo`);
            // Aquí se podría disparar una notificación o crear una alerta
          }
        }
      }
      
      console.log(`✅ Inventario actualizado: ${deductions.length} ingredientes descontados`);
      
      return {
        success: true,
        deductions,
        totalIngredientsAffected: deductions.length,
        lowStockWarnings: deductions.filter(d => d.newStock <= 10) // Ejemplo de umbral
      };
      
    } catch (error) {
      console.error('❌ Error descontando ingredientes:', error);
      return {
        success: false,
        error: 'system_error',
        message: 'Error interno al actualizar inventario',
        details: error.message
      };
    }
  }
}

module.exports = {
  UpsellService,
  WaitTimeService,
  FraudDetectionService,
  InventoryService
};