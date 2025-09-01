// backend/services/enhanced/predictionService.js
const db = require('../../config/database');
const cache = require('../../utils/cache');

class PredictionService {
  
  // Predicción de demanda de productos
  static async predictProductDemand(clientId, productId, days = 7) {
    const cacheKey = `product_demand_${clientId}_${productId}_${days}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Obtener historial de ventas del producto
        const salesHistoryQuery = `
          SELECT 
            DATE(o.created_at) as date,
            SUM(oi.quantity) as daily_quantity,
            COUNT(DISTINCT o.id) as orders_count,
            AVG(oi.unit_price) as avg_price
          FROM restaurant.order_items oi
          JOIN restaurant.orders o ON oi.order_id = o.id
          WHERE o.client_id = $1 
            AND oi.product_id = $2
            AND o.status = 'paid'
            AND o.created_at >= NOW() - INTERVAL '90 days'
          GROUP BY DATE(o.created_at)
          ORDER BY date
        `;
        
        // Obtener información del producto
        const productQuery = `
          SELECT name, emoji, price, cost
          FROM restaurant.products 
          WHERE id = $1 AND client_id = $2
        `;
        
        // Obtener patrones por día de la semana
        const weeklyPatternQuery = `
          SELECT 
            EXTRACT(dow FROM o.created_at) as day_of_week,
            CASE EXTRACT(dow FROM o.created_at)
              WHEN 0 THEN 'Domingo'
              WHEN 1 THEN 'Lunes'
              WHEN 2 THEN 'Martes'
              WHEN 3 THEN 'Miércoles'
              WHEN 4 THEN 'Jueves'
              WHEN 5 THEN 'Viernes'
              WHEN 6 THEN 'Sábado'
            END as day_name,
            AVG(oi.quantity) as avg_quantity,
            COUNT(*) as data_points
          FROM restaurant.order_items oi
          JOIN restaurant.orders o ON oi.order_id = o.id
          WHERE o.client_id = $1 
            AND oi.product_id = $2
            AND o.status = 'paid'
            AND o.created_at >= NOW() - INTERVAL '60 days'
          GROUP BY EXTRACT(dow FROM o.created_at)
          ORDER BY day_of_week
        `;
        
        const [salesHistory, productInfo, weeklyPattern] = await Promise.all([
          db.query(salesHistoryQuery, [clientId, productId]),
          db.query(productQuery, [productId, clientId]),
          db.query(weeklyPatternQuery, [clientId, productId])
        ]);
        
        if (productInfo.rows.length === 0) {
          throw new Error('Producto no encontrado');
        }
        
        const product = productInfo.rows[0];
        const salesData = salesHistory.rows;
        const weeklyData = weeklyPattern.rows;
        
        // Calcular tendencias y predicciones
        const predictions = this.calculatePredictions(salesData, weeklyData, days);
        
        return {
          product: {
            id: productId,
            name: product.name,
            emoji: product.emoji,
            price: parseFloat(product.price),
            cost: parseFloat(product.cost)
          },
          historicalData: salesData,
          weeklyPatterns: weeklyData,
          predictions: predictions,
          insights: this.generateInsights(salesData, weeklyData, predictions),
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in predictProductDemand:', error);
        throw error;
      }
    }, 3600); // Cache por 1 hora
  }
  
  // Predicción de inventario
  static async predictInventoryNeeds(clientId, itemId) {
    const cacheKey = `inventory_prediction_${clientId}_${itemId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Obtener información del item de inventario
        const itemQuery = `
          SELECT name, category, quantity, min_stock, max_stock, updated_at
          FROM inventory 
          WHERE id = $1 AND client_id = $2
        `;
        
        // Obtener historial de uso/consumo
        const usageQuery = `
          SELECT 
            DATE(created_at) as date,
            SUM(quantity_used) as daily_usage
          FROM inventory_movements 
          WHERE item_id = $1 
            AND movement_type = 'out'
            AND created_at >= NOW() - INTERVAL '60 days'
          GROUP BY DATE(created_at)
          ORDER BY date
        `;
        
        const [itemInfo, usageHistory] = await Promise.all([
          db.query(itemQuery, [itemId, clientId]),
          db.query(usageQuery, [itemId])
        ]);
        
        if (itemInfo.rows.length === 0) {
          throw new Error('Item de inventario no encontrado');
        }
        
        const item = itemInfo.rows[0];
        const usage = usageHistory.rows;
        
        // Calcular predicciones de inventario
        const predictions = this.calculateInventoryPredictions(item, usage);
        
        return {
          item: {
            id: itemId,
            name: item.name,
            category: item.category,
            currentStock: parseInt(item.quantity),
            minStock: parseInt(item.min_stock),
            maxStock: parseInt(item.max_stock)
          },
          usageHistory: usage,
          predictions: predictions,
          recommendations: this.generateInventoryRecommendations(item, predictions),
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in predictInventoryNeeds:', error);
        throw error;
      }
    }, 1800); // Cache por 30 minutos
  }
  
  // Predicción de ventas generales
  static async predictSales(clientId, days = 7) {
    const cacheKey = `sales_prediction_${clientId}_${days}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      try {
        // Obtener historial de ventas
        const salesHistoryQuery = `
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as orders_count,
            SUM(total_amount) as daily_revenue,
            AVG(total_amount) as avg_order_value
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND status = 'paid'
            AND created_at >= NOW() - INTERVAL '90 days'
          GROUP BY DATE(created_at)
          ORDER BY date
        `;
        
        // Patrones por día de la semana para ventas
        const weeklyRevenueQuery = `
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
            AVG(total_amount) as avg_revenue,
            COUNT(*) as orders_count
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND status = 'paid'
            AND created_at >= NOW() - INTERVAL '60 days'
          GROUP BY EXTRACT(dow FROM created_at), day_name
          ORDER BY day_of_week
        `;
        
        // Tendencias mensuales
        const monthlyTrendsQuery = `
          SELECT 
            DATE_TRUNC('month', created_at) as month,
            SUM(total_amount) as monthly_revenue,
            COUNT(*) as monthly_orders,
            AVG(total_amount) as avg_order_value
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND status = 'paid'
            AND created_at >= NOW() - INTERVAL '6 months'
          GROUP BY DATE_TRUNC('month', created_at)
          ORDER BY month
        `;
        
        const [salesHistory, weeklyRevenue, monthlyTrends] = await Promise.all([
          db.query(salesHistoryQuery, [clientId]),
          db.query(weeklyRevenueQuery, [clientId]),
          db.query(monthlyTrendsQuery, [clientId])
        ]);
        
        // Calcular predicciones de ventas
        const predictions = this.calculateSalesPredictions(
          salesHistory.rows, 
          weeklyRevenue.rows, 
          monthlyTrends.rows, 
          days
        );
        
        return {
          historicalData: salesHistory.rows,
          weeklyPatterns: weeklyRevenue.rows,
          monthlyTrends: monthlyTrends.rows,
          predictions: predictions,
          insights: this.generateSalesInsights(salesHistory.rows, predictions),
          generatedAt: new Date().toISOString()
        };
        
      } catch (error) {
        console.error('Error in predictSales:', error);
        throw error;
      }
    }, 3600); // Cache por 1 hora
  }
  
  // Calcular predicciones de productos
  static calculatePredictions(salesData, weeklyData, days) {
    if (salesData.length === 0) {
      return {
        nextDays: [],
        summary: { totalPredicted: 0, averageDaily: 0, confidence: 'low' }
      };
    }
    
    // Calcular promedio móvil simple
    const recentData = salesData.slice(-14); // Últimas 2 semanas
    const averageDaily = recentData.reduce((sum, day) => sum + parseInt(day.daily_quantity), 0) / recentData.length;
    
    // Crear mapeo de patrones semanales
    const weeklyMap = {};
    weeklyData.forEach(pattern => {
      weeklyMap[pattern.day_of_week] = parseFloat(pattern.avg_quantity);
    });
    
    const predictions = [];
    const startDate = new Date();
    let totalPredicted = 0;
    
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i + 1);
      
      const dayOfWeek = date.getDay();
      const weeklyAverage = weeklyMap[dayOfWeek] || averageDaily;
      
      // Aplicar ajuste basado en tendencia
      const trendFactor = this.calculateTrendFactor(salesData);
      const predictedQuantity = Math.round(weeklyAverage * trendFactor);
      
      predictions.push({
        date: date.toISOString().split('T')[0],
        predictedQuantity: Math.max(0, predictedQuantity),
        confidence: this.calculateConfidence(salesData.length, weeklyData.length)
      });
      
      totalPredicted += predictedQuantity;
    }
    
    return {
      nextDays: predictions,
      summary: {
        totalPredicted: Math.max(0, totalPredicted),
        averageDaily: Math.round(totalPredicted / days),
        confidence: this.calculateConfidence(salesData.length, weeklyData.length)
      }
    };
  }
  
  // Calcular predicciones de inventario
  static calculateInventoryPredictions(item, usageHistory) {
    const currentStock = parseInt(item.quantity);
    const minStock = parseInt(item.min_stock);
    
    if (usageHistory.length === 0) {
      return {
        daysUntilEmpty: 999,
        daysUntilMinStock: 999,
        recommendedOrderQuantity: minStock * 2,
        recommendedOrderDate: null
      };
    }
    
    // Calcular uso promedio diario
    const totalUsage = usageHistory.reduce((sum, day) => sum + parseFloat(day.daily_usage), 0);
    const avgDailyUsage = totalUsage / usageHistory.length;
    
    if (avgDailyUsage <= 0) {
      return {
        daysUntilEmpty: 999,
        daysUntilMinStock: 999,
        recommendedOrderQuantity: minStock,
        recommendedOrderDate: null
      };
    }
    
    const daysUntilEmpty = Math.floor(currentStock / avgDailyUsage);
    const daysUntilMinStock = Math.floor((currentStock - minStock) / avgDailyUsage);
    
    // Recomendar cantidad de pedido (2 semanas de stock)
    const recommendedOrderQuantity = Math.ceil(avgDailyUsage * 14);
    
    // Fecha recomendada de pedido (cuando llegue al stock mínimo)
    const orderDate = new Date();
    orderDate.setDate(orderDate.getDate() + Math.max(0, daysUntilMinStock - 3)); // 3 días antes
    
    return {
      daysUntilEmpty: Math.max(0, daysUntilEmpty),
      daysUntilMinStock: Math.max(0, daysUntilMinStock),
      recommendedOrderQuantity,
      recommendedOrderDate: orderDate.toISOString().split('T')[0],
      urgencyLevel: daysUntilMinStock <= 3 ? 'high' : daysUntilMinStock <= 7 ? 'medium' : 'low'
    };
  }
  
  // Calcular predicciones de ventas
  static calculateSalesPredictions(salesHistory, weeklyPatterns, monthlyTrends, days) {
    if (salesHistory.length === 0) {
      return {
        nextDays: [],
        summary: { totalPredictedRevenue: 0, averageDailyRevenue: 0, confidence: 'low' }
      };
    }
    
    // Calcular tendencia general
    const recentSales = salesHistory.slice(-30); // Último mes
    const avgDailyRevenue = recentSales.reduce((sum, day) => sum + parseFloat(day.daily_revenue), 0) / recentSales.length;
    
    // Crear mapeo de patrones semanales
    const weeklyRevenueMap = {};
    weeklyPatterns.forEach(pattern => {
      weeklyRevenueMap[pattern.day_of_week] = parseFloat(pattern.avg_revenue);
    });
    
    const predictions = [];
    const startDate = new Date();
    let totalPredictedRevenue = 0;
    
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i + 1);
      
      const dayOfWeek = date.getDay();
      const weeklyAvg = weeklyRevenueMap[dayOfWeek] || avgDailyRevenue;
      
      // Aplicar factor de tendencia
      const trendFactor = this.calculateTrendFactor(salesHistory);
      const predictedRevenue = weeklyAvg * trendFactor;
      
      predictions.push({
        date: date.toISOString().split('T')[0],
        dayName: this.getDayName(dayOfWeek),
        predictedRevenue: Math.round(predictedRevenue * 100) / 100,
        confidence: this.calculateConfidence(salesHistory.length, weeklyPatterns.length)
      });
      
      totalPredictedRevenue += predictedRevenue;
    }
    
    return {
      nextDays: predictions,
      summary: {
        totalPredictedRevenue: Math.round(totalPredictedRevenue * 100) / 100,
        averageDailyRevenue: Math.round((totalPredictedRevenue / days) * 100) / 100,
        confidence: this.calculateConfidence(salesHistory.length, weeklyPatterns.length)
      }
    };
  }
  
  // Calcular factor de tendencia
  static calculateTrendFactor(data) {
    if (data.length < 7) return 1.0;
    
    const recent = data.slice(-7);
    const previous = data.slice(-14, -7);
    
    if (previous.length === 0) return 1.0;
    
    const recentAvg = recent.reduce((sum, item) => 
      sum + parseFloat(item.daily_revenue || item.daily_quantity || 0), 0) / recent.length;
    const previousAvg = previous.reduce((sum, item) => 
      sum + parseFloat(item.daily_revenue || item.daily_quantity || 0), 0) / previous.length;
    
    if (previousAvg === 0) return 1.0;
    
    const trendFactor = recentAvg / previousAvg;
    // Limitar el factor de tendencia para evitar predicciones extremas
    return Math.max(0.5, Math.min(2.0, trendFactor));
  }
  
  // Calcular nivel de confianza
  static calculateConfidence(dataPoints, patternPoints) {
    if (dataPoints >= 60 && patternPoints >= 7) return 'high';
    if (dataPoints >= 30 && patternPoints >= 5) return 'medium';
    return 'low';
  }
  
  // Generar insights de productos
  static generateInsights(salesData, weeklyData, predictions) {
    const insights = [];
    
    if (predictions.summary.totalPredicted > 0) {
      insights.push(`Se estima vender ${predictions.summary.totalPredicted} unidades en los próximos ${predictions.nextDays.length} días`);
    }
    
    if (weeklyData.length > 0) {
      const bestDay = weeklyData.reduce((max, current) => 
        parseFloat(current.avg_quantity) > parseFloat(max.avg_quantity) ? current : max
      );
      insights.push(`Mejor día de venta: ${bestDay.day_name} (${Math.round(bestDay.avg_quantity)} unidades promedio)`);
    }
    
    return insights;
  }
  
  // Generar recomendaciones de inventario
  static generateInventoryRecommendations(item, predictions) {
    const recommendations = [];
    
    if (predictions.urgencyLevel === 'high') {
      recommendations.push({
        type: 'urgent',
        message: `¡Acción requerida! Stock crítico para ${item.name}. Realizar pedido inmediatamente.`,
        action: 'order_now'
      });
    } else if (predictions.urgencyLevel === 'medium') {
      recommendations.push({
        type: 'warning',
        message: `Stock bajo para ${item.name}. Considerar realizar pedido pronto.`,
        action: 'plan_order'
      });
    }
    
    if (predictions.recommendedOrderDate) {
      recommendations.push({
        type: 'info',
        message: `Fecha recomendada para próximo pedido: ${predictions.recommendedOrderDate}`,
        action: 'schedule_order'
      });
    }
    
    return recommendations;
  }
  
  // Generar insights de ventas
  static generateSalesInsights(salesHistory, predictions) {
    const insights = [];
    
    if (predictions.summary.totalPredictedRevenue > 0) {
      insights.push(`Ingresos estimados: $${predictions.summary.totalPredictedRevenue.toLocaleString()} en los próximos ${predictions.nextDays.length} días`);
    }
    
    // Detectar tendencia
    if (salesHistory.length >= 14) {
      const recent = salesHistory.slice(-7);
      const previous = salesHistory.slice(-14, -7);
      
      const recentAvg = recent.reduce((sum, day) => sum + parseFloat(day.daily_revenue), 0) / recent.length;
      const previousAvg = previous.reduce((sum, day) => sum + parseFloat(day.daily_revenue), 0) / previous.length;
      
      const change = ((recentAvg - previousAvg) / previousAvg) * 100;
      
      if (change > 5) {
        insights.push(`Tendencia positiva: Ventas han aumentado ${Math.round(change)}% en la última semana`);
      } else if (change < -5) {
        insights.push(`Tendencia negativa: Ventas han disminuido ${Math.round(Math.abs(change))}% en la última semana`);
      }
    }
    
    return insights;
  }
  
  // Obtener nombre del día
  static getDayName(dayOfWeek) {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return days[dayOfWeek];
  }
  // ========== ALGORITMOS DE MACHINE LEARNING AVANZADOS ==========
  
  // Algoritmo de regresión lineal mejorado con R²
  static advancedLinearRegression(data) {
    if (data.length < 2) return { slope: 0, intercept: 0, r2: 0, confidence: 'low' };
    
    const n = data.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0, sumYY = 0;
    
    data.forEach((point, index) => {
      const x = index;
      const y = typeof point === 'object' ? point.value || point.daily_quantity || 0 : point;
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
      sumYY += y * y;
    });
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calcular R² (coeficiente de determinación)
    const meanY = sumY / n;
    let ssRes = 0, ssTot = 0;
    data.forEach((point, index) => {
      const y = typeof point === 'object' ? point.value || point.daily_quantity || 0 : point;
      const predicted = slope * index + intercept;
      ssRes += Math.pow(y - predicted, 2);
      ssTot += Math.pow(y - meanY, 2);
    });
    const r2 = ssTot === 0 ? 1 : Math.max(0, 1 - (ssRes / ssTot));
    
    return { 
      slope, 
      intercept, 
      r2,
      confidence: r2 > 0.8 ? 'high' : r2 > 0.6 ? 'medium' : 'low'
    };
  }

  // Suavizado exponencial doble (Holt)
  static holtExponentialSmoothing(data, alpha = 0.3, beta = 0.1) {
    if (data.length < 3) return [];
    
    const values = data.map(d => typeof d === 'object' ? d.value || d.daily_quantity || 0 : d);
    const smoothed = [];
    const trend = [];
    
    // Inicialización
    smoothed[0] = values[0];
    trend[0] = values[1] - values[0];
    
    // Calcular valores suavizados
    for (let i = 1; i < values.length; i++) {
      smoothed[i] = alpha * values[i] + (1 - alpha) * (smoothed[i-1] + trend[i-1]);
      trend[i] = beta * (smoothed[i] - smoothed[i-1]) + (1 - beta) * trend[i-1];
    }
    
    return { smoothed, trend };
  }

  // Media móvil adaptativa
  static adaptiveMovingAverage(data, fastPeriod = 3, slowPeriod = 10) {
    if (data.length < slowPeriod) return data.map(d => typeof d === 'object' ? d.value || d.daily_quantity || 0 : d);
    
    const values = data.map(d => typeof d === 'object' ? d.value || d.daily_quantity || 0 : d);
    const result = [];
    
    for (let i = 0; i < values.length; i++) {
      if (i < slowPeriod - 1) {
        result.push(values[i]);
        continue;
      }
      
      // Calcular volatilidad para determinar el período
      const recentValues = values.slice(Math.max(0, i - slowPeriod + 1), i + 1);
      const mean = recentValues.reduce((a, b) => a + b, 0) / recentValues.length;
      const variance = recentValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / recentValues.length;
      const volatility = Math.sqrt(variance) / mean;
      
      // Ajustar período basado en volatilidad
      const period = volatility > 0.3 ? fastPeriod : slowPeriod;
      const periodValues = values.slice(Math.max(0, i - period + 1), i + 1);
      const adaptiveMA = periodValues.reduce((a, b) => a + b, 0) / periodValues.length;
      
      result.push(adaptiveMA);
    }
    
    return result;
  }

  // Detectar anomalías usando desviación estándar
  static detectAnomalies(data, threshold = 2) {
    if (data.length < 7) return [];
    
    const values = data.map(d => typeof d === 'object' ? d.value || d.daily_quantity || 0 : d);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    
    const anomalies = [];
    values.forEach((value, index) => {
      const zScore = Math.abs((value - mean) / stdDev);
      if (zScore > threshold) {
        anomalies.push({
          index,
          value,
          zScore,
          type: value > mean ? 'spike' : 'drop',
          severity: zScore > 3 ? 'high' : 'medium'
        });
      }
    });
    
    return anomalies;
  }

  // Predicción usando ensemble de múltiples modelos
  static ensembleForecast(data, daysAhead = 7) {
    if (data.length < 7) {
      const lastValue = data.length > 0 ? 
        (typeof data[data.length - 1] === 'object' ? data[data.length - 1].value || 0 : data[data.length - 1]) : 0;
      return Array(daysAhead).fill(lastValue);
    }
    
    // Aplicar diferentes modelos
    const linearModel = this.advancedLinearRegression(data);
    const holtModel = this.holtExponentialSmoothing(data);
    const adaptiveMA = this.adaptiveMovingAverage(data);
    
    const predictions = [];
    
    for (let i = 1; i <= daysAhead; i++) {
      const nextIndex = data.length + i - 1;
      
      // Predicción lineal
      let linearPred = Math.max(0, linearModel.slope * nextIndex + linearModel.intercept);
      
      // Predicción Holt
      let holtPred = 0;
      if (holtModel.smoothed && holtModel.trend && holtModel.smoothed.length > 0) {
        const lastSmoothed = holtModel.smoothed[holtModel.smoothed.length - 1];
        const lastTrend = holtModel.trend[holtModel.trend.length - 1];
        holtPred = Math.max(0, lastSmoothed + i * lastTrend);
      }
      
      // Predicción por media móvil adaptativa
      let maPred = adaptiveMA.length > 0 ? adaptiveMA[adaptiveMA.length - 1] : 0;
      
      // Pesos dinámicos basados en la calidad del modelo
      const weights = {
        linear: linearModel.r2,
        holt: 0.7,
        ma: 0.5
      };
      
      const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
      
      if (totalWeight > 0) {
        const ensemblePred = (
          linearPred * weights.linear +
          holtPred * weights.holt +
          maPred * weights.ma
        ) / totalWeight;
        
        predictions.push(Math.max(0, Math.round(ensemblePred * 100) / 100));
      } else {
        predictions.push(0);
      }
    }
    
    return predictions;
  }

  // Análisis de estacionalidad avanzado
  static advancedSeasonalityAnalysis(data) {
    if (data.length < 28) return { seasonal: false, confidence: 'low' };
    
    const values = data.map(d => typeof d === 'object' ? d.value || d.daily_quantity || 0 : d);
    
    // Análisis de patrones semanales
    const weeklyPatterns = [];
    for (let day = 0; day < 7; day++) {
      const dayValues = [];
      for (let i = day; i < values.length; i += 7) {
        dayValues.push(values[i]);
      }
      if (dayValues.length > 1) {
        const avg = dayValues.reduce((a, b) => a + b, 0) / dayValues.length;
        const variance = dayValues.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / dayValues.length;
        weeklyPatterns.push({ day, avg, variance, count: dayValues.length });
      }
    }
    
    // Calcular índice de estacionalidad
    const overallMean = values.reduce((a, b) => a + b, 0) / values.length;
    let seasonalityScore = 0;
    weeklyPatterns.forEach(pattern => {
      seasonalityScore += Math.abs(pattern.avg - overallMean) / overallMean;
    });
    seasonalityScore /= weeklyPatterns.length;
    
    return {
      seasonal: seasonalityScore > 0.15,
      seasonalityScore,
      weeklyPatterns,
      confidence: weeklyPatterns.length >= 7 ? 'high' : 'medium'
    };
  }

  // Optimización automática de parámetros
  static optimizeParameters(data, targetDays = 7) {
    const bestParams = {
      alpha: 0.3,
      beta: 0.1,
      period: 7,
      score: Infinity
    };
    
    // Probar diferentes combinaciones de parámetros
    for (let alpha = 0.1; alpha <= 0.9; alpha += 0.1) {
      for (let beta = 0.05; beta <= 0.3; beta += 0.05) {
        try {
          const model = this.holtExponentialSmoothing(data, alpha, beta);
          if (model.smoothed && model.smoothed.length > 0) {
            // Calcular error cuadrático medio
            let mse = 0;
            const values = data.map(d => typeof d === 'object' ? d.value || d.daily_quantity || 0 : d);
            for (let i = 1; i < Math.min(values.length, model.smoothed.length); i++) {
              mse += Math.pow(values[i] - model.smoothed[i], 2);
            }
            mse /= Math.min(values.length - 1, model.smoothed.length - 1);
            
            if (mse < bestParams.score) {
              bestParams.alpha = alpha;
              bestParams.beta = beta;
              bestParams.score = mse;
            }
          }
        } catch (error) {
          continue;
        }
      }
    }
    
    return bestParams;
  }
}

module.exports = PredictionService;