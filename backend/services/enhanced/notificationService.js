// backend/services/enhanced/notificationService.js
const db = require('../../config/database');
const cache = require('../../utils/cache');

class NotificationService {
  constructor() {
    this.subscribers = new Map(); // clientId -> [connections]
    this.notificationQueue = new Map(); // clientId -> [notifications]
  }

  // Suscribir cliente para notificaciones
  subscribe(clientId, connection) {
    if (!this.subscribers.has(clientId)) {
      this.subscribers.set(clientId, []);
    }
    
    this.subscribers.get(clientId).push(connection);
    console.log(`📡 Cliente ${clientId} suscrito a notificaciones`);
    
    // Enviar notificaciones pendientes
    this.sendPendingNotifications(clientId);
    
    // Cleanup cuando se desconecta
    connection.on('close', () => {
      this.unsubscribe(clientId, connection);
    });
  }

  // Desuscribir cliente
  unsubscribe(clientId, connection) {
    if (this.subscribers.has(clientId)) {
      const connections = this.subscribers.get(clientId);
      const index = connections.indexOf(connection);
      if (index > -1) {
        connections.splice(index, 1);
        console.log(`📡 Cliente ${clientId} desuscrito de notificaciones`);
      }
    }
  }

  // Enviar notificación a cliente específico
  async sendNotification(clientId, notification) {
    const enrichedNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      clientId,
      ...notification
    };

    // Guardar en BD
    await this.saveNotificationToDB(enrichedNotification);

    // Enviar a conexiones activas
    if (this.subscribers.has(clientId)) {
      const connections = this.subscribers.get(clientId);
      const message = JSON.stringify(enrichedNotification);
      
      connections.forEach(conn => {
        try {
          conn.send(message);
        } catch (error) {
          console.error('Error enviando notificación:', error);
        }
      });
    } else {
      // Guardar para envío posterior
      if (!this.notificationQueue.has(clientId)) {
        this.notificationQueue.set(clientId, []);
      }
      this.notificationQueue.get(clientId).push(enrichedNotification);
    }

