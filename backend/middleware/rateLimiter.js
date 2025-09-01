// Rate Limiting Middleware - Protección contra abuso de APIs
const rateLimit = require('express-rate-limit');

// Rate limiters para diferentes tipos de endpoints
const rateLimiters = {
  
  // APIs generales - 100 requests por minuto
  general: rateLimit({
    windowMs: 60 * 1000, // 1 minuto
    max: 100,
    message: {
      error: 'Demasiadas solicitudes desde esta IP, intenta de nuevo en 1 minuto.',
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
  
  // APIs de reportes - 20 requests por minuto (son más pesadas)
  reports: rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    message: {
      error: 'Límite de reportes excedido. Los reportes están limitados a 20 por minuto.',
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
  
  // APIs de predicción IA - 10 requests por minuto (computacionalmente intensivas)
  predictions: rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    message: {
      error: 'Límite de predicciones excedido. Las predicciones están limitadas a 10 por minuto.',
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
  
  // APIs de backup - 2 requests por minuto (muy pesadas)
  backup: rateLimit({
    windowMs: 60 * 1000,
    max: 2,
    message: {
      error: 'Límite de backup excedido. Los backups están limitados a 2 por minuto.',
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
  
  // APIs de login - 5 intentos por 15 minutos
  auth: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5,
    message: {
      error: 'Demasiados intentos de login. Intenta de nuevo en 15 minutos.',
      retryAfter: 900
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
  
  // APIs de notificaciones - 50 requests por minuto
  notifications: rateLimit({
    windowMs: 60 * 1000,
    max: 50,
    message: {
      error: 'Límite de notificaciones excedido. Limitado a 50 por minuto.',
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
  
  // Dashboard APIs - 30 requests por minuto
  dashboard: rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: {
      error: 'Límite de dashboard excedido. Limitado a 30 requests por minuto.',
      retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
  })
};

// Rate limiter por IP para toda la aplicación
const globalRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 200, // Límite global por IP
  message: {
    error: 'Límite global de requests excedido para esta IP.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter para APIs públicas específicas
const publicAPILimit = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: {
    error: 'Límite de API pública excedido.',
    retryAfter: 60
  }
});

module.exports = {
  ...rateLimiters,
  globalRateLimit,
  publicAPILimit
};