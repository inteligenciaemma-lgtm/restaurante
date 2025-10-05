// backend/routes/api/notifications.js
const express = require('express');
const WebSocket = require('ws');
const router = express.Router();
const notificationService = require('../../services/enhanced/notificationService');

// WebSocket será inicializado desde server.js principal para evitar conflictos de puerto

// GET /api/notifications/unread/:clientId - Obtener notificaciones no leídas
router.get('/unread/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const notifications = await notificationService.getUnreadNotifications(clientId);
    
    res.json({
      success: true,
      data: notifications,
      count: notifications.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/notifications/read/:notificationId - Marcar como leída
router.post('/read/:notificationId', async (req, res) => {
  try {
    const { notificationId } = req.params;
    const { clientId } = req.body;
    
    const success = await notificationService.markAsRead(notificationId, clientId);
    
    res.json({
      success,
      message: success ? 'Notificación marcada como leída' : 'Error marcando notificación'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/notifications/read-all/:clientId - Marcar todas como leídas
router.post('/read-all/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const success = await notificationService.markAllAsRead(clientId);
    
    res.json({
      success,
      message: success ? 'Todas las notificaciones marcadas como leídas' : 'Error marcando notificaciones'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/notifications/send - Enviar notificación (para testing)
router.post('/send', async (req, res) => {
  try {
    const { clientId, type, title, message, priority, data } = req.body;
    
    const notification = await notificationService.sendNotification(clientId, {
      type,
      title,
      message,
      priority,
      data
    });
    
    res.json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/notifications/stats - Estadísticas del servicio
router.get('/stats', (req, res) => {
  try {
    const stats = notificationService.getStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;