// ================================================
// GASTROPYME ENHANCED WEBSOCKET SERVICE
// Notificaciones en tiempo real mejoradas según Plan QA
// ================================================

const WebSocket = require('ws');
const crypto = require('crypto');
const { sanitizeLogData } = require('./encryption/data-protection');

class EnhancedWebSocketService {
    constructor() {
        this.connections = new Map(); // clientId -> Set of WebSocket connections
        this.rooms = new Map();       // room -> Set of connections
        this.pingInterval = null;
        this.cleanupInterval = null;
        this.stats = {
            totalConnections: 0,
            activeConnections: 0,
            messagesPerMinute: 0,
            messageCount: 0,
            startTime: Date.now()
        };
        
        this.setupPeriodicTasks();
    }

    /**
     * Inicializar servidor WebSocket
     * @param {http.Server} server - Servidor HTTP
     */
    initialize(server) {
        this.wss = new WebSocket.Server({ 
            server,
            path: '/ws',
            perMessageDeflate: {
                zlibDeflateOptions: {
                    threshold: 1024, // Solo comprimir mensajes > 1KB
                },
            }
        });

        this.wss.on('connection', (ws, req) => this.handleConnection(ws, req));
        console.log('🔌 Enhanced WebSocket server initialized');
    }

    /**
     * Manejar nueva conexión WebSocket
     * @param {WebSocket} ws - Conexión WebSocket
     * @param {IncomingMessage} req - Request HTTP
     */
    handleConnection(ws, req) {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const clientId = url.searchParams.get('clientId') || 'anonymous';
        const sessionId = url.searchParams.get('sessionId') || crypto.randomUUID();
        const userRole = url.searchParams.get('role') || 'guest';
        
        // Metadatos de conexión
        ws.metadata = {
            clientId,
            sessionId,
            userRole,
            connectedAt: new Date(),
            lastPing: Date.now(),
            messagesReceived: 0,
            messagesSent: 0,
            ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress
        };

        // Registrar conexión
        this.addConnection(clientId, ws);
        
        console.log(`🔌 WebSocket connected: Client ${clientId}, Session ${sessionId}, Role ${userRole}`);

        // Enviar mensaje de bienvenida
        this.sendToConnection(ws, {
            type: 'connection_established',
            data: {
                sessionId,
                serverTime: new Date().toISOString(),
                features: ['real_time_notifications', 'order_updates', 'inventory_alerts']
            }
        });

        // Configurar event handlers
        ws.on('message', (message) => this.handleMessage(ws, message));
        ws.on('close', (code, reason) => this.handleDisconnection(ws, code, reason));
        ws.on('error', (error) => this.handleError(ws, error));
        ws.on('pong', () => this.handlePong(ws));

        // Actualizar estadísticas
        this.stats.totalConnections++;
        this.updateActiveConnections();
    }

    /**
     * Procesar mensaje recibido
     * @param {WebSocket} ws - Conexión WebSocket
     * @param {Buffer} message - Mensaje recibido
     */
    handleMessage(ws, message) {
        try {
            const data = JSON.parse(message.toString());
            const { type, payload, timestamp } = data;

            // Actualizar estadísticas
            ws.metadata.messagesReceived++;
            ws.metadata.lastPing = Date.now();
            this.stats.messageCount++;

            // Log para debugging (datos sanitizados)
            console.log(`📨 WS Message from ${ws.metadata.clientId}:`, 
                sanitizeLogData({ type, payload: typeof payload }));

            // Procesar según tipo de mensaje
            switch (type) {
                case 'ping':
                    this.sendToConnection(ws, {
                        type: 'pong',
                        data: { timestamp: new Date().toISOString() }
                    });
                    break;

                case 'subscribe_to_room':
                    this.subscribeToRoom(ws, payload.room);
                    break;

                case 'unsubscribe_from_room':
                    this.unsubscribeFromRoom(ws, payload.room);
                    break;

                case 'pos_order_update':
                    this.handlePosOrderUpdate(ws, payload);
                    break;

                case 'inventory_check':
                    this.handleInventoryCheck(ws, payload);
                    break;

                case 'user_activity':
                    this.handleUserActivity(ws, payload);
                    break;

                default:
                    this.sendToConnection(ws, {
                        type: 'error',
                        data: { message: 'Unknown message type', type }
                    });
            }

        } catch (error) {
            console.error('❌ Error processing WebSocket message:', error);
            this.sendToConnection(ws, {
                type: 'error',
                data: { message: 'Invalid message format' }
            });
        }
    }

    /**
     * Procesar actualización de orden POS
     * @param {WebSocket} ws - Conexión que envía
     * @param {Object} payload - Datos de la orden
     */
    handlePosOrderUpdate(ws, payload) {
        const { orderId, status, tableNumber } = payload;
        const clientId = ws.metadata.clientId;

        // Notificar a todas las conexiones del cliente
        this.broadcastToClient(clientId, {
            type: 'order_status_changed',
            data: {
                orderId,
                status,
                tableNumber,
                timestamp: new Date().toISOString(),
                updatedBy: ws.metadata.sessionId
            }
        });

        // Notificar a la cocina si es relevante
        if (status === 'pending') {
            this.broadcastToRoom(`kitchen_${clientId}`, {
                type: 'new_order_kitchen',
                data: { orderId, tableNumber, timestamp: new Date().toISOString() }
            });
        }
    }

