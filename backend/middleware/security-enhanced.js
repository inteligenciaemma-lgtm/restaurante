// ================================================
// GASTROPYME ENHANCED SECURITY MIDDLEWARE
// Implementación de mejoras según Plan QA
// ================================================

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { body, query, param, validationResult } = require('express-validator');
const crypto = require('crypto');

// Rate limiting granular por endpoint con soporte IPv6 correcto
const createRateLimiter = (windowMs, max, message) => rateLimit({
    windowMs,
    max,
    message: {
        success: false,
        error: message,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === '/api/health'
    // Usar keyGenerator por defecto automático para IPv6
});

// Rate limiters específicos por módulo
const rateLimiters = {
    // Auth endpoints - muy estricto
    auth: createRateLimiter(
        15 * 60 * 1000, // 15 minutos
        5, // máximo 5 intentos de login
        'Too many authentication attempts'
    ),
    
    // POS endpoints - permisivo para operación normal
    pos: createRateLimiter(
        60 * 1000, // 1 minuto
        100, // 100 requests por minuto
        'Too many POS operations'
    ),
    
    // Usuario y caja - estricto
    users: createRateLimiter(
        15 * 60 * 1000, // 15 minutos
        20, // 20 operaciones
        'Too many user operations'
    ),
    
    // SuperAdmin - muy estricto
    superadmin: createRateLimiter(
        15 * 60 * 1000, // 15 minutos
        10, // solo 10 operaciones
        'Too many admin operations'
    ),
    
    // Reportes - moderado
    reports: createRateLimiter(
        5 * 60 * 1000, // 5 minutos
        30, // 30 reportes
        'Too many report requests'
    ),
    
    // Inventario - normal
    inventory: createRateLimiter(
        5 * 60 * 1000, // 5 minutos
        50, // 50 operaciones
        'Too many inventory operations'
    )
};

// Validadores de entrada robustos
const inputValidators = {
    // Validación para emails
    email: body('email')
        .isEmail()
        .normalizeEmail()
        .isLength({ max: 254 })
        .withMessage('Email inválido o muy largo'),
    
    // Validación para contraseñas
    password: body('password')
        .isLength({ min: 8, max: 128 })
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Contraseña debe tener al menos 8 caracteres, mayúscula, minúscula, número y símbolo'),
    
    // Validación para UUIDs
    uuid: (field) => param(field)
        .isUUID(4)
        .withMessage(`${field} debe ser un UUID válido`),
    
    // Validación para números
    positiveInt: (field) => body(field)
        .isInt({ min: 0 })
        .withMessage(`${field} debe ser un número entero positivo`),
    
    // Validación para strings seguros (sin HTML/JS)
    safeString: (field, maxLength = 255) => body(field)
        .trim()
        .isLength({ min: 1, max: maxLength })
        .matches(/^[a-zA-Z0-9\s\-_.áéíóúñÁÉÍÓÚÑ]+$/)
        .withMessage(`${field} contiene caracteres no permitidos`),
    
    // Validación para nombres de negocio
    businessName: body('business_name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .matches(/^[a-zA-Z0-9\s\-_.áéíóúñÁÉÍÓÚÑ&()]+$/)
        .withMessage('Nombre de negocio inválido'),
    
    // Validación para subdominio
    subdomain: body('subdomain')
        .trim()
        .isLength({ min: 3, max: 20 })
        .matches(/^[a-z0-9\-]+$/)
        .withMessage('Subdominio debe contener solo letras minúsculas, números y guiones')
};

// Middleware para manejar errores de validación
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        // Log intento de envío de datos inválidos
        console.warn(`🚨 Validation failed from IP ${req.ip}:`, {
            path: req.path,
            errors: errors.array(),
            clientId: req.headers['x-client-id']
        });
        
        return res.status(400).json({
            success: false,
            error: 'Datos de entrada inválidos',
            code: 'VALIDATION_ERROR',
            details: errors.array()
        });
    }
    next();
};

// Headers de seguridad mejorados
const enhancedSecurityHeaders = (req, res, next) => {
    // Headers básicos de seguridad
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // CSP mejorada
    const csp = [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://checkout.wompi.co https://unpkg.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: https: blob:",
        "connect-src 'self' https: ws: wss:",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'"
    ].join('; ');
    
    res.setHeader('Content-Security-Policy', csp);
    
    // Permissions Policy mejorada
    res.setHeader('Permissions-Policy', [
        'camera=()',
        'microphone=()',
        'geolocation=()',
        'payment=(self)',
        'usb=()',
        'serial=()',
        'bluetooth=()'
    ].join(', '));
    
    // Headers adicionales de seguridad
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    
    next();
};

