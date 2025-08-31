// backend/API_CONTRACTS.js
module.exports = {
  ENDPOINTS: {
    // Dashboard
    dashboard: {
      stats: '/api/dashboard/stats',
      charts: '/api/dashboard/charts',
      alerts: '/api/dashboard/alerts'
    },
    
    // Inventario Avanzado
    inventory: {
      list: '/api/inventory/enhanced',
      create: '/api/inventory/enhanced',
      update: '/api/inventory/enhanced/:id',
      delete: '/api/inventory/enhanced/:id',
      alerts: '/api/inventory/alerts',
      predictions: '/api/inventory/predictions',
      reports: '/api/inventory/reports'
    },
    
    // Reportes
    reports: {
      dashboard: '/api/reports/dashboard',
      inventory: '/api/reports/inventory',
      sales: '/api/reports/sales',
      financial: '/api/reports/financial',
      export: '/api/reports/export/:type'
    },
    
    // CRM
    crm: {
      customers: '/api/crm/customers',
      analytics: '/api/crm/analytics',
      campaigns: '/api/crm/campaigns'
    }
  },

  RESPONSES: {
    DashboardStats: {
      totalRevenue: 0,
      todayRevenue: 0,
      inventoryAlerts: 0,
      ordersToday: 0,
      topProducts: [],
      lowStock: [],
      recentActivity: []
    },
    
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
        suggestedOrder: 0
      }
    }
  }
};