    return enrichedNotification;
  }

  // Enviar notificaciones pendientes
  sendPendingNotifications(clientId) {
    if (this.notificationQueue.has(clientId)) {
      const pending = this.notificationQueue.get(clientId);
      const connections = this.subscribers.get(clientId);
      
      pending.forEach(notification => {
        const message = JSON.stringify(notification);
        connections.forEach(conn => {
          try {
            conn.send(message);
          } catch (error) {
            console.error('Error enviando notificación pendiente:', error);
          }
        });
      });
      
      // Limpiar cola
      this.notificationQueue.set(clientId, []);
    }
  }

  // Guardar notificación en BD
  async saveNotificationToDB(notification) {
    try {
      await db.query(`
        INSERT INTO notifications (
          id, client_id, type, title, message, priority, 
          data, created_at, is_read
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [
        notification.id,
        notification.clientId,
        notification.type,
        notification.title,
        notification.message,
        notification.priority || 'normal',
        JSON.stringify(notification.data || {}),
        notification.timestamp,
        false
      ]);
    } catch (error) {
      console.error('Error guardando notificación:', error);
    }
  }

  // Notificaciones específicas del sistema
  async sendInventoryAlert(clientId, item) {
    return await this.sendNotification(clientId, {
      type: 'inventory_alert',
      priority: 'high',
      title: 'Alerta de Inventario',
      message: `Stock bajo en ${item.name}: ${item.quantity} unidades`,
      data: { item },
      actions: [
        { label: 'Ver Inventario', action: 'navigate', target: '/inventario' },
        { label: 'Realizar Pedido', action: 'order', itemId: item.id }
      ]
    });
  }

  async sendOrderUpdate(clientId, order) {
    return await this.sendNotification(clientId, {
      type: 'order_update',
      priority: 'normal',
      title: 'Actualización de Orden',
      message: `Orden #${order.number} cambió a ${order.status}`,
      data: { order },
      actions: [
        { label: 'Ver Orden', action: 'navigate', target: `/pos/orders/${order.id}` }
      ]
    });
  }

  async sendRevenueAlert(clientId, data) {
    return await this.sendNotification(clientId, {
      type: 'revenue_alert',
      priority: 'normal',
      title: 'Meta de Ventas',
      message: `¡Felicidades! Has alcanzado ${data.percentage}% de la meta diaria`,
      data,
      actions: [
        { label: 'Ver Reportes', action: 'navigate', target: '/reportes' }
      ]
    });
  }

  async sendSystemAlert(clientId, alert) {
    return await this.sendNotification(clientId, {
      type: 'system_alert',
      priority: alert.priority || 'normal',
      title: alert.title,
      message: alert.message,
      data: alert.data || {}
    });
  }

  // Obtener notificaciones no leídas
  async getUnreadNotifications(clientId) {
    try {
      const result = await db.query(`
        SELECT * FROM notifications 
        WHERE client_id = $1 AND is_read = false 
        ORDER BY created_at DESC
        LIMIT 50
      `, [clientId]);
      
      return result.rows;
    } catch (error) {
      console.error('Error obteniendo notificaciones:', error);
      return [];
    }
  }

  // Marcar notificación como leída
  async markAsRead(notificationId, clientId) {
    try {
      await db.query(`
        UPDATE notifications 
        SET is_read = true, read_at = NOW()
        WHERE id = $1 AND client_id = $2
      `, [notificationId, clientId]);
      
      return true;
    } catch (error) {
      console.error('Error marcando notificación como leída:', error);
      return false;
    }
  }

  // Marcar todas como leídas
  async markAllAsRead(clientId) {
    try {
      await db.query(`
        UPDATE notifications 
        SET is_read = true, read_at = NOW()
        WHERE client_id = $1 AND is_read = false
      `, [clientId]);
      
      return true;
    } catch (error) {
      console.error('Error marcando todas las notificaciones como leídas:', error);
      return false;
    }
  }

  // =====================================================
  // BROADCAST METHODS FOR AUDIT INTEGRATION
  // =====================================================

  // Broadcast a todos los clientes conectados
  async broadcastNotification(notification) {
    try {
      const enrichedNotification = {
        id: `broadcast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        ...notification
      };

      // Enviar a todos los clientes suscritos
      for (const [clientId, connections] of this.subscribers.entries()) {
        for (const connection of connections) {
          if (connection.readyState === 1) { // WebSocket OPEN
            try {
              connection.send(JSON.stringify(enrichedNotification));
            } catch (error) {
              console.error(`❌ Error enviando broadcast a ${clientId}:`, error);
            }
          }
        }
      }

      // Guardar en BD como notificación global
      await this.saveBroadcastToDB(enrichedNotification);
      
      console.log(`📡 Broadcast enviado a ${this.subscribers.size} clientes`);
      return enrichedNotification;

    } catch (error) {
      console.error('❌ Error en broadcast notification:', error);
      throw error;
    }
  }

  // Broadcast a clientes específicos por tipo (ej: dashboard, pos, etc)
  async broadcastToClients(clientType, notification) {
    try {
      const filteredClients = Array.from(this.subscribers.keys())
        .filter(clientId => clientId.startsWith(clientType));

      for (const clientId of filteredClients) {
        await this.sendNotification(clientId, notification);
      }

      console.log(`📡 Broadcast enviado a ${filteredClients.length} clientes de tipo '${clientType}'`);
      return filteredClients.length;

    } catch (error) {
      console.error(`❌ Error en broadcast to clients '${clientType}':`, error);
      throw error;
    }
  }

  // Guardar broadcast en BD
  async saveBroadcastToDB(notification) {
    try {
      await db.query(`
        INSERT INTO notifications (
          id, client_id, type, title, message, data, priority, 
          created_at, is_broadcast, is_read
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), true, false)
      `, [
        notification.id,
        'broadcast', // clientId especial para broadcasts
        notification.type || 'broadcast',
        notification.title || 'Notificación del Sistema',
        notification.message || '',
        JSON.stringify(notification.data || {}),
        notification.priority || 'normal'
      ]);
    } catch (error) {
      console.error('Error guardando broadcast en BD:', error);
      // No throw para no interrumpir el broadcast
    }
  }

  // Obtener clientes conectados por tipo
  getConnectedClientsByType(clientType) {
    return Array.from(this.subscribers.keys())
      .filter(clientId => clientId.startsWith(clientType))
      .map(clientId => ({
        clientId,
        connections: this.subscribers.get(clientId).length,
        isActive: this.subscribers.get(clientId).some(conn => conn.readyState === 1)
      }));
  }

  // Estadísticas del servicio
  getStats() {
    const totalSubscribers = Array.from(this.subscribers.values())
      .reduce((total, connections) => total + connections.length, 0);
    
    const totalPending = Array.from(this.notificationQueue.values())
      .reduce((total, queue) => total + queue.length, 0);

    // Estadísticas por tipo de cliente
    const clientTypes = {};
    this.subscribers.forEach((connections, clientId) => {
      const type = clientId.split('_')[0];
      if (!clientTypes[type]) clientTypes[type] = 0;
      clientTypes[type]++;
    });

    return {
      activeClients: this.subscribers.size,
      totalConnections: totalSubscribers,
      pendingNotifications: totalPending,
      clientsByType: clientTypes,
      uptime: process.uptime()
    };
  }
}

// Singleton instance
const notificationService = new NotificationService();

module.exports = notificationService;