// Sanitización avanzada de inputs
const advancedInputSanitization = (req, res, next) => {
    const sanitizeObject = (obj) => {
        if (typeof obj !== 'object' || obj === null) return obj;
        
        for (const key in obj) {
            if (typeof obj[key] === 'string') {
                // Remover caracteres peligrosos
                obj[key] = obj[key]
                    // Remover scripts
                    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                    // Remover eventos JavaScript
                    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
                    .replace(/javascript:/gi, '')
                    // Remover iframes
                    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
                    // Remover objetos y embeds
                    .replace(/<(object|embed|applet|link|meta|style)[^>]*>/gi, '')
                    // Limitar longitud de strings
                    .substring(0, 10000); // máximo 10K caracteres
            } else if (typeof obj[key] === 'object') {
                sanitizeObject(obj[key]);
            }
        }
        return obj;
    };
    
    if (req.body) sanitizeObject(req.body);
    if (req.query) sanitizeObject(req.query);
    if (req.params) sanitizeObject(req.params);
    
    next();
};

// Logging de auditoría mejorado
const auditLogger = (req, res, next) => {
    const startTime = Date.now();
    const sessionId = req.headers['x-session-id'] || 'anonymous';
    const clientId = req.headers['x-client-id'] || 'none';
    
    // Crear ID único para la request
    const requestId = crypto.randomUUID();
    req.requestId = requestId;
    
    // Log inicial
    console.log(`[AUDIT] ${new Date().toISOString()} | ${requestId} | START | ${req.method} ${req.path} | IP: ${req.ip} | Client: ${clientId} | Session: ${sessionId}`);
    
    // Interceptar response
    const originalSend = res.send;
    res.send = function(data) {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;
        
        // Log de respuesta
        console.log(`[AUDIT] ${new Date().toISOString()} | ${requestId} | END | ${statusCode} | ${duration}ms`);
        
        // Log eventos de seguridad críticos
        if (statusCode === 401 || statusCode === 403) {
            console.warn(`[SECURITY] ${new Date().toISOString()} | ${requestId} | UNAUTHORIZED_ACCESS | ${req.method} ${req.path} | IP: ${req.ip} | Client: ${clientId}`);
        }
        
        // Log operaciones administrativas
        if (req.path.includes('/superadmin/') || req.path.includes('/users/') || req.path.includes('/cash/')) {
            console.log(`[ADMIN_OP] ${new Date().toISOString()} | ${requestId} | ${req.method} ${req.path} | Status: ${statusCode} | Duration: ${duration}ms`);
        }
        
        originalSend.call(this, data);
    };
    
    next();
};

// Middleware para detectar ataques de fuerza bruta
const bruteForceProtection = (() => {
    const attempts = new Map();
    const WINDOW_MS = 15 * 60 * 1000; // 15 minutos
    const MAX_ATTEMPTS = 10;
    
    return (req, res, next) => {
        const key = `${req.ip}-${req.path}`;
        const now = Date.now();
        
        if (attempts.has(key)) {
            const { count, firstAttempt } = attempts.get(key);
            
            // Limpiar ventana expirada
            if (now - firstAttempt > WINDOW_MS) {
                attempts.delete(key);
            } else if (count >= MAX_ATTEMPTS) {
                console.warn(`[BRUTE_FORCE] Blocked ${req.ip} on ${req.path} - ${count} attempts`);
                return res.status(429).json({
                    success: false,
                    error: 'Too many attempts. Please try again later.',
                    code: 'BRUTE_FORCE_DETECTED',
                    retryAfter: Math.ceil((WINDOW_MS - (now - firstAttempt)) / 1000)
                });
            }
        }
        
        // Incrementar contador si es endpoint sensible
        if (req.path.includes('/auth/') || req.path.includes('/login')) {
            const current = attempts.get(key) || { count: 0, firstAttempt: now };
            attempts.set(key, {
                count: current.count + 1,
                firstAttempt: current.firstAttempt
            });
        }
        
        next();
    };
})();

// Función para aplicar rate limiting granular
const applyGranularRateLimit = (req, res, next) => {
    const path = req.path.toLowerCase();
    
    // Determinar qué rate limiter usar
    if (path.includes('/auth/')) {
        return rateLimiters.auth(req, res, next);
    } else if (path.includes('/pos/')) {
        return rateLimiters.pos(req, res, next);
    } else if (path.includes('/users/') || path.includes('/cash/')) {
        return rateLimiters.users(req, res, next);
    } else if (path.includes('/superadmin/')) {
        return rateLimiters.superadmin(req, res, next);
    } else if (path.includes('/reports/') || path.includes('/analytics/')) {
        return rateLimiters.reports(req, res, next);
    } else if (path.includes('/inventory/')) {
        return rateLimiters.inventory(req, res, next);
    }
    
    // Rate limit general para otros endpoints - usar instancia pre-creada
    const generalLimiter = createRateLimiter(5 * 60 * 1000, 200, 'Too many requests');
    return generalLimiter(req, res, next);
};

module.exports = {
    // Rate limiters
    rateLimiters,
    applyGranularRateLimit,
    
    // Validadores
    inputValidators,
    handleValidationErrors,
    
    // Middlewares de seguridad
    enhancedSecurityHeaders,
    advancedInputSanitization,
    auditLogger,
    bruteForceProtection,
    
    // Utilidades
    createRateLimiter
};