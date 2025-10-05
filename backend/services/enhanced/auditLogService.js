// backend/services/enhanced/auditLogService.js
const db = require('../../config/database');
const cache = require('../../utils/cache');
const crypto = require('crypto');

class AuditLogService {
  constructor() {
    this.notificationService = null; // Se configurará desde el servidor principal
    this.logLevels = {
      INFO: 'info',
      WARNING: 'warning', 
      ERROR: 'error',
      CRITICAL: 'critical',
      SECURITY: 'security'
    };
    
    this.eventTypes = {
      USER_LOGIN: 'user_login',
      USER_LOGOUT: 'user_logout',
      USER_CREATED: 'user_created',
      USER_UPDATED: 'user_updated',
      USER_DELETED: 'user_deleted',
      ORDER_CREATED: 'order_created',
      ORDER_UPDATED: 'order_updated',
      ORDER_CANCELLED: 'order_cancelled',
      PAYMENT_PROCESSED: 'payment_processed',
      INVENTORY_UPDATED: 'inventory_updated',
      PRODUCT_CREATED: 'product_created',
      PRODUCT_UPDATED: 'product_updated',
      PRODUCT_DELETED: 'product_deleted',
      BACKUP_CREATED: 'backup_created',
      BACKUP_RESTORED: 'backup_restored',
      SYSTEM_ERROR: 'system_error',
      DATA_EXPORT: 'data_export',
      PERMISSION_DENIED: 'permission_denied',
      SUSPICIOUS_ACTIVITY: 'suspicious_activity'
    };
  }

  // Registrar evento de auditoría
  async logEvent(eventData) {
    try {
      const logEntry = {
        id: this.generateLogId(),
        clientId: eventData.clientId || 'system',
        userId: eventData.userId || null,
        eventType: eventData.eventType,
        level: eventData.level || this.logLevels.INFO,
        message: eventData.message,
        details: eventData.details || {},
        ipAddress: eventData.ipAddress || null,
        userAgent: eventData.userAgent || null,
        sessionId: eventData.sessionId || null,
        resource: eventData.resource || null,
        resourceId: eventData.resourceId || null,
        previousValues: eventData.previousValues || null,
        newValues: eventData.newValues || null,
        timestamp: new Date().toISOString(),
        checksum: null
      };
      
      // Generar checksum para integridad
      logEntry.checksum = this.generateChecksum(logEntry);
      
      // Guardar en base de datos
      await this.saveLogToDB(logEntry);
      
      // Procesar alertas si es necesario
      await this.processAlerts(logEntry);
      
      // Enviar notificación WebSocket para eventos importantes
      await this.sendWebSocketNotification(logEntry);
      
      // Log crítico también a archivo
      if (logEntry.level === this.logLevels.CRITICAL || logEntry.level === this.logLevels.SECURITY) {
        await this.logToFile(logEntry);
      }
      
      console.log(`📝 Evento auditado: ${eventData.eventType} - ${eventData.message}`);
      return logEntry;
      
    } catch (error) {
      console.error('Error registrando evento de auditoría:', error);
      // Intentar log de emergencia
      await this.emergencyLog(eventData, error);
      throw error;
    }
  }

  // Métodos específicos para diferentes tipos de eventos
  async logUserLogin(clientId, userId, ipAddress, userAgent, sessionId, success = true) {
    return await this.logEvent({
      clientId,
      userId,
      eventType: this.eventTypes.USER_LOGIN,
      level: success ? this.logLevels.INFO : this.logLevels.WARNING,
      message: success ? 'Usuario inició sesión exitosamente' : 'Intento de inicio de sesión fallido',
      details: { success, loginAttempt: true },
      ipAddress,
      userAgent,
      sessionId,
      resource: 'authentication'
    });
  }

  async logOrderCreated(clientId, userId, orderId, orderData, ipAddress) {
    return await this.logEvent({
      clientId,
      userId,
      eventType: this.eventTypes.ORDER_CREATED,
      level: this.logLevels.INFO,
      message: `Orden creada: #${orderData.orderNumber}`,
      details: {
        orderNumber: orderData.orderNumber,
        totalAmount: orderData.totalAmount,
        itemsCount: orderData.items?.length || 0,
        orderType: orderData.orderType
      },
      ipAddress,
      resource: 'orders',
      resourceId: orderId,
      newValues: orderData
    });
  }

