// backend/routes/api/analytics.js - Endpoints de Analytics Avanzados
const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const cache = require('../../utils/cache');
const PredictionService = require('../../services/enhanced/predictionService');

// GET /api/analytics/business-intelligence/:clientId - Inteligencia de negocios completa
router.get('/business-intelligence/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 30 } = req.query;
    
    const cacheKey = `bi_analytics_${clientId}_${days}`;
    
    const analytics = await cache.getOrSet(cacheKey, async () => {
      // Métricas de ventas avanzadas
      const salesMetricsQuery = `
        SELECT 
          COUNT(*) as total_transactions,
          SUM(total_amount) as total_revenue,
          AVG(total_amount) as avg_transaction_value,
          PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY total_amount) as median_transaction,
          STDDEV(total_amount) as revenue_volatility,
          COUNT(DISTINCT DATE(created_at)) as active_days,
          COUNT(DISTINCT table_id) as unique_tables_used,
          MIN(total_amount) as min_transaction,
          MAX(total_amount) as max_transaction
        FROM restaurant.orders 
        WHERE client_id = $1 
          AND status = 'paid'
          AND created_at >= NOW() - INTERVAL '${days} days'
      `;
      
      // Análisis de productos más granular
      const productAnalyticsQuery = `
        SELECT 
          p.name as product_name,
          p.emoji,
          p.category_id,
          c.name as category_name,
          SUM(oi.quantity) as units_sold,
          SUM(oi.total_price) as total_revenue,
          AVG(oi.unit_price) as avg_price,
          SUM(oi.quantity * oi.unit_cost) as total_cost,
          SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost) as profit,
          ROUND(((SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost)) / SUM(oi.total_price)) * 100, 2) as profit_margin,
          COUNT(DISTINCT o.id) as order_frequency,
          COUNT(DISTINCT DATE(o.created_at)) as days_sold
        FROM restaurant.order_items oi
        JOIN restaurant.orders o ON oi.order_id = o.id
        JOIN restaurant.products p ON oi.product_id = p.id
        LEFT JOIN restaurant.categories c ON p.category_id = c.id
        WHERE o.client_id = $1 
          AND o.status = 'paid'
          AND o.created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY p.id, p.name, p.emoji, p.category_id, c.name
        ORDER BY total_revenue DESC
      `;
      
      // Análisis temporal de patrones
      const temporalAnalyticsQuery = `
        SELECT 
          EXTRACT(hour FROM created_at) as hour,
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
          COUNT(*) as transaction_count,
          SUM(total_amount) as hour_revenue,
          AVG(total_amount) as avg_transaction_hour
        FROM restaurant.orders 
        WHERE client_id = $1 
          AND status = 'paid'
          AND created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY EXTRACT(hour FROM created_at), EXTRACT(dow FROM created_at), day_name
        ORDER BY day_of_week, hour
      `;
      
      // Análisis de rentabilidad por mesa
      const tableAnalyticsQuery = `
        SELECT 
          t.table_number,
          t.capacity,
          COUNT(o.id) as orders_count,
          SUM(o.total_amount) as table_revenue,
          AVG(o.total_amount) as avg_order_value,
          ROUND(SUM(o.total_amount) / t.capacity, 2) as revenue_per_seat,
          ROUND(COUNT(o.id)::numeric / ${days}, 2) as avg_orders_per_day
        FROM restaurant.tables t
        LEFT JOIN restaurant.orders o ON t.id = o.table_id 
          AND o.status = 'paid'
          AND o.created_at >= NOW() - INTERVAL '${days} days'
        WHERE t.client_id = $1 AND t.is_active = true
        GROUP BY t.id, t.table_number, t.capacity
        ORDER BY table_revenue DESC NULLS LAST
      `;
      
      const [salesMetrics, productAnalytics, temporalAnalytics, tableAnalytics] = await Promise.all([
        db.query(salesMetricsQuery, [clientId]),
        db.query(productAnalyticsQuery, [clientId]),
        db.query(temporalAnalyticsQuery, [clientId]),
        db.query(tableAnalyticsQuery, [clientId])
      ]);
      
      return {
        period: `${days} días`,
        salesMetrics: salesMetrics.rows[0],
        productPerformance: productAnalytics.rows,
        temporalPatterns: temporalAnalytics.rows,
        tablePerformance: tableAnalytics.rows,
        insights: generateBusinessInsights(salesMetrics.rows[0], productAnalytics.rows, temporalAnalytics.rows),
        generatedAt: new Date().toISOString()
      };
    }, 1800); // 30 minutos de cache
    
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/analytics/cohort-analysis/:clientId - Análisis de cohortes de clientes
router.get('/cohort-analysis/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { months = 6 } = req.query;
    
    const cacheKey = `cohort_analysis_${clientId}_${months}`;
    
    const cohortAnalysis = await cache.getOrSet(cacheKey, async () => {
      const cohortQuery = `
        WITH first_orders AS (
          SELECT 
            table_id,
            MIN(DATE_TRUNC('month', created_at)) as first_order_month
          FROM restaurant.orders 
          WHERE client_id = $1 AND status = 'paid'
            AND created_at >= NOW() - INTERVAL '${months} months'
          GROUP BY table_id
        ),
        cohort_data AS (
          SELECT 
            fo.first_order_month,
            DATE_TRUNC('month', o.created_at) as order_month,
            EXTRACT(month FROM AGE(o.created_at, fo.first_order_month)) as period_number,
            COUNT(DISTINCT o.table_id) as customers
          FROM restaurant.orders o
          JOIN first_orders fo ON o.table_id = fo.table_id
          WHERE o.client_id = $1 AND o.status = 'paid'
          GROUP BY fo.first_order_month, DATE_TRUNC('month', o.created_at)
        )
        SELECT 
          first_order_month,
          period_number,
          customers,
          ROUND(customers::numeric / FIRST_VALUE(customers) OVER (PARTITION BY first_order_month ORDER BY period_number) * 100, 2) as retention_rate
        FROM cohort_data
        ORDER BY first_order_month, period_number
      `;
      
      const result = await db.query(cohortQuery, [clientId]);
      return result.rows;
    }, 3600); // 1 hora de cache
    
    res.json({
      success: true,
      data: cohortAnalysis
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/analytics/anomaly-detection/:clientId - Detección de anomalías
router.get('/anomaly-detection/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 30, threshold = 2 } = req.query;
    
    const cacheKey = `anomaly_detection_${clientId}_${days}_${threshold}`;
    
    const anomalies = await cache.getOrSet(cacheKey, async () => {
      // Obtener datos de ventas diarias
      const dailySalesQuery = `
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as daily_orders,
          SUM(total_amount) as daily_revenue,
          AVG(total_amount) as avg_order_value
        FROM restaurant.orders 
        WHERE client_id = $1 
          AND status = 'paid'
          AND created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY DATE(created_at)
        ORDER BY date
      `;
      
      const salesData = await db.query(dailySalesQuery, [clientId]);
      
      // Aplicar detección de anomalías usando los algoritmos ML
      const revenueAnomalies = PredictionService.detectAnomalies(
        salesData.rows.map(row => ({ value: parseFloat(row.daily_revenue) })),
        parseFloat(threshold)
      );
      
      const orderAnomalies = PredictionService.detectAnomalies(
        salesData.rows.map(row => ({ value: parseInt(row.daily_orders) })),
        parseFloat(threshold)
      );
      
      return {
        period: `${days} días`,
        revenueAnomalies: revenueAnomalies.map(anomaly => ({
          ...anomaly,
          date: salesData.rows[anomaly.index]?.date,
          actualRevenue: salesData.rows[anomaly.index]?.daily_revenue
        })),
        orderAnomalies: orderAnomalies.map(anomaly => ({
          ...anomaly,
          date: salesData.rows[anomaly.index]?.date,
          actualOrders: salesData.rows[anomaly.index]?.daily_orders
        })),
        totalDataPoints: salesData.rows.length,
        analysisDate: new Date().toISOString()
      };
    }, 900); // 15 minutos de cache
    
    res.json({
      success: true,
      data: anomalies
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/analytics/seasonality/:clientId - Análisis de estacionalidad avanzado
router.get('/seasonality/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { months = 12 } = req.query;
    
    const cacheKey = `seasonality_analysis_${clientId}_${months}`;
    
    const seasonalityAnalysis = await cache.getOrSet(cacheKey, async () => {
      const dailySalesQuery = `
        SELECT 
          DATE(created_at) as date,
          SUM(total_amount) as daily_revenue
        FROM restaurant.orders 
        WHERE client_id = $1 
          AND status = 'paid'
          AND created_at >= NOW() - INTERVAL '${months} months'
        GROUP BY DATE(created_at)
        ORDER BY date
      `;
      
      const salesData = await db.query(dailySalesQuery, [clientId]);
      
      // Aplicar análisis de estacionalidad avanzado
      const seasonality = PredictionService.advancedSeasonalityAnalysis(
        salesData.rows.map(row => ({ value: parseFloat(row.daily_revenue) }))
      );
      
      return {
        ...seasonality,
        period: `${months} meses`,
        dataPoints: salesData.rows.length,
        analysisDate: new Date().toISOString()
      };
    }, 1800); // 30 minutos de cache
    
    res.json({
      success: true,
      data: seasonalityAnalysis
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/analytics/ml-forecast/:clientId - Predicciones ML avanzadas
router.get('/ml-forecast/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 7, algorithm = 'ensemble' } = req.query;
    
    const cacheKey = `ml_forecast_${clientId}_${days}_${algorithm}`;
    
    const forecast = await cache.getOrSet(cacheKey, async () => {
      const salesHistoryQuery = `
        SELECT 
          DATE(created_at) as date,
          SUM(total_amount) as daily_revenue,
          COUNT(*) as daily_orders
        FROM restaurant.orders 
        WHERE client_id = $1 
          AND status = 'paid'
          AND created_at >= NOW() - INTERVAL '90 days'
        GROUP BY DATE(created_at)
        ORDER BY date
      `;
      
      const salesData = await db.query(salesHistoryQuery, [clientId]);
      
      let predictions;
      const revenueData = salesData.rows.map(row => ({ value: parseFloat(row.daily_revenue) }));
      
      switch (algorithm) {
        case 'linear':
          const linearModel = PredictionService.advancedLinearRegression(revenueData);
          predictions = Array(parseInt(days)).fill().map((_, i) => 
            Math.max(0, linearModel.slope * (salesData.rows.length + i) + linearModel.intercept)
          );
          break;
          
        case 'holt':
          const holtModel = PredictionService.holtExponentialSmoothing(revenueData);
          if (holtModel.smoothed && holtModel.trend) {
            const lastSmoothed = holtModel.smoothed[holtModel.smoothed.length - 1];
            const lastTrend = holtModel.trend[holtModel.trend.length - 1];
            predictions = Array(parseInt(days)).fill().map((_, i) => 
              Math.max(0, lastSmoothed + (i + 1) * lastTrend)
            );
          } else {
            predictions = Array(parseInt(days)).fill(0);
          }
          break;
          
        default: // ensemble
          predictions = PredictionService.ensembleForecast(revenueData, parseInt(days));
      }
      
      // Optimizar parámetros automáticamente
      const optimizedParams = PredictionService.optimizeParameters(revenueData);
      
      return {
        algorithm,
        historicalData: salesData.rows,
        predictions,
        optimizedParameters: optimizedParams,
        confidence: optimizedParams.score < 100 ? 'high' : optimizedParams.score < 500 ? 'medium' : 'low',
        forecastDays: parseInt(days),
        generatedAt: new Date().toISOString()
      };
    }, 1200); // 20 minutos de cache
    
    res.json({
      success: true,
      data: forecast
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Función para generar insights de negocio
function generateBusinessInsights(salesMetrics, productPerformance, temporalPatterns) {
  const insights = [];
  
  // Insights de ventas
  if (salesMetrics.total_revenue > 0) {
    insights.push({
      type: 'revenue',
      title: 'Análisis de Ingresos',
      message: `Ingresos totales: $${parseFloat(salesMetrics.total_revenue).toLocaleString()}`,
      details: `Ticket promedio: $${parseFloat(salesMetrics.avg_transaction_value).toFixed(2)}`
    });
  }
  
  // Insights de productos
  if (productPerformance.length > 0) {
    const topProduct = productPerformance[0];
    const lowMarginProducts = productPerformance.filter(p => parseFloat(p.profit_margin) < 20);
    
    insights.push({
      type: 'product',
      title: 'Producto Estrella',
      message: `${topProduct.product_name} genera $${parseFloat(topProduct.total_revenue).toLocaleString()}`,
      details: `Margen de ganancia: ${topProduct.profit_margin}%`
    });
    
    if (lowMarginProducts.length > 0) {
      insights.push({
        type: 'warning',
        title: 'Productos de Bajo Margen',
        message: `${lowMarginProducts.length} productos tienen margen menor al 20%`,
        details: 'Considerar revisar costos o precios'
      });
    }
  }
  
  // Insights temporales
  if (temporalPatterns.length > 0) {
    const bestHour = temporalPatterns.reduce((max, current) => 
      parseFloat(current.hour_revenue) > parseFloat(max.hour_revenue) ? current : max
    );
    
    insights.push({
      type: 'temporal',
      title: 'Hora Pico',
      message: `${bestHour.hour}:00 - Mayor actividad los ${bestHour.day_name}`,
      details: `$${parseFloat(bestHour.hour_revenue).toLocaleString()} en ingresos`
    });
  }
  
  return insights;
}

module.exports = router;