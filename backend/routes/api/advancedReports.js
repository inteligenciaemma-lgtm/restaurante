// backend/routes/api/advancedReports.js
const express = require('express');
const router = express.Router();
const AdvancedReportsService = require('../../services/enhanced/advancedReportsService');

// GET /api/reports/financial - Reporte financiero
router.get('/financial/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { startDate, endDate } = req.query;
    
    // Validar fechas
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'startDate y endDate son requeridos'
      });
    }
    
    const report = await AdvancedReportsService.getFinancialReport(clientId, startDate, endDate);
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/inventory - Reporte de inventario
router.get('/inventory/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const report = await AdvancedReportsService.getInventoryReport(clientId);
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/products - Reporte de desempeño de productos
router.get('/products/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 30 } = req.query;
    
    const report = await AdvancedReportsService.getProductPerformanceReport(clientId, parseInt(days));
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/customers - Reporte de análisis de clientes
router.get('/customers/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const report = await AdvancedReportsService.getCustomerAnalysisReport(clientId);
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/export - Exportar reporte a CSV
router.get('/export/:clientId/:reportType', async (req, res) => {
  try {
    const { clientId, reportType } = req.params;
    const { startDate, endDate, days } = req.query;
    
    let reportData;
    let filename;
    
    switch (reportType) {
      case 'financial':
        if (!startDate || !endDate) {
          return res.status(400).json({
            success: false,
            message: 'startDate y endDate son requeridos para reporte financiero'
          });
        }
        reportData = await AdvancedReportsService.getFinancialReport(clientId, startDate, endDate);
        filename = `reporte_financiero_${startDate}_${endDate}.csv`;
        break;
        
      case 'inventory':
        reportData = await AdvancedReportsService.getInventoryReport(clientId);
        filename = `reporte_inventario_${new Date().toISOString().split('T')[0]}.csv`;
        break;
        
      case 'products':
        const daysParam = days ? parseInt(days) : 30;
        reportData = await AdvancedReportsService.getProductPerformanceReport(clientId, daysParam);
        filename = `reporte_productos_${daysParam}dias.csv`;
        break;
        
      default:
        return res.status(400).json({
          success: false,
          message: 'Tipo de reporte no válido. Tipos disponibles: financial, inventory, products'
        });
    }
    
    const csv = await AdvancedReportsService.exportToCSV(reportData, reportType);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/reports/summary - Resumen ejecutivo
router.get('/summary/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 30 } = req.query;
    
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    // Obtener múltiples reportes en paralelo
    const [financial, inventory, products, customers] = await Promise.all([
      AdvancedReportsService.getFinancialReport(clientId, startDate, endDate),
      AdvancedReportsService.getInventoryReport(clientId),
      AdvancedReportsService.getProductPerformanceReport(clientId, parseInt(days)),
      AdvancedReportsService.getCustomerAnalysisReport(clientId)
    ]);
    
    // Crear resumen ejecutivo
    const summary = {
      period: `${days} días`,
      overview: {
        totalRevenue: financial.summary.totalRevenue,
        totalOrders: financial.summary.totalOrders,
        averageOrderValue: financial.summary.averageOrderValue,
        profitMargin: financial.summary.profitMargin,
        inventoryValue: inventory.summary.totalValue,
        lowStockItems: inventory.summary.lowStockCount,
        bestSellingProduct: products.topPerformers[0]?.name || 'N/A',
        peakHour: customers.insights.peakHour,
        bestDay: customers.insights.bestDay
      },
      trends: {
        dailyAverageRevenue: Math.round(financial.summary.totalRevenue / parseInt(days)),
        inventoryTurnover: products.summary.productsWithSales / products.summary.totalProductsTracked,
        orderGrowth: financial.dailySales.length > 1 ? 
          ((financial.dailySales[financial.dailySales.length - 1]?.daily_revenue || 0) / 
           (financial.dailySales[0]?.daily_revenue || 1) - 1) * 100 : 0
      },
      recommendations: this.generateRecommendations(financial, inventory, products, customers),
      generatedAt: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generar recomendaciones basadas en datos
function generateRecommendations(financial, inventory, products, customers) {
  const recommendations = [];
  
  // Recomendaciones financieras
  if (financial.summary.profitMargin < 20) {
    recommendations.push({
      type: 'financial',
      priority: 'high',
      title: 'Mejorar margen de ganancia',
      message: 'El margen de ganancia está por debajo del 20%. Considera revisar costos y precios.',
      action: 'Analizar estructura de costos'
    });
  }
  
  // Recomendaciones de inventario
  if (inventory.summary.lowStockCount > 0) {
    recommendations.push({
      type: 'inventory',
      priority: inventory.summary.lowStockCount > 5 ? 'high' : 'medium',
      title: 'Reabastecer inventario',
      message: `${inventory.summary.lowStockCount} productos con stock bajo requieren reabastecimiento.`,
      action: 'Revisar alertas de inventario'
    });
  }
  
  // Recomendaciones de productos
  if (products.noSalesProducts.length > 0) {
    recommendations.push({
      type: 'products',
      priority: 'medium',
      title: 'Productos sin ventas',
      message: `${products.noSalesProducts.length} productos no han tenido ventas recientemente.`,
      action: 'Evaluar productos y menú'
    });
  }
  
  // Recomendaciones basadas en patrones de clientes
  if (customers.insights.peakHour && customers.insights.bestDay) {
    recommendations.push({
      type: 'operations',
      priority: 'low',
      title: 'Optimizar horarios',
      message: `Pico de ventas: ${customers.insights.peakHour} los ${customers.insights.bestDay}s.`,
      action: 'Ajustar personal y promociones'
    });
  }
  
  return recommendations;
}

module.exports = router;