  async logPaymentProcessed(clientId, userId, orderId, paymentData, ipAddress) {
    return await this.logEvent({
      clientId,
      userId,
      eventType: this.eventTypes.PAYMENT_PROCESSED,
      level: this.logLevels.INFO,
      message: `Pago procesado para orden #${paymentData.orderNumber}`,
      details: {
        paymentMethod: paymentData.paymentMethod,
        amount: paymentData.amount,
        transactionId: paymentData.transactionId,
        success: true
      },
      ipAddress,
      resource: 'payments',
      resourceId: orderId
    });
  }

  async logInventoryUpdate(clientId, userId, itemId, previousStock, newStock, reason, ipAddress) {
    return await this.logEvent({
      clientId,
      userId,
      eventType: this.eventTypes.INVENTORY_UPDATED,
      level: this.logLevels.INFO,
      message: `Inventario actualizado: ${reason}`,
      details: {
        stockChange: newStock - previousStock,
        reason,
        automatic: userId === 'system'
      },
      ipAddress,
      resource: 'inventory',
      resourceId: itemId,
      previousValues: { stock: previousStock },
      newValues: { stock: newStock }
    });
  }

  async logDataExport(clientId, userId, exportType, recordCount, ipAddress) {
    return await this.logEvent({
      clientId,
      userId,
      eventType: this.eventTypes.DATA_EXPORT,
      level: this.logLevels.WARNING, // Exportación de datos es sensitiva
      message: `Datos exportados: ${exportType}`,
      details: {
        exportType,
        recordCount,
        format: 'CSV'
      },
      ipAddress,
      resource: 'data_export'
    });
  }

  async logSystemError(error, context = {}) {
    return await this.logEvent({
      clientId: context.clientId || 'system',
      userId: context.userId || 'system',
      eventType: this.eventTypes.SYSTEM_ERROR,
      level: this.logLevels.ERROR,
      message: `Error del sistema: ${error.message}`,
      details: {
        errorName: error.name,
        errorStack: error.stack,
        context: context
      },
      resource: context.resource || 'system'
    });
  }

  async logSuspiciousActivity(clientId, userId, activity, details, ipAddress) {
    return await this.logEvent({
      clientId,
      userId,
      eventType: this.eventTypes.SUSPICIOUS_ACTIVITY,
      level: this.logLevels.SECURITY,
      message: `Actividad sospechosa detectada: ${activity}`,
      details: {
        activity,
        ...details,
        flagged: true,
        requiresReview: true
      },
      ipAddress,
      resource: 'security'
    });
  }

  // Obtener logs con filtros
  async getLogs(filters = {}, pagination = { page: 1, limit: 100 }) {
    try {
      const cacheKey = `audit_logs_${JSON.stringify(filters)}_${pagination.page}_${pagination.limit}`;
      
      return await cache.getOrSet(cacheKey, async () => {
        let query = 'SELECT * FROM audit_logs WHERE 1=1';
        const params = [];
        let paramIndex = 1;
        
        // Filtros
        if (filters.clientId) {
          query += ` AND client_id = $${paramIndex}`;
          params.push(filters.clientId);
          paramIndex++;
        }
        
        if (filters.userId) {
          query += ` AND user_id = $${paramIndex}`;
          params.push(filters.userId);
          paramIndex++;
        }
        
        if (filters.eventType) {
          query += ` AND event_type = $${paramIndex}`;
          params.push(filters.eventType);
          paramIndex++;
        }
        
        if (filters.level) {
          query += ` AND level = $${paramIndex}`;
          params.push(filters.level);
          paramIndex++;
        }
        
        if (filters.resource) {
          query += ` AND resource = $${paramIndex}`;
          params.push(filters.resource);
          paramIndex++;
        }
        
        if (filters.startDate) {
          query += ` AND timestamp >= $${paramIndex}`;
          params.push(filters.startDate);
          paramIndex++;
        }
        
        if (filters.endDate) {
          query += ` AND timestamp <= $${paramIndex}`;
          params.push(filters.endDate);
          paramIndex++;
        }
        
        if (filters.ipAddress) {
          query += ` AND ip_address = $${paramIndex}`;
          params.push(filters.ipAddress);
          paramIndex++;
        }
        
        // Búsqueda de texto
        if (filters.search) {
          query += ` AND (message ILIKE $${paramIndex} OR details::text ILIKE $${paramIndex})`;
          params.push(`%${filters.search}%`);
          paramIndex++;
        }
        
        // Ordenamiento y paginación
        query += ` ORDER BY timestamp DESC`;
        query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        params.push(pagination.limit, (pagination.page - 1) * pagination.limit);
        
        const result = await db.query(query, params);
        
        // Obtener total de registros para paginación
        const countQuery = query.replace(/SELECT \*/, 'SELECT COUNT(*)')
          .replace(/ORDER BY.*$/, '')
          .replace(/LIMIT.*$/, '');
        const countResult = await db.query(countQuery, params.slice(0, -2));
        
        return {
          logs: result.rows,
          pagination: {
            page: pagination.page,
            limit: pagination.limit,
            total: parseInt(countResult.rows[0].count),
            pages: Math.ceil(countResult.rows[0].count / pagination.limit)
          }
        };
      }, 300); // Cache por 5 minutos
      
    } catch (error) {
      console.error('Error obteniendo logs de auditoría:', error);
      throw error;
    }
  }

