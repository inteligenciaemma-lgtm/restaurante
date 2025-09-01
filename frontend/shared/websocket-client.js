// frontend/shared/websocket-client.js
class WebSocketClient {
  constructor(clientId = 'anonymous') {
    this.clientId = clientId;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000; // 1 segundo inicial
    this.listeners = new Map();
    this.isConnected = false;
    
    this.connect();
  }

  connect() {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}?clientId=${this.clientId}`;
      
      console.log(`🔌 Conectando a WebSocket: ${wsUrl}`);
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('✅ WebSocket conectado');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;
        
        // Notificar a listeners
        this.emit('connected', { clientId: this.clientId });
        
        // Enviar ping cada 30 segundos para mantener la conexión
        this.startPingInterval();
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 Mensaje WebSocket recibido:', data);
          
          // Emitir evento basado en el tipo de mensaje
          this.emit(data.type || 'message', data);
        } catch (error) {
          console.error('❌ Error parseando mensaje WebSocket:', error);
        }
      };
      
      this.ws.onclose = (event) => {
        console.log('🔌 WebSocket desconectado:', event.code, event.reason);
        this.isConnected = false;
        this.stopPingInterval();
        
        // Intentar reconectar si no fue cierre intencional
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
        
        this.emit('disconnected', { code: event.code, reason: event.reason });
      };
      
      this.ws.onerror = (error) => {
        console.error('❌ Error en WebSocket:', error);
        this.emit('error', error);
      };
      
    } catch (error) {
      console.error('❌ Error conectando WebSocket:', error);
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Máximo número de intentos de reconexión alcanzado');
      return;
    }
    
    this.reconnectAttempts++;
    console.log(`🔄 Reintentando conexión en ${this.reconnectDelay}ms (intento ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      this.connect();
    }, this.reconnectDelay);
    
    // Incrementar delay exponencialmente
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000); // Máximo 30 segundos
  }

  startPingInterval() {
    this.pingInterval = setInterval(() => {
      if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
        this.send({
          type: 'ping',
          timestamp: new Date().toISOString()
        });
      }
    }, 30000); // Cada 30 segundos
  }

  stopPingInterval() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  send(data) {
    if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
      return true;
    } else {
      console.warn('⚠️ WebSocket no está conectado, no se puede enviar mensaje');
      return false;
    }
  }

  // Sistema de eventos
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`❌ Error ejecutando callback para evento '${event}':`, error);
        }
      });
    }
  }

  // Cerrar conexión
  disconnect() {
    if (this.ws) {
      this.stopPingInterval();
      this.ws.close(1000, 'Desconexión intencional');
    }
  }

  // Obtener estado de conexión
  getConnectionState() {
    return {
      isConnected: this.isConnected,
      readyState: this.ws ? this.ws.readyState : WebSocket.CLOSED,
      clientId: this.clientId,
      reconnectAttempts: this.reconnectAttempts
    };
  }
}

// Sistema de notificaciones específico para GastroPyme
class GastroPymeNotifications extends WebSocketClient {
  constructor(clientId) {
    super(clientId);
    
    // Configurar listeners específicos
    this.on('notification', (data) => this.handleNotification(data));
    this.on('inventory_alert', (data) => this.handleInventoryAlert(data));
    this.on('order_update', (data) => this.handleOrderUpdate(data));
    this.on('system_alert', (data) => this.handleSystemAlert(data));
  }

  handleNotification(data) {
    // Mostrar notificación en la UI
    this.showToast(data);
    
    // Guardar en local storage para historial
    this.saveToHistory(data);
  }

  handleInventoryAlert(data) {
    console.log('📦 Alerta de inventario:', data);
    
    // Mostrar alerta específica de inventario
    this.showToast({
      ...data,
      type: 'warning',
      title: 'Alerta de Inventario',
      duration: 10000 // 10 segundos para alertas importantes
    });
  }

