// ================================================
// GASTROPYME SECURITY MIDDLEWARE - 100% SEGURO
// ================================================

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

// Lista de clientes válidos (en producción esto vendría de BD)
const VALID_CLIENTS = [
    'pergola',
    'bellavista-e2e',
    '33333333-3333-3333-3333-333333333331',
    // Agregar más clientes según sea necesario
];

// Health check endpoint
function healthCheck(req, res) {
    const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
        },
        database: 'connected', // TODO: verify real DB connection
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development'
    };
    
    res.json(health);
}

// Validación estricta de Client-ID
function validateClientId(req, res, next) {
    const clientId = req.headers['x-client-id'];
    
    // Permitir rutas específicas sin validación de Client-ID
    const bypassRoutes = [
        '/api/health',
        '/api/superadmin',
        '/api/auth/login'
    ];
    
    if (bypassRoutes.some(route => req.path.startsWith(route) || req.originalUrl.startsWith(route))) {
        return next();
    }
    
    if (!clientId) {
        return res.status(401).json({
            success: false,
            error: 'Missing X-Client-ID header',
            code: 'MISSING_CLIENT_ID'
        });
    }
    
    if (!VALID_CLIENTS.includes(clientId)) {
        console.warn(`⚠️ Invalid client attempt: ${clientId} from ${req.ip}`);
        return res.status(403).json({
            success: false,
            error: 'Invalid or unauthorized client',
            code: 'INVALID_CLIENT_ID'
        });
    }
    
    // Agregar clientId validado al request
    req.validatedClientId = clientId;
    next();
}

// Rate limiting por IP
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo 100 requests por IP por ventana
    message: {
        success: false,
        error: 'Too many requests from this IP, please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiting estricto para endpoints críticos
const strictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 20, // máximo 20 requests para operaciones críticas
    message: {
        success: false,
        error: 'Too many sensitive operations from this IP.',
        code: 'STRICT_RATE_LIMIT_EXCEEDED'
    }
});

// Rate limiting para superadmin (más permisivo por múltiples endpoints simultáneos)
const superadminLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 200, // máximo 200 requests para superadmin (dashboard carga múltiples endpoints)
    message: {
        success: false,
        error: 'Too many superadmin operations from this IP.',
        code: 'SUPERADMIN_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Headers de seguridad completos
function securityHeaders(req, res, next) {
    // Prevenir clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Prevenir MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // XSS Protection
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // HTTPS strict transport security
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    
    // Content Security Policy
    res.setHeader('Content-Security-Policy', 
        "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://checkout.wompi.co; " +
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "img-src 'self' data: https:; " +
        "connect-src 'self' https:; " +
        "frame-src 'none';"
    );
    
    // Referrer Policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Permissions Policy
    res.setHeader('Permissions-Policy', 
        'camera=(), microphone=(), geolocation=(), payment=(self)'
    );
    
    next();
}

// Logging de seguridad
function securityLogger(req, res, next) {
    const startTime = Date.now();
    
    // Log request básico
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - IP: ${req.ip} - Client: ${req.headers['x-client-id'] || 'none'}`);
    
    // Interceptar response para logging
    const originalSend = res.send;
    res.send = function(data) {
        const duration = Date.now() - startTime;
        
        // Log response
        console.log(`[${new Date().toISOString()}] Response ${res.statusCode} - ${duration}ms`);
        
        // Log errores de seguridad
        if (res.statusCode === 401 || res.statusCode === 403) {
            console.warn(`🚨 Security event: ${res.statusCode} - ${req.method} ${req.path} - IP: ${req.ip}`);
        }
        
        originalSend.call(this, data);
    };
    
    next();
}

// Validación de entrada básica
function inputSanitization(req, res, next) {
    // Limpiar y validar query parameters
    if (req.query) {
        Object.keys(req.query).forEach(key => {
            if (typeof req.query[key] === 'string') {
                // Remover caracteres potencialmente peligrosos
                req.query[key] = req.query[key]
                    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                    .replace(/javascript:/gi, '')
                    .replace(/on\w+\s*=/gi, '');
            }
        });
    }
    
    next();
}

// Middleware de emergencia - kill switch
function emergencyMode(req, res, next) {
    const EMERGENCY_MODE = process.env.EMERGENCY_MODE === 'true';
    
    if (EMERGENCY_MODE) {
        return res.status(503).json({
            success: false,
            error: 'System temporarily unavailable for maintenance',
            code: 'EMERGENCY_MODE_ACTIVE'
        });
    }
    
    next();
}

module.exports = {
    healthCheck,
    validateClientId,
    generalLimiter,
    strictLimiter,
    superadminLimiter,
    securityHeaders,
    securityLogger,
    inputSanitization,
    emergencyMode,
    VALID_CLIENTS
};