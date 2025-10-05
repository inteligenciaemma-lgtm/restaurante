// backend/routes/api/dashboardAPI.js - Dashboard Enterprise API
const express = require('express');
const router = express.Router();
const DashboardService = require('../../services/enhanced/dashboardService');

// Obtener estadísticas generales del dashboard
router.get('/stats', async (req, res) => {
  try {
    const clientId = req.query.clientId || req.headers['client-id'] || 'default';
    const stats = await DashboardService.getDashboardStats(clientId);
    
    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo estadísticas del dashboard',
      details: error.message
    });
  }
});

// Obtener KPIs avanzados
router.get('/kpis', async (req, res) => {
  try {
    const clientId = req.query.clientId || req.headers['client-id'] || 'default';
    const kpis = await DashboardService.getAdvancedKPIs(clientId);
    
    res.json({
      success: true,
      data: kpis,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /kpis:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo KPIs avanzados',
      details: error.message
    });
  }
});

// Obtener datos para gráficos
router.get('/charts', async (req, res) => {
  try {
    const clientId = req.query.clientId || req.headers['client-id'] || 'default';
    const period = req.query.period || '7days';
    
    const charts = await DashboardService.getAdvancedCharts(period);
    
    res.json({
      success: true,
      data: charts,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /charts:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo datos de gráficos',
      details: error.message
    });
  }
});

// Obtener alertas del dashboard
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await DashboardService.getDashboardAlerts();
    
    res.json({
      success: true,
      data: alerts,
      count: alerts.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo alertas del dashboard',
      details: error.message
    });
  }
});

// Obtener resumen ejecutivo
router.get('/executive-summary', async (req, res) => {
  try {
    const summary = await DashboardService.getExecutiveSummary();
    
    res.json({
      success: true,
      data: summary,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /executive-summary:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo resumen ejecutivo',
      details: error.message
    });
  }
});

// Iniciar actualizaciones en tiempo real
router.post('/realtime/start', async (req, res) => {
  try {
    const clientId = req.body.clientId || req.headers['client-id'] || 'default';
    
    DashboardService.startRealTimeUpdates(clientId);
    
    res.json({
      success: true,
      message: 'Actualizaciones en tiempo real iniciadas',
      clientId,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /realtime/start:', error);
    res.status(500).json({
      success: false,
      error: 'Error iniciando actualizaciones en tiempo real',
      details: error.message
    });
  }
});

// Detener actualizaciones en tiempo real
router.post('/realtime/stop', async (req, res) => {
  try {
    const clientId = req.body.clientId || req.headers['client-id'] || 'default';
    
    DashboardService.stopRealTimeUpdates(clientId);
    
    res.json({
      success: true,
      message: 'Actualizaciones en tiempo real detenidas',
      clientId,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /realtime/stop:', error);
    res.status(500).json({
      success: false,
      error: 'Error deteniendo actualizaciones en tiempo real',
      details: error.message
    });
  }
});

// Limpiar cache del dashboard
router.post('/cache/clear', async (req, res) => {
  try {
    const clientId = req.body.clientId || req.headers['client-id'] || 'default';
    
    DashboardService.clearCache(clientId);
    
    res.json({
      success: true,
      message: 'Cache limpiado exitosamente',
      clientId,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /cache/clear:', error);
    res.status(500).json({
      success: false,
      error: 'Error limpiando cache',
      details: error.message
    });
  }
});

// Obtener estadísticas del cache
router.get('/cache/stats', async (req, res) => {
  try {
    const stats = DashboardService.getCacheStats();
    
    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /cache/stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo estadísticas de cache',
      details: error.message
    });
  }
});

// Forzar verificación de métricas críticas
router.post('/alerts/check', async (req, res) => {
  try {
    await DashboardService.checkAndNotifyCriticalMetrics();
    
    res.json({
      success: true,
      message: 'Verificación de métricas críticas completada',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /alerts/check:', error);
    res.status(500).json({
      success: false,
      error: 'Error verificando métricas críticas',
      details: error.message
    });
  }
});

module.exports = router;