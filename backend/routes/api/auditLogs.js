// backend/routes/api/auditLogs.js
const express = require('express');
const router = express.Router();
const AuditLogService = require('../../services/enhanced/auditLogService');

// GET /api/audit/logs - Obtener logs de auditoría
router.get('/logs/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const {
      page = 1,
      limit = 100,
      eventType,
      level,
      resource,
      userId,
      startDate,
      endDate,
      search,
      ipAddress
    } = req.query;
    
    const filters = {
      clientId,
      eventType,
      level,
      resource,
      userId,
      startDate,
      endDate,
      search,
      ipAddress
    };
    
    // Remover filtros vacíos
    Object.keys(filters).forEach(key => {
      if (!filters[key]) delete filters[key];
    });
    
    const result = await AuditLogService.getLogs(filters, {
      page: parseInt(page),
      limit: parseInt(limit)
    });
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/audit/report - Generar reporte de auditoría
router.get('/report/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { startDate, endDate, format = 'json' } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'startDate y endDate son requeridos'
      });
    }
    
    const report = await AuditLogService.generateAuditReport(
      clientId, 
      startDate, 
      endDate, 
      format
    );
    
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="audit_report_${clientId}_${startDate}_${endDate}.csv"`);
      res.send(report);
    } else {
      res.json({
        success: true,
        data: report
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/audit/integrity - Verificar integridad de logs
router.get('/integrity/:clientId', async (req, res) => {
  try {
    const { logId } = req.query;
    
    const result = await AuditLogService.verifyLogIntegrity(logId);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/audit/stats - Estadísticas de auditoría
router.get('/stats/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 30 } = req.query;
    
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0];
    
    const logs = await AuditLogService.getLogs(
      { clientId, startDate, endDate },
      { page: 1, limit: 10000 }
    );
    
    const stats = await AuditLogService.generateAuditStats(logs.logs);
    
    res.json({
      success: true,
      data: {
        period: { startDate, endDate, days: parseInt(days) },
        stats,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/audit/log - Registrar evento de auditoría (para testing)
router.post('/log', async (req, res) => {
  try {
    const eventData = req.body;
    
    // Agregar información de la petición
    eventData.ipAddress = req.ip || req.connection.remoteAddress;
    eventData.userAgent = req.get('User-Agent');
    
    const logEntry = await AuditLogService.logEvent(eventData);
    
    res.json({
      success: true,
      data: logEntry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/audit/security-alerts - Obtener alertas de seguridad
router.get('/security-alerts/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 7 } = req.query;
    
    const endDate = new Date().toISOString();
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    
    const securityLogs = await AuditLogService.getLogs({
      clientId,
      level: 'security',
      startDate,
      endDate
    }, { page: 1, limit: 100 });
    
    const suspiciousLogs = await AuditLogService.getLogs({
      clientId,
      eventType: 'suspicious_activity',
      startDate,
      endDate
    }, { page: 1, limit: 100 });
    
    res.json({
      success: true,
      data: {
        securityEvents: securityLogs.logs,
        suspiciousActivities: suspiciousLogs.logs,
        summary: {
          totalSecurityEvents: securityLogs.logs.length,
          totalSuspiciousActivities: suspiciousLogs.logs.length,
          period: { startDate, endDate, days: parseInt(days) }
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/audit/user-activity - Actividad de usuario específico
router.get('/user-activity/:clientId/:userId', async (req, res) => {
  try {
    const { clientId, userId } = req.params;
    const { days = 30, page = 1, limit = 50 } = req.query;
    
    const endDate = new Date().toISOString();
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    
    const userLogs = await AuditLogService.getLogs({
      clientId,
      userId,
      startDate,
      endDate
    }, { page: parseInt(page), limit: parseInt(limit) });
    
    // Generar resumen de actividad
    const activitySummary = {
      totalEvents: userLogs.pagination.total,
      eventsToday: userLogs.logs.filter(log => {
        const logDate = new Date(log.timestamp).toDateString();
        const today = new Date().toDateString();
        return logDate === today;
      }).length,
      lastActivity: userLogs.logs[0]?.timestamp || null,
      mostCommonEvents: {}
    };
    
    // Contar eventos más comunes
    userLogs.logs.forEach(log => {
      activitySummary.mostCommonEvents[log.event_type] = 
        (activitySummary.mostCommonEvents[log.event_type] || 0) + 1;
    });
    
    res.json({
      success: true,
      data: {
        userId,
        period: { startDate, endDate, days: parseInt(days) },
        summary: activitySummary,
        logs: userLogs.logs,
        pagination: userLogs.pagination
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/audit/timeline - Timeline de eventos
router.get('/timeline/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { days = 7 } = req.query;
    
    const endDate = new Date().toISOString();
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    
    const logs = await AuditLogService.getLogs({
      clientId,
      startDate,
      endDate
    }, { page: 1, limit: 5000 });
    
    // Agrupar por día y hora
    const timeline = {};
    
    logs.logs.forEach(log => {
      const date = new Date(log.timestamp);
      const dateKey = date.toISOString().split('T')[0];
      const hour = date.getHours();
      
      if (!timeline[dateKey]) {
        timeline[dateKey] = {};
      }
      
      if (!timeline[dateKey][hour]) {
        timeline[dateKey][hour] = {
          total: 0,
          byType: {},
          byLevel: {}
        };
      }
      
      timeline[dateKey][hour].total++;
      timeline[dateKey][hour].byType[log.event_type] = 
        (timeline[dateKey][hour].byType[log.event_type] || 0) + 1;
      timeline[dateKey][hour].byLevel[log.level] = 
        (timeline[dateKey][hour].byLevel[log.level] || 0) + 1;
    });
    
    res.json({
      success: true,
      data: {
        period: { startDate, endDate, days: parseInt(days) },
        timeline,
        totalEvents: logs.pagination.total,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;