// backend/config/intelligence.js
// Configuración para el sistema de inteligencia GastroPyme

module.exports = {
  // Configuración de Jobs Nocturnos
  nightlyJobs: {
    timezone: 'America/Bogota', // Zona horaria de Colombia
    schedules: {
      crm: '0 1 * * *',        // 1:00 AM - CRM Auditor
      staffing: '0 2 * * *',   // 2:00 AM - Predicción de Personal  
      inventory: '0 3 * * *',  // 3:00 AM - Predicción de Inventario
      reporting: '0 4 * * *',  // 4:00 AM - Reportes Diarios
      strategic: '0 5 * * *'   // 5:00 AM - Asesor Estratégico
    },
    retryAttempts: 3,
    retryDelay: 5000, // 5 segundos
    maxExecutionTime: 1800000 // 30 minutos
  },

  // Configuración de Inteligencia Activa
  activeIntelligence: {
    upselling: {
      maxSuggestions: 3,
      minConfidenceScore: 0.3,
      historicalMonths: 3, // Meses de historial para análisis
      enablePredefinedRules: true,
      enableHistoricalAnalysis: true
    },
    
    fraudDetection: {
      riskThresholds: {
        low: 20,
        medium: 40, 
        high: 60,
        critical: 80
      },
      maxCancellationsPerHour: 5,
      maxDiscountPercent: 50,
      suspiciousHours: [23, 0, 1, 2, 3, 4, 5], // Horas fuera de operación normal
      rapidActionThreshold: 8, // Acciones sensibles en 30 min
      enableAutoBlock: false // Si true, bloquea automáticamente acciones críticas
    },
    
    waitTime: {
      defaultOccupationTime: 60, // Minutos por defecto
      peakHourMultiplier: 1.2,   // +20% en horas pico
      peakHours: {
        lunch: { start: 12, end: 14 },
        dinner: { start: 19, end: 21 }
      },
      minConfidenceDataPoints: 5, // Mínimo de datos para alta confianza
      maxEstimatedWait: 120 // Máximo tiempo estimado en minutos
    },
    
    inventory: {
      autoDeductOnOrderClose: true,
      requireStockValidation: true,
      lowStockThreshold: 10, // Unidades/kg para considerar "bajo"
      criticalStockDays: 1,  // Días de stock para considerar "crítico"
      safetyStockDays: 3     // Días de stock para generar sugerencia de compra
    }
  },

  // Configuración de Análisis Histórico
  analytics: {
    historicalDataRetention: {
      sales: 12, // Meses de ventas a conservar para análisis
      staffing: 8, // Semanas de datos de personal
      inventory: 6, // Meses de movimientos de inventario
      fraud: 24   // Meses de logs de auditoría
    },
    
    predictionAccuracy: {
      staffing: {
        minWeeksOfData: 4,
        maxWeeksOfData: 12,
        seasonalAdjustment: true
      },
      inventory: {
        minDaysOfData: 14,
        maxDaysOfData: 90,
        trendAnalysis: true
      }
    }
  },

  // Configuración de Notificaciones
  notifications: {
    fraudAlerts: {
      enabled: true,
      methods: ['email', 'push'], // 'email', 'sms', 'push', 'webhook'
      recipients: ['admin', 'supervisor'],
      criticalOnly: false // Si true, solo envía alertas críticas
    },
    
    inventoryAlerts: {
      enabled: true,
      methods: ['email'],
      recipients: ['admin', 'inventory_manager'],
      urgencyLevels: ['high', 'critical'] // Niveles que disparan notificación
    },
    
    staffingAlerts: {
      enabled: true,
      methods: ['email'],
      recipients: ['admin', 'hr_manager'],
      advanceNoticeDays: 3 // Días de anticipación para alertas de personal
    }
  },

  // APIs y servicios externos (para factores externos)
  externalServices: {
    weather: {
      enabled: false, // Cambiar a true cuando se integre
      apiKey: process.env.WEATHER_API_KEY,
      provider: 'openweathermap', // o 'accuweather'
      impactOnDemand: 0.15 // Factor de impacto del clima (±15%)
    },
    
    holidays: {
      enabled: false, // Cambiar a true cuando se integre
      apiKey: process.env.HOLIDAYS_API_KEY,
      country: 'CO', // Colombia
      impactOnDemand: 0.25 // Factor de impacto de feriados (+25%)
    },
    
    marketing: {
      enabled: false, // Para futuras integraciones
      emailProvider: process.env.EMAIL_PROVIDER, // 'sendgrid', 'mailgun'
      smsProvider: process.env.SMS_PROVIDER // 'twilio', 'messagebird'
    }
  },

  // Configuración de Performance
  performance: {
    maxConcurrentJobs: 3,
    jobTimeout: 1800000, // 30 minutos
    batchSize: 100, // Registros a procesar por lote
    cacheTTL: 3600, // 1 hora de cache para cálculos pesados
    enableQueryOptimization: true
  },

  // Configuración de Logging
  logging: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    enableDetailedLogs: process.env.NODE_ENV !== 'production',
    logJobPerformance: true,
    logActiveIntelligenceRequests: true
  }
};