  handleOrderUpdate(data) {
    console.log('🍽️ Actualización de pedido:', data);
    
    // Actualizar UI de órdenes si está visible
    if (window.updateOrdersUI) {
      window.updateOrdersUI(data);
    }
    
    this.showToast({
      ...data,
      type: 'info',
      title: 'Pedido Actualizado'
    });
  }

  handleSystemAlert(data) {
    console.log('🚨 Alerta del sistema:', data);
    
    this.showToast({
      ...data,
      type: 'error',
      title: 'Alerta del Sistema',
      duration: 15000 // 15 segundos para alertas críticas
    });
  }

  showToast(notification) {
    // Crear elemento toast si no existe el contenedor
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toast-container';
      toastContainer.className = 'toast-container';
      toastContainer.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        max-width: 400px;
      `;
      document.body.appendChild(toastContainer);
    }

    // Crear toast
    const toast = document.createElement('div');
    toast.className = `toast toast-${notification.type || 'info'}`;
    toast.style.cssText = `
      background: ${this.getToastColor(notification.type)};
      color: white;
      padding: 15px 20px;
      margin: 10px 0;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideInRight 0.3s ease-out;
      cursor: pointer;
      position: relative;
      overflow: hidden;
    `;

    toast.innerHTML = `
      <div style="font-weight: bold; margin-bottom: 5px;">
        ${notification.title || 'Notificación'}
      </div>
      <div style="font-size: 14px; opacity: 0.9;">
        ${notification.message || notification.body || 'Sin mensaje'}
      </div>
      <div style="font-size: 12px; opacity: 0.7; margin-top: 5px;">
        ${new Date(notification.timestamp || Date.now()).toLocaleTimeString()}
      </div>
      <button style="
        position: absolute;
        top: 5px;
        right: 10px;
        background: none;
        border: none;
        color: white;
        font-size: 18px;
        cursor: pointer;
        opacity: 0.7;
      ">×</button>
    `;

    // Agregar evento de cierre
    toast.querySelector('button').onclick = () => {
      toast.style.animation = 'slideOutRight 0.3s ease-in';
      setTimeout(() => toast.remove(), 300);
    };

    // Auto-remover después de un tiempo
    const duration = notification.duration || 5000;
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'slideOutRight 0.3s ease-in';
        setTimeout(() => toast.remove(), 300);
      }
    }, duration);

    // Agregar toast al contenedor
    toastContainer.appendChild(toast);

    // Limitar número de toasts visibles
    const toasts = toastContainer.children;
    if (toasts.length > 5) {
      toasts[0].remove();
    }
  }

  getToastColor(type) {
    const colors = {
      success: '#10B981',
      error: '#EF4444',
      warning: '#F59E0B',
      info: '#3B82F6',
      default: '#6B7280'
    };
    return colors[type] || colors.default;
  }

  saveToHistory(notification) {
    try {
      const history = JSON.parse(localStorage.getItem('gastropyme_notifications') || '[]');
      history.unshift({
        ...notification,
        received_at: new Date().toISOString()
      });
      
      // Mantener solo las últimas 100 notificaciones
      const trimmedHistory = history.slice(0, 100);
      localStorage.setItem('gastropyme_notifications', JSON.stringify(trimmedHistory));
    } catch (error) {
      console.error('❌ Error guardando notificación en historial:', error);
    }
  }

  getNotificationHistory() {
    try {
      return JSON.parse(localStorage.getItem('gastropyme_notifications') || '[]');
    } catch (error) {
      console.error('❌ Error leyendo historial de notificaciones:', error);
      return [];
    }
  }
}

// Agregar CSS para animaciones
if (!document.getElementById('websocket-styles')) {
  const style = document.createElement('style');
  style.id = 'websocket-styles';
  style.textContent = `
    @keyframes slideInRight {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOutRight {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
    
    .toast-container {
      pointer-events: none;
    }
    
    .toast {
      pointer-events: auto;
    }
  `;
  document.head.appendChild(style);
}

// Hacer disponible globalmente
window.WebSocketClient = WebSocketClient;
window.GastroPymeNotifications = GastroPymeNotifications;