    /**
     * Procesar verificación de inventario
     * @param {WebSocket} ws - Conexión que envía
     * @param {Object} payload - Datos del inventario
     */
    handleInventoryCheck(ws, payload) {
        const { ingredientId, currentStock, minimumStock } = payload;
        const clientId = ws.metadata.clientId;

        // Si stock está bajo, notificar a administradores
        if (currentStock <= minimumStock) {
            this.broadcastToClientByRole(clientId, ['admin', 'gerente'], {
                type: 'inventory_low_stock',
                data: {
                    ingredientId,
                    currentStock,
                    minimumStock,
                    severity: currentStock === 0 ? 'critical' : 'warning',
                    timestamp: new Date().toISOString()
                }
            });
        }
    }

    /**
     * Procesar actividad de usuario
     * @param {WebSocket} ws - Conexión que envía
     * @param {Object} payload - Datos de actividad
     */
    handleUserActivity(ws, payload) {
        const { action, module } = payload;
        const clientId = ws.metadata.clientId;

        // Broadcast a otras sesiones del usuario para sincronización
        this.broadcastToClient(clientId, {
            type: 'user_activity_sync',
            data: {
                sessionId: ws.metadata.sessionId,
                action,
                module,
                timestamp: new Date().toISOString()
            }
        }, ws); // Excluir el sender
    }

    /**
     * Manejar desconexión
     * @param {WebSocket} ws - Conexión cerrada
     * @param {number} code - Código de cierre
     * @param {string} reason - Razón del cierre
     */
    handleDisconnection(ws, code, reason) {
        const { clientId, sessionId } = ws.metadata;
        console.log(`🔌 WebSocket disconnected: ${clientId}/${sessionId} - Code: ${code}`);

        this.removeConnection(clientId, ws);
        this.updateActiveConnections();
    }

    /**
     * Manejar errores de WebSocket
     * @param {WebSocket} ws - Conexión con error
     * @param {Error} error - Error ocurrido
     */
    handleError(ws, error) {
        console.error(`❌ WebSocket error for ${ws.metadata?.clientId}:`, error.message);
    }

    /**
     * Manejar respuesta pong
     * @param {WebSocket} ws - Conexión que respondió
     */
    handlePong(ws) {
        ws.metadata.lastPing = Date.now();
    }

    /**
     * Agregar conexión al registro
     * @param {string} clientId - ID del cliente
     * @param {WebSocket} ws - Conexión WebSocket
     */
    addConnection(clientId, ws) {
        if (!this.connections.has(clientId)) {
            this.connections.set(clientId, new Set());
        }
        this.connections.get(clientId).add(ws);
    }

    /**
     * Remover conexión del registro
     * @param {string} clientId - ID del cliente
     * @param {WebSocket} ws - Conexión WebSocket
     */
    removeConnection(clientId, ws) {
        const clientConnections = this.connections.get(clientId);
        if (clientConnections) {
            clientConnections.delete(ws);
            if (clientConnections.size === 0) {
                this.connections.delete(clientId);
            }
        }

        // Remover de rooms
        this.rooms.forEach((connections, room) => {
            connections.delete(ws);
            if (connections.size === 0) {
                this.rooms.delete(room);
            }
        });
    }

    /**
     * Suscribir conexión a una sala
     * @param {WebSocket} ws - Conexión WebSocket
     * @param {string} room - Nombre de la sala
     */
    subscribeToRoom(ws, room) {
        if (!this.rooms.has(room)) {
            this.rooms.set(room, new Set());
        }
        this.rooms.get(room).add(ws);
        
        this.sendToConnection(ws, {
            type: 'room_subscribed',
            data: { room }
        });

        console.log(`📡 Client ${ws.metadata.clientId} subscribed to room: ${room}`);
    }

    /**
     * Desuscribir conexión de una sala
     * @param {WebSocket} ws - Conexión WebSocket
     * @param {string} room - Nombre de la sala
     */
    unsubscribeFromRoom(ws, room) {
        const roomConnections = this.rooms.get(room);
        if (roomConnections) {
            roomConnections.delete(ws);
            if (roomConnections.size === 0) {
                this.rooms.delete(room);
            }
        }

        this.sendToConnection(ws, {
            type: 'room_unsubscribed',
            data: { room }
        });
    }

