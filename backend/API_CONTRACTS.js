// backend/API_CONTRACTS.js - GastroPyme Enterprise API Contracts
module.exports = {
  ENDPOINTS: {
    // Dashboard Enterprise
    dashboard: {
      stats: '/api/dashboard/stats',
      charts: '/api/dashboard/charts',
      alerts: '/api/dashboard/alerts',
      realtime: '/api/dashboard/realtime',
      kpis: '/api/dashboard/kpis',
      notifications: '/api/dashboard/notifications'
    },
    
    // Inventario Avanzado con IA
    inventory: {
      list: '/api/inventory/enhanced',
      create: '/api/inventory/enhanced',
      update: '/api/inventory/enhanced/:id',
      delete: '/api/inventory/enhanced/:id',
      alerts: '/api/inventory/alerts',
      predictions: '/api/inventory/predictions',
      reports: '/api/inventory/reports',
      analytics: '/api/inventory/analytics',
      categories: '/api/inventory/categories',
      suppliers: '/api/inventory/suppliers',
      movements: '/api/inventory/movements',
      valuation: '/api/inventory/valuation'
    },
    
    // Reportes Avanzados
    reports: {
      dashboard: '/api/reports/dashboard',
      inventory: '/api/reports/inventory',
      sales: '/api/reports/sales',
      financial: '/api/reports/financial',
      export: '/api/reports/export/:type',
      advanced: '/api/reports/advanced',
      scheduled: '/api/reports/scheduled',
      custom: '/api/reports/custom'
    },
    
    // CRM Enterprise
    crm: {
      customers: '/api/crm/customers',
      analytics: '/api/crm/analytics',
      campaigns: '/api/crm/campaigns',
      segments: '/api/crm/segments',
      interactions: '/api/crm/interactions',
      loyalty: '/api/crm/loyalty'
    },

    // WebSocket & Notifications
    websocket: {
      connect: '/ws',
      notifications: '/api/notifications',
      broadcast: '/api/notifications/broadcast',
      history: '/api/notifications/history'
    },

    // Auditoría y Backup
    system: {
      audit: '/api/system/audit',
      backups: '/api/system/backups',
      health: '/api/system/health',
      metrics: '/api/system/metrics'
    }
  },

  RESPONSES: {
    // Dashboard Responses
    DashboardStats: {
      totalRevenue: 0,
      todayRevenue: 0,
      inventoryAlerts: 0,
      ordersToday: 0,
      topProducts: [],
      lowStock: [],
      recentActivity: [],
      growthRate: 0,
      averageOrder: 0,
      customersToday: 0
    },

    DashboardCharts: {
      salesChart: {
        labels: [],
        data: [],
        period: '7days'
      },
      inventoryChart: {
        categories: [],
        values: [],
        alerts: []
      },
      revenueChart: {
        daily: [],
        weekly: [],
        monthly: []
      }
    },

    // Inventory Responses
    InventoryItem: {
      id: null,
      name: '',
      category: '',
      quantity: 0,
      minStock: 0,
      maxStock: 0,
      price: 0,
      cost: 0,
      supplier: '',
      lastUpdated: null,
      status: '', // 'ok', 'low', 'critical', 'out'
      predictions: {
        daysUntilEmpty: 0,
        suggestedOrder: 0,
        confidence: 0,
        trend: '', // 'increasing', 'decreasing', 'stable'
        seasonalFactor: 1.0
      },
      analytics: {
        avgDailyUsage: 0,
        totalMovements: 0,
        lastMovement: null,
        turnoverRate: 0
      }
    },

    InventoryAlert: {
      id: null,
      itemId: null,
      itemName: '',
      alertType: '', // 'low_stock', 'out_of_stock', 'overstock'
      severity: '', // 'low', 'medium', 'high', 'critical'
      message: '',
      quantity: 0,
      minStock: 0,
      suggestedAction: '',
      createdAt: null,
      acknowledgedAt: null
    },

    InventoryPrediction: {
      itemId: null,
      itemName: '',
      currentStock: 0,
      predictedDemand: [],
      stockoutRisk: 0,
      reorderPoint: 0,
      economicOrderQuantity: 0,
      recommendations: []
    },

    // CRM Responses
    Customer: {
      id: null,
      name: '',
      email: '',
      phone: '',
      totalOrders: 0,
      totalSpent: 0,
      avgOrderValue: 0,
      lastOrderDate: null,
      loyaltyPoints: 0,
      segment: '', // 'new', 'regular', 'vip', 'churned'
      preferences: [],
      interactions: []
    },

    // Reports Responses
    Report: {
      id: null,
      title: '',
      type: '',
      format: '', // 'json', 'csv', 'pdf', 'excel'
      generatedAt: null,
      parameters: {},
      data: [],
      summary: {},
      charts: [],
      downloadUrl: null
    },

    // WebSocket Responses
    WebSocketMessage: {
      type: '',
      title: '',
      message: '',
      data: {},
      timestamp: null,
      clientId: '',
      priority: '', // 'low', 'normal', 'high', 'critical'
      actions: []
    },

    Notification: {
      id: null,
      type: '',
      title: '',
      message: '',
      data: {},
      priority: 'normal',
      isRead: false,
      createdAt: null,
      readAt: null,
      expiresAt: null,
      actions: []
    },

    // System Responses
    SystemHealth: {
      status: 'healthy', // 'healthy', 'warning', 'critical'
      uptime: 0,
      database: {
        status: 'connected',
        responseTime: 0,
        connections: 0
      },
      websocket: {
        status: 'active',
        connections: 0,
        messagesSent: 0
      },
      cache: {
        status: 'active',
        hitRate: 0,
        memoryUsage: 0
      }
    },

    AuditLog: {
      id: null,
      userId: null,
      action: '',
      resource: '',
      resourceId: null,
      details: {},
      ipAddress: '',
      userAgent: '',
      timestamp: null,
      severity: 'info' // 'info', 'warning', 'error', 'critical'
    },

    Backup: {
      id: null,
      type: '', // 'full', 'incremental', 'differential'
      status: '', // 'pending', 'in_progress', 'completed', 'failed'
      startTime: null,
      endTime: null,
      size: 0,
      location: '',
      checksum: '',
      metadata: {}
    }
  },

  // WebSocket Event Types
  WEBSOCKET_EVENTS: {
    // Connection events
    CONNECTION: 'connection',
    DISCONNECT: 'disconnect',
    PING: 'ping',
    PONG: 'pong',

    // Notification events
    NOTIFICATION: 'notification',
    INVENTORY_ALERT: 'inventory_alert',
    ORDER_UPDATE: 'order_update',
    SYSTEM_ALERT: 'system_alert',
    AUDIT_EVENT: 'audit_event',
    BACKUP_STATUS: 'backup_status',

    // Dashboard events
    DASHBOARD_UPDATE: 'dashboard_update',
    KPI_UPDATE: 'kpi_update',
    CHART_UPDATE: 'chart_update',

    // CRM events
    CUSTOMER_UPDATE: 'customer_update',
    CAMPAIGN_STATUS: 'campaign_status'
  },

  // API Response Codes
  STATUS_CODES: {
    SUCCESS: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503
  }
};