  // Generar reporte de auditoría
  async generateAuditReport(clientId, startDate, endDate, format = 'json') {
    try {
      const logs = await this.getLogs({
        clientId,
        startDate,
        endDate
      }, { page: 1, limit: 10000 }); // Límite alto para reporte
      
      // Estadísticas del reporte
      const stats = await this.generateAuditStats(logs.logs);
      
      const report = {
        period: { startDate, endDate },
        clientId,
        stats,
        logs: logs.logs,
        generatedAt: new Date().toISOString(),
        format
      };
      
      if (format === 'csv') {
        return this.convertReportToCSV(report);
      }
      
      return report;
      
    } catch (error) {
      console.error('Error generando reporte de auditoría:', error);
      throw error;
    }
  }

  // Generar estadísticas de auditoría
  async generateAuditStats(logs) {
    const stats = {
      totalEvents: logs.length,
      eventsByType: {},
      eventsByLevel: {},
      eventsByUser: {},
      eventsByResource: {},
      timelineStats: {}
    };
    
    logs.forEach(log => {
      // Por tipo
      stats.eventsByType[log.event_type] = (stats.eventsByType[log.event_type] || 0) + 1;
      
      // Por nivel
      stats.eventsByLevel[log.level] = (stats.eventsByLevel[log.level] || 0) + 1;
      
      // Por usuario
      if (log.user_id) {
        stats.eventsByUser[log.user_id] = (stats.eventsByUser[log.user_id] || 0) + 1;
      }
      
      // Por recurso
      if (log.resource) {
        stats.eventsByResource[log.resource] = (stats.eventsByResource[log.resource] || 0) + 1;
      }
      
      // Timeline por hora
      const hour = new Date(log.timestamp).getHours();
      stats.timelineStats[hour] = (stats.timelineStats[hour] || 0) + 1;
    });
    
    return stats;
  }

  // Verificar integridad de logs
  async verifyLogIntegrity(logId = null) {
    try {
      let query = 'SELECT id, checksum, timestamp FROM audit_logs';
      let params = [];
      
      if (logId) {
        query += ' WHERE id = $1';
        params.push(logId);
      } else {
        query += ' ORDER BY timestamp DESC LIMIT 1000'; // Últimos 1000 logs
      }
      
      const result = await db.query(query, params);
      const logs = result.rows;
      
      const integrityResults = [];
      
      for (const log of logs) {
        // Recalcular checksum
        const logData = { ...log };
        delete logData.checksum;
        const calculatedChecksum = this.generateChecksum(logData);
        
        const isValid = calculatedChecksum === log.checksum;
        
        integrityResults.push({
          logId: log.id,
          timestamp: log.timestamp,
          isValid,
          originalChecksum: log.checksum,
          calculatedChecksum
        });
        
        if (!isValid) {
          await this.logSystemError(
            new Error(`Log integrity violation detected for log: ${log.id}`),
            { logId: log.id, securityIssue: true }
          );
        }
      }
      
      const validLogs = integrityResults.filter(r => r.isValid).length;
      const invalidLogs = integrityResults.length - validLogs;
      
      return {
        totalChecked: integrityResults.length,
        validLogs,
        invalidLogs,
        integrityPercentage: (validLogs / integrityResults.length) * 100,
        details: integrityResults
      };
      
    } catch (error) {
      console.error('Error verificando integridad de logs:', error);
      throw error;
    }
  }