    /**
     * Enviar mensaje a una conexión específica
     * @param {WebSocket} ws - Conexión destino
     * @param {Object} message - Mensaje a enviar
     */
    sendToConnection(ws, message) {
        if (ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(JSON.stringify({
                    ...message,
                    timestamp: new Date().toISOString()
                }));
                ws.metadata.messagesSent++;
            } catch (error) {
                console.error('❌ Error sending WebSocket message:', error);
            }
        }
    }

    /**
     * Broadcast a todas las conexiones de un cliente
     * @param {string} clientId - ID del cliente
     * @param {Object} message - Mensaje a enviar
     * @param {WebSocket} excludeConnection - Conexión a excluir (opcional)
     */
    broadcastToClient(clientId, message, excludeConnection = null) {
        const clientConnections = this.connections.get(clientId);
        if (!clientConnections) return 0;

        let sentCount = 0;
        clientConnections.forEach(ws => {
            if (ws !== excludeConnection) {
                this.sendToConnection(ws, message);
                sentCount++;
            }
        });

        return sentCount;
    }

    /**
     * Broadcast a conexiones de un cliente por role
     * @param {string} clientId - ID del cliente
     * @param {Array} roles - Roles permitidos
     * @param {Object} message - Mensaje a enviar
     */
    broadcastToClientByRole(clientId, roles, message) {
        const clientConnections = this.connections.get(clientId);
        if (!clientConnections) return 0;

        let sentCount = 0;
        clientConnections.forEach(ws => {
            if (roles.includes(ws.metadata.userRole)) {
                this.sendToConnection(ws, message);
                sentCount++;
            }
        });

        return sentCount;
    }

    /**
     * Broadcast a una sala específica
     * @param {string} room - Nombre de la sala
     * @param {Object} message - Mensaje a enviar
     */
    broadcastToRoom(room, message) {
        const roomConnections = this.rooms.get(room);
        if (!roomConnections) return 0;

        let sentCount = 0;
        roomConnections.forEach(ws => {
            this.sendToConnection(ws, message);
            sentCount++;
        });

        return sentCount;
    }

    /**
     * Configurar tareas periódicas
     */
    setupPeriodicTasks() {
        // Ping/pong para mantener conexiones vivas
        this.pingInterval = setInterval(() => {
            this.connections.forEach((clientConnections) => {
                clientConnections.forEach(ws => {
                    if (ws.readyState === WebSocket.OPEN) {
                        const timeSinceLastPing = Date.now() - ws.metadata.lastPing;
                        
                        // Si no hay respuesta en 60 segundos, cerrar conexión
                        if (timeSinceLastPing > 60000) {
                            console.log(`⏰ Closing inactive connection: ${ws.metadata.clientId}`);
                            ws.terminate();
                        } else {
                            ws.ping();
                        }
                    }
                });
            });
        }, 30000); // Ping cada 30 segundos

        // Limpiar conexiones muertas
        this.cleanupInterval = setInterval(() => {
            this.cleanupDeadConnections();
            this.updateActiveConnections();
        }, 60000); // Cleanup cada minuto

        // Reset contador de mensajes por minuto
        setInterval(() => {
            this.stats.messagesPerMinute = this.stats.messageCount;
            this.stats.messageCount = 0;
        }, 60000);
    }

    /**
     * Limpiar conexiones muertas
     */
    cleanupDeadConnections() {
        let cleaned = 0;
        
        this.connections.forEach((clientConnections, clientId) => {
            const deadConnections = [];
            
            clientConnections.forEach(ws => {
                if (ws.readyState !== WebSocket.OPEN) {
                    deadConnections.push(ws);
                }
            });

            deadConnections.forEach(ws => {
                this.removeConnection(clientId, ws);
                cleaned++;
            });
        });

        if (cleaned > 0) {
            console.log(`🧹 Cleaned ${cleaned} dead WebSocket connections`);
        }
    }

    /**
     * Actualizar contador de conexiones activas
     */
    updateActiveConnections() {
        let active = 0;
        this.connections.forEach(clientConnections => {
            clientConnections.forEach(ws => {
                if (ws.readyState === WebSocket.OPEN) {
                    active++;
                }
            });
        });
        this.stats.activeConnections = active;
    }

    /**
     * Obtener estadísticas del servicio
     * @returns {Object} - Estadísticas actuales
     */
    getStats() {
        return {
            ...this.stats,
            clients: this.connections.size,
            rooms: this.rooms.size,
            uptime: Date.now() - this.stats.startTime
        };
    }

    /**
     * Notificar cambio de orden
     * @param {string} clientId - ID del cliente
     * @param {Object} orderData - Datos de la orden
     */
    notifyOrderChange(clientId, orderData) {
        return this.broadcastToClient(clientId, {
            type: 'order_updated',
            data: orderData
        });
    }

    /**
     * Notificar alerta de inventario
     * @param {string} clientId - ID del cliente
     * @param {Object} inventoryData - Datos del inventario
     */
    notifyInventoryAlert(clientId, inventoryData) {
        return this.broadcastToClientByRole(clientId, ['admin', 'gerente'], {
            type: 'inventory_alert',
            data: inventoryData
        });
    }

    /**
     * Cerrar servicio
     */
    close() {
        if (this.pingInterval) clearInterval(this.pingInterval);
        if (this.cleanupInterval) clearInterval(this.cleanupInterval);
        
        if (this.wss) {
            this.wss.close();
        }
        
        console.log('🔌 Enhanced WebSocket service closed');
    }
}

// Crear instancia única
const enhancedWebSocketService = new EnhancedWebSocketService();

module.exports = enhancedWebSocketService;