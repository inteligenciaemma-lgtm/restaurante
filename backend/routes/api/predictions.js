// backend/routes/api/predictions.js
const express = require('express');
const router = express.Router();
const PredictionService = require('../../services/enhanced/predictionService');

// GET /api/predictions/product - Predicción de demanda de producto
router.get('/product/:clientId/:productId', async (req, res) => {
  try {
    const { clientId, productId } = req.params;
    const { days = 7 } = req.query;
    
    const prediction = await PredictionService.predictProductDemand(
      clientId, 
      productId, 
      parseInt(days)
    );
    
    res.json({
      success: true,
      data: prediction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/predictions/inventory - Predicción de necesidades de inventario
router.get('/inventory/:clientId/:itemId', async (req, res) => {
  try {
    const { clientId, itemId } = req.params;
    
    const prediction = await PredictionService.predictInventoryNeeds(clientId, itemId);
    
    res.json({
      success: true,
      data: prediction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/predictions/sales - Predicción de ventas generales
router.get('/sales/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 7 } = req.query;
    
    const prediction = await PredictionService.predictSales(clientId, parseInt(days));
    
    res.json({
      success: true,
      data: prediction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/predictions/dashboard - Dashboard de predicciones
router.get('/dashboard/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 7 } = req.query;
    const daysInt = parseInt(days);
    
    // Obtener múltiples predicciones en paralelo
    const [salesPrediction] = await Promise.all([
      PredictionService.predictSales(clientId, daysInt)
    ]);
    
    // Obtener top productos para predecir
    const topProductsQuery = `
      SELECT p.id, p.name, p.emoji, SUM(oi.quantity) as total_sold
      FROM restaurant.products p
      JOIN restaurant.order_items oi ON p.id = oi.product_id
      JOIN restaurant.orders o ON oi.order_id = o.id
      WHERE o.client_id = $1 
        AND o.created_at >= NOW() - INTERVAL '30 days'
        AND o.status = 'paid'
      GROUP BY p.id, p.name, p.emoji
      ORDER BY total_sold DESC
      LIMIT 5
    `;
    
    const db = require('../../config/database');
    const topProductsResult = await db.query(topProductsQuery, [clientId]);
    
    // Obtener predicciones de los top productos
    const productPredictions = await Promise.all(
      topProductsResult.rows.map(product => 
        PredictionService.predictProductDemand(clientId, product.id, daysInt)
          .catch(err => ({ 
            product: { id: product.id, name: product.name }, 
            error: err.message 
          }))
      )
    );
    
    // Generar resumen del dashboard
    const dashboard = {
      period: `${daysInt} días`,
      salesPrediction: {
        totalRevenue: salesPrediction.predictions.summary.totalPredictedRevenue,
        averageDaily: salesPrediction.predictions.summary.averageDailyRevenue,
        confidence: salesPrediction.predictions.summary.confidence,
        dailyBreakdown: salesPrediction.predictions.nextDays
      },
      topProducts: productPredictions.filter(p => !p.error).map(p => ({
        name: p.product.name,
        emoji: p.product.emoji,
        predictedSales: p.predictions.summary.totalPredicted,
        confidence: p.predictions.summary.confidence
      })),
      insights: [
        ...salesPrediction.insights,
        ...this.generateDashboardInsights(salesPrediction, productPredictions)
      ],
      alerts: this.generatePredictionAlerts(salesPrediction, productPredictions),
      generatedAt: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: dashboard
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/predictions/batch - Predicciones por lotes
router.post('/batch/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { products, inventoryItems, salesDays = 7 } = req.body;
    
    const results = {};
    
    // Predicciones de productos
    if (products && products.length > 0) {
      results.products = await Promise.all(
        products.map(async (productId) => {
          try {
            const prediction = await PredictionService.predictProductDemand(
              clientId, 
              productId, 
              salesDays
            );
            return { productId, success: true, data: prediction };
          } catch (error) {
            return { productId, success: false, error: error.message };
          }
        })
      );
    }
    
    // Predicciones de inventario
    if (inventoryItems && inventoryItems.length > 0) {
      results.inventory = await Promise.all(
        inventoryItems.map(async (itemId) => {
          try {
            const prediction = await PredictionService.predictInventoryNeeds(clientId, itemId);
            return { itemId, success: true, data: prediction };
          } catch (error) {
            return { itemId, success: false, error: error.message };
          }
        })
      );
    }
    
    // Predicción de ventas generales
    try {
      results.sales = await PredictionService.predictSales(clientId, salesDays);
    } catch (error) {
      results.salesError = error.message;
    }
    
    res.json({
      success: true,
      data: results,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generar insights adicionales para el dashboard
function generateDashboardInsights(salesPrediction, productPredictions) {
  const insights = [];
  
  // Insight de productos más demandados
  const validPredictions = productPredictions.filter(p => !p.error && p.predictions);
  if (validPredictions.length > 0) {
    const topProduct = validPredictions.reduce((max, current) => 
      current.predictions.summary.totalPredicted > (max.predictions?.summary?.totalPredicted || 0) 
        ? current : max
    );
    
    if (topProduct.predictions?.summary?.totalPredicted > 0) {
      insights.push(`${topProduct.product.name} será el producto más demandado con ${topProduct.predictions.summary.totalPredicted} unidades estimadas`);
    }
  }
  
  // Insight de confianza general
  const highConfidencePredictions = validPredictions.filter(p => 
    p.predictions?.summary?.confidence === 'high'
  );
  
  if (highConfidencePredictions.length > 0) {
    insights.push(`${highConfidencePredictions.length} productos tienen predicciones de alta confianza`);
  }
  
  return insights;
}

// Generar alertas basadas en predicciones
function generatePredictionAlerts(salesPrediction, productPredictions) {
  const alerts = [];
  
  // Alerta de baja confianza en predicciones de ventas
  if (salesPrediction.predictions.summary.confidence === 'low') {
    alerts.push({
      type: 'warning',
      title: 'Predicción de baja confianza',
      message: 'Las predicciones de ventas tienen baja confianza. Se necesitan más datos históricos.',
      priority: 'medium'
    });
  }
  
  // Alertas de productos sin datos suficientes
  const lowConfidenceProducts = productPredictions.filter(p => 
    !p.error && p.predictions?.summary?.confidence === 'low'
  );
  
  if (lowConfidenceProducts.length > 0) {
    alerts.push({
      type: 'info',
      title: 'Productos con datos limitados',
      message: `${lowConfidenceProducts.length} productos tienen datos de ventas limitados para predicciones precisas.`,
      priority: 'low'
    });
  }
  
  // Alerta de productos con alta demanda predicha
  const highDemandProducts = productPredictions.filter(p => 
    !p.error && p.predictions?.summary?.totalPredicted > 50
  );
  
  if (highDemandProducts.length > 0) {
    alerts.push({
      type: 'success',
      title: 'Alta demanda esperada',
      message: `${highDemandProducts.length} productos tendrán alta demanda. Asegurar stock suficiente.`,
      priority: 'high'
    });
  }
  
  return alerts;
}

module.exports = router;