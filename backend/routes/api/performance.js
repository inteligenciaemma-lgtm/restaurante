// backend/routes/api/performance.js - API de métricas de rendimiento
const express = require('express');
const router = express.Router();
const cache = require('../../utils/cache');

// GET /api/performance/cache - Estadísticas de cache
router.get('/cache', async (req, res) => {
  try {
    const stats = cache.getStats();
    
    res.json({
      success: true,
      data: {
        cache: stats,
        timestamp: new Date().toISOString(),
        recommendations: generateCacheRecommendations(stats)
      }
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/performance/cache/clear - Limpiar cache
router.post('/cache/clear', async (req, res) => {
  try {
    const { tags, keys } = req.body;
    
    if (tags && Array.isArray(tags)) {
      tags.forEach(tag => cache.invalidateByTag(tag));
    } else if (keys && Array.isArray(keys)) {
      keys.forEach(key => cache.delete(key));
    } else {
      cache.clear();
    }
    
    res.json({
      success: true,
      message: 'Cache cleared successfully'
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/performance/cache/cleanup - Limpiar entradas expiradas
router.post('/cache/cleanup', async (req, res) => {
  try {
    const removedEntries = cache.cleanup();
    
    res.json({
      success: true,
      message: `Cleaned up ${removedEntries} expired cache entries`,
      removedEntries
    });
  } catch (error) {
    console.error('Error cleaning cache:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/performance/database - Estadísticas de base de datos
router.get('/database', async (req, res) => {
  try {
    const db = require('../../config/database');
    
    // Obtener estadísticas básicas de conexiones
    const stats = {
      totalConnections: db.totalCount || 0,
      idleConnections: db.idleCount || 0,
      waitingCount: db.waitingCount || 0,
      maxConnections: db.max || 0,
      connectionStatus: 'healthy'
    };
    
    res.json({
      success: true,
      data: {
        database: stats,
        timestamp: new Date().toISOString(),
        recommendations: generateDatabaseRecommendations(stats)
      }
    });
  } catch (error) {
    console.error('Error getting database stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/performance/memory - Estadísticas de memoria
router.get('/memory', async (req, res) => {
  try {
    const memoryUsage = process.memoryUsage();
    
    const stats = {
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100, // MB
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024 * 100) / 100, // MB
      external: Math.round(memoryUsage.external / 1024 / 1024 * 100) / 100, // MB
      rss: Math.round(memoryUsage.rss / 1024 / 1024 * 100) / 100, // MB
      heapUsagePercent: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100)
    };
    
    res.json({
      success: true,
      data: {
        memory: stats,
        timestamp: new Date().toISOString(),
        recommendations: generateMemoryRecommendations(stats)
      }
    });
  } catch (error) {
    console.error('Error getting memory stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/performance/summary - Resumen general de rendimiento
router.get('/summary', async (req, res) => {
  try {
    const cacheStats = cache.getStats();
    const memoryUsage = process.memoryUsage();
    
    const summary = {
      cache: {
        hitRate: cacheStats.hitRate,
        totalEntries: cacheStats.totalEntries,
        memoryUsage: Math.round(cacheStats.memoryUsage / 1024 / 1024 * 100) / 100 + ' MB'
      },
      memory: {
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100 + ' MB',
        heapUsagePercent: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100) + '%'
      },
      uptime: Math.round(process.uptime() / 60 * 100) / 100 + ' minutes',
      status: determineOverallHealth(cacheStats, memoryUsage)
    };
    
    res.json({
      success: true,
      data: summary,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting performance summary:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Funciones auxiliares para generar recomendaciones
function generateCacheRecommendations(stats) {
  const recommendations = [];
  
  if (stats.hitRate < 0.7) {
    recommendations.push({
      type: 'cache',
      priority: 'medium',
      title: 'Mejorar hit rate de cache',
      message: `Hit rate actual: ${stats.hitRate}. Considerar aumentar TTL o revisar patrones de acceso.`
    });
  }
  
  if (stats.memoryUsage > 50 * 1024 * 1024) { // 50MB
    recommendations.push({
      type: 'cache',
      priority: 'high',
      title: 'Alto uso de memoria en cache',
      message: `Cache usando ${Math.round(stats.memoryUsage / 1024 / 1024)}MB. Considerar limpiar o reducir maxSize.`
    });
  }
  
  if (stats.expiredEntries > stats.totalEntries * 0.3) {
    recommendations.push({
      type: 'cache',
      priority: 'low',
      title: 'Muchas entradas expiradas',
      message: 'Ejecutar cleanup automático o revisar configuración de TTL.'
    });
  }
  
  return recommendations;
}

function generateDatabaseRecommendations(stats) {
  const recommendations = [];
  
  if (stats.waitingCount > 5) {
    recommendations.push({
      type: 'database',
      priority: 'high',
      title: 'Conexiones en cola',
      message: `${stats.waitingCount} conexiones esperando. Considerar aumentar pool size.`
    });
  }
  
  const usagePercent = (stats.totalConnections / stats.maxConnections) * 100;
  if (usagePercent > 80) {
    recommendations.push({
      type: 'database',
      priority: 'medium',
      title: 'Alto uso de conexiones',
      message: `Usando ${usagePercent.toFixed(1)}% de conexiones disponibles.`
    });
  }
  
  return recommendations;
}

function generateMemoryRecommendations(stats) {
  const recommendations = [];
  
  if (stats.heapUsagePercent > 85) {
    recommendations.push({
      type: 'memory',
      priority: 'high',
      title: 'Alto uso de memoria heap',
      message: `${stats.heapUsagePercent}% de heap usado. Considerar optimización o restart.`
    });
  }
  
  if (stats.heapUsed > 500) { // 500MB
    recommendations.push({
      type: 'memory',
      priority: 'medium',
      title: 'Memoria heap elevada',
      message: `${stats.heapUsed}MB de heap usado. Monitorear posibles memory leaks.`
    });
  }
  
  return recommendations;
}

function determineOverallHealth(cacheStats, memoryUsage) {
  const heapUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
  
  if (heapUsagePercent > 90 || cacheStats.hitRate < 0.5) {
    return 'critical';
  } else if (heapUsagePercent > 80 || cacheStats.hitRate < 0.7) {
    return 'warning';
  } else {
    return 'healthy';
  }
}

module.exports = router;