  // Métodos auxiliares
  generateLogId() {
    return `log_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  generateChecksum(logData) {
    // Crear string determinístico del log
    const dataString = JSON.stringify(logData, Object.keys(logData).sort());
    return crypto.createHash('sha256').update(dataString).digest('hex');
  }

  async saveLogToDB(logEntry) {
    try {
      await db.query(`
        INSERT INTO audit_logs (
          id, client_id, user_id, event_type, level, message, details,
          ip_address, user_agent, session_id, resource, resource_id,
          previous_values, new_values, timestamp, checksum
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      `, [
        logEntry.id, logEntry.clientId, logEntry.userId, logEntry.eventType,
        logEntry.level, logEntry.message, JSON.stringify(logEntry.details),
        logEntry.ipAddress, logEntry.userAgent, logEntry.sessionId,
        logEntry.resource, logEntry.resourceId,
        logEntry.previousValues ? JSON.stringify(logEntry.previousValues) : null,
        logEntry.newValues ? JSON.stringify(logEntry.newValues) : null,
        logEntry.timestamp, logEntry.checksum
      ]);
    } catch (error) {
      console.error('Error guardando log en BD:', error);
      throw error;
    }
  }

  async processAlerts(logEntry) {
    // Detectar patrones sospechosos
    if (logEntry.level === this.logLevels.SECURITY || 
        logEntry.eventType === this.eventTypes.SUSPICIOUS_ACTIVITY) {
      
      // Enviar notificación inmediata
      const notificationService = require('./notificationService');
      await notificationService.sendSystemAlert(logEntry.clientId, {
        title: 'Alerta de Seguridad',
        message: logEntry.message,
        priority: 'high',
        data: logEntry.details
      });
    }
    
    // Detectar múltiples intentos de login fallidos
    if (logEntry.eventType === this.eventTypes.USER_LOGIN && 
        logEntry.details.success === false) {
      await this.checkFailedLoginAttempts(logEntry);
    }
  }

  async checkFailedLoginAttempts(logEntry) {
    try {
      // Buscar intentos fallidos en la última hora
      const result = await db.query(`
        SELECT COUNT(*) as failed_attempts
        FROM audit_logs 
        WHERE event_type = $1 
          AND details->>'success' = 'false'
          AND ip_address = $2
          AND timestamp >= NOW() - INTERVAL '1 hour'
      `, [this.eventTypes.USER_LOGIN, logEntry.ipAddress]);
      
      const failedAttempts = parseInt(result.rows[0].failed_attempts);
      
      if (failedAttempts >= 5) {
        await this.logSuspiciousActivity(
          logEntry.clientId,
          'unknown',
          'Multiple failed login attempts',
          {
            ipAddress: logEntry.ipAddress,
            failedAttempts,
            timeWindow: '1 hour'
          },
          logEntry.ipAddress
        );
      }
    } catch (error) {
      console.error('Error verificando intentos de login:', error);
    }
  }

  async logToFile(logEntry) {
    try {
      const fs = require('fs').promises;
      const path = require('path');
      
      const logDir = path.join(__dirname, '../../logs');
      await fs.mkdir(logDir, { recursive: true });
      
      const logFile = path.join(logDir, `audit_${new Date().toISOString().split('T')[0]}.log`);
      const logLine = `[${logEntry.timestamp}] ${logEntry.level.toUpperCase()} ${logEntry.eventType}: ${logEntry.message}\n`;
      
      await fs.appendFile(logFile, logLine);
    } catch (error) {
      console.error('Error escribiendo log a archivo:', error);
    }
  }

  async emergencyLog(eventData, error) {
    try {
      const fs = require('fs').promises;
      const path = require('path');
      
      const emergencyLog = path.join(__dirname, '../../logs/emergency.log');
      const logEntry = {
        timestamp: new Date().toISOString(),
        originalEvent: eventData,
        error: error.message,
        stack: error.stack
      };
      
      await fs.appendFile(emergencyLog, JSON.stringify(logEntry) + '\n');
    } catch (emergencyError) {
      console.error('Error crítico en emergency log:', emergencyError);
    }
  }

  convertReportToCSV(report) {
    let csv = 'Timestamp,Event Type,Level,User ID,Resource,Message,IP Address\n';
    
    report.logs.forEach(log => {
      const row = [
        log.timestamp,
        log.event_type,
        log.level,
        log.user_id || '',
        log.resource || '',
        log.message.replace(/,/g, ';'),
        log.ip_address || ''
      ].join(',');
      
      csv += row + '\n';
    });
    
    return csv;
  }

  // =====================================================
  // WEBSOCKET INTEGRATION METHODS
  // =====================================================

  // Configurar servicio de notificaciones
  setNotificationService(notificationService) {
    this.notificationService = notificationService;
    console.log('🔗 NotificationService configurado en AuditLogService');
  }

  // Enviar notificación WebSocket para eventos importantes
  async sendWebSocketNotification(logEntry) {
    try {
      if (!this.notificationService) {
        console.warn('⚠️ NotificationService no configurado, omitiendo notificación WebSocket');
        return;
      }

      // Solo enviar notificaciones para eventos importantes
      if (this.shouldNotifyWebSocket(logEntry)) {
        const notification = {
          type: 'audit_event',
          title: this.getNotificationTitle(logEntry),
          message: logEntry.message,
          level: logEntry.level,
          eventType: logEntry.eventType,
          timestamp: logEntry.timestamp,
          userId: logEntry.userId,
          resource: logEntry.resource,
          details: this.sanitizeDetailsForNotification(logEntry.details)
        };

        // Enviar a cliente específico si existe, sino broadcast
        if (logEntry.clientId && logEntry.clientId !== 'system') {
          await this.notificationService.sendNotification(logEntry.clientId, notification);
        } else {
          // Broadcast a todos los clientes conectados (solo para eventos críticos)
          if (logEntry.level === this.logLevels.CRITICAL || logEntry.level === this.logLevels.SECURITY) {
            await this.notificationService.broadcastNotification(notification);
          }
        }

        console.log(`📡 Notificación WebSocket enviada para: ${logEntry.eventType}`);
      }
    } catch (error) {
      console.error('❌ Error enviando notificación WebSocket:', error);
      // No re-throw para evitar interrumpir el proceso de auditoría
    }
  }

  // Determinar si un evento debe generar notificación WebSocket
  shouldNotifyWebSocket(logEntry) {
    // Notificar para eventos críticos y de seguridad
    if (logEntry.level === this.logLevels.CRITICAL || logEntry.level === this.logLevels.SECURITY) {
      return true;
    }

    // Notificar para ciertos tipos de eventos importantes
    const notifiableEvents = [
      this.eventTypes.USER_LOGIN,
      this.eventTypes.USER_LOGOUT,
      this.eventTypes.USER_CREATED,
      this.eventTypes.USER_DELETED,
      this.eventTypes.BACKUP_CREATED,
      this.eventTypes.BACKUP_RESTORED,
      this.eventTypes.SYSTEM_ERROR,
      this.eventTypes.PERMISSION_DENIED,
      this.eventTypes.SUSPICIOUS_ACTIVITY
    ];

    return notifiableEvents.includes(logEntry.eventType);
  }

  // Generar título apropiado para la notificación
  getNotificationTitle(logEntry) {
    const titleMap = {
      [this.logLevels.CRITICAL]: '🚨 Evento Crítico',
      [this.logLevels.SECURITY]: '🔐 Alerta de Seguridad',
      [this.logLevels.ERROR]: '❌ Error del Sistema',
      [this.logLevels.WARNING]: '⚠️ Advertencia',
      [this.logLevels.INFO]: 'ℹ️ Información'
    };

    return titleMap[logEntry.level] || '📝 Evento de Auditoría';
  }

  // Sanitizar detalles para notificación (remover información sensible)
  sanitizeDetailsForNotification(details) {
    const sanitized = { ...details };
    
    // Remover información sensible
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'credential'];
    
    Object.keys(sanitized).forEach(key => {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[REDACTED]';
      }
    });

    return sanitized;
  }

  // Enviar evento de auditoría en tiempo real a dashboard
  async sendAuditEventToDashboard(eventData) {
    try {
      if (!this.notificationService) return;

      const dashboardEvent = {
        type: 'audit_dashboard_update',
        event: {
          timestamp: eventData.timestamp,
          eventType: eventData.eventType,
          level: eventData.level,
          message: eventData.message,
          userId: eventData.userId,
          resource: eventData.resource
        }
      };

      // Enviar a clientes de dashboard
      await this.notificationService.broadcastToClients('dashboard', dashboardEvent);
      
    } catch (error) {
      console.error('❌ Error enviando evento a dashboard:', error);
    }
  }

  // Método para testing - enviar notificación de prueba
  async sendTestNotification(clientId) {
    if (!this.notificationService) {
      throw new Error('NotificationService no configurado');
    }

    const testNotification = {
      type: 'audit_test',
      title: '🧪 Notificación de Prueba',
      message: 'Sistema de auditoría WebSocket funcionando correctamente',
      level: this.logLevels.INFO,
      timestamp: new Date().toISOString()
    };

    await this.notificationService.sendNotification(clientId, testNotification);
    console.log(`✅ Notificación de prueba enviada a cliente: ${clientId}`);
  }
}

// Singleton instance
const auditLogService = new AuditLogService();

module.exports = auditLogService;