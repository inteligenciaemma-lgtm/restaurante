// ================================================
// GASTROPYME INPUT SANITIZER - Validación Robusta
// ================================================

const { body, query, param, check } = require('express-validator');
const validator = require('validator');

// Expresiones regulares para validación
const patterns = {
    businessName: /^[a-zA-Z0-9\s\-_.áéíóúñÁÉÍÓÚÑ&()]+$/,
    subdomain: /^[a-z0-9\-]+$/,
    phone: /^[+]?[\d\s\-()]+$/,
    alphaNumeric: /^[a-zA-Z0-9\s\-_.áéíóúñÁÉÍÓÚÑ]+$/,
    safeText: /^[a-zA-Z0-9\s\-_.,:;!?()áéíóúñÁÉÍÓÚÑ]+$/,
    currency: /^[A-Z]{3}$/,
    color: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
};

// Validadores para autenticación
const authValidators = {
    login: [
        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .isLength({ max: 254 })
            .withMessage('Email inválido'),
        
        body('password')
            .isLength({ min: 6, max: 128 })
            .withMessage('Contraseña debe tener entre 6 y 128 caracteres')
    ],
    
    register: [
        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .isLength({ max: 254 })
            .withMessage('Email inválido'),
        
        body('password')
            .isLength({ min: 8, max: 128 })
            .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
            .withMessage('Contraseña debe tener al menos 8 caracteres, mayúscula, minúscula, número y símbolo'),
        
        body('confirmPassword')
            .custom((value, { req }) => {
                if (value !== req.body.password) {
                    throw new Error('Las contraseñas no coinciden');
                }
                return true;
            })
    ]
};

// Validadores para clientes
const clientValidators = {
    create: [
        body('business_name')
            .trim()
            .isLength({ min: 2, max: 100 })
            .matches(patterns.businessName)
            .withMessage('Nombre de negocio debe tener entre 2-100 caracteres y solo caracteres permitidos'),
        
        body('subdomain')
            .trim()
            .isLength({ min: 3, max: 20 })
            .matches(patterns.subdomain)
            .withMessage('Subdominio debe tener 3-20 caracteres: letras minúsculas, números y guiones')
            .custom(async (value) => {
                // Lista de subdominios reservados
                const reserved = ['admin', 'api', 'www', 'mail', 'ftp', 'root', 'test', 'demo', 'staging'];
                if (reserved.includes(value)) {
                    throw new Error('Subdominio reservado del sistema');
                }
                return true;
            }),
        
        body('contact_email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .withMessage('Email de contacto inválido'),
        
        body('contact_phone')
            .optional()
            .trim()
            .matches(patterns.phone)
            .withMessage('Teléfono inválido'),
        
        body('plan_type')
            .isIn(['basic', 'emprendedor', 'profesional'])
            .withMessage('Tipo de plan inválido'),
        
        body('primary_color')
            .optional()
            .matches(patterns.color)
            .withMessage('Color primario debe ser formato hexadecimal'),
        
        body('secondary_color')
            .optional()
            .matches(patterns.color)
            .withMessage('Color secundario debe ser formato hexadecimal'),
        
        body('currency')
            .optional()
            .matches(patterns.currency)
            .withMessage('Moneda debe ser código ISO de 3 letras')
    ],
    
    update: [
        param('clientId')
            .isUUID(4)
            .withMessage('Client ID debe ser UUID válido'),
        
        body('business_name')
            .optional()
            .trim()
            .isLength({ min: 2, max: 100 })
            .matches(patterns.businessName)
            .withMessage('Nombre de negocio inválido'),
        
        body('contact_phone')
            .optional()
            .trim()
            .matches(patterns.phone)
            .withMessage('Teléfono inválido')
    ]
};

// Validadores para POS
const posValidators = {
    createOrder: [
        param('clientId')
            .isUUID(4)
            .withMessage('Client ID inválido'),
        
        body('items')
            .isArray({ min: 1, max: 50 })
            .withMessage('Debe tener entre 1 y 50 productos'),
        
        body('items.*.productId')
            .isUUID(4)
            .withMessage('Product ID debe ser UUID válido'),
        
        body('items.*.quantity')
            .isInt({ min: 1, max: 999 })
            .withMessage('Cantidad debe ser entre 1 y 999'),
        
        body('orderType')
            .optional()
            .isIn(['dine_in', 'takeaway', 'delivery'])
            .withMessage('Tipo de orden inválido'),
        
        body('tableId')
            .optional()
            .isUUID(4)
            .withMessage('Table ID debe ser UUID válido')
    ],
    
    updateOrderStatus: [
        param('clientId').isUUID(4),
        param('orderId').isUUID(4),
        
        body('status')
            .isIn(['pending', 'preparing', 'ready', 'served', 'paid', 'cancelled'])
            .withMessage('Estado de orden inválido')
    ]
};

// Validadores para inventario
const inventoryValidators = {
    createProduct: [
        param('clientId').isUUID(4),
        
        body('name')
            .trim()
            .isLength({ min: 1, max: 100 })
            .matches(patterns.alphaNumeric)
            .withMessage('Nombre de producto inválido'),
        
        body('price')
            .isFloat({ min: 0, max: 9999999.99 })
            .withMessage('Precio debe ser número positivo válido'),
        
        body('cost')
            .optional()
            .isFloat({ min: 0, max: 9999999.99 })
            .withMessage('Costo debe ser número positivo válido'),
        
        body('category_id')
            .optional()
            .isUUID(4)
            .withMessage('Category ID debe ser UUID válido'),
        
        body('sku')
            .optional()
            .trim()
            .isLength({ min: 1, max: 50 })
            .matches(/^[A-Z0-9\-]+$/)
            .withMessage('SKU debe contener solo letras mayúsculas, números y guiones')
    ],
    
    updateStock: [
        param('clientId').isUUID(4),
        param('ingredientId').isUUID(4),
        
        body('quantity')
            .isFloat({ min: 0, max: 999999.99 })
            .withMessage('Cantidad debe ser número positivo'),
        
        body('operation')
            .isIn(['add', 'subtract', 'set'])
            .withMessage('Operación debe ser: add, subtract, set')
    ]
};

// Validadores para usuarios
const userValidators = {
    create: [
        param('clientId').isUUID(4),
        
        body('nombre')
            .trim()
            .isLength({ min: 2, max: 100 })
            .matches(patterns.alphaNumeric)
            .withMessage('Nombre debe tener 2-100 caracteres alfanuméricos'),
        
        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .withMessage('Email inválido'),
        
        body('rol')
            .isIn(['admin', 'cajero', 'mesero', 'cocinero', 'gerente'])
            .withMessage('Rol inválido'),
        
        body('telefono')
            .optional()
            .trim()
            .matches(patterns.phone)
            .withMessage('Teléfono inválido')
    ],
    
    update: [
        param('clientId').isUUID(4),
        param('userId').isUUID(4),
        
        body('nombre')
            .optional()
            .trim()
            .isLength({ min: 2, max: 100 })
            .matches(patterns.alphaNumeric)
            .withMessage('Nombre inválido')
    ]
};

// Validadores para reportes
const reportValidators = {
    dateRange: [
        param('clientId').isUUID(4),
        
        query('startDate')
            .isISO8601()
            .withMessage('Fecha de inicio debe ser formato ISO 8601'),
        
        query('endDate')
            .isISO8601()
            .withMessage('Fecha de fin debe ser formato ISO 8601')
            .custom((endDate, { req }) => {
                const start = new Date(req.query.startDate);
                const end = new Date(endDate);
                const diffTime = Math.abs(end - start);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                if (diffDays > 365) {
                    throw new Error('Rango de fechas no puede ser mayor a 365 días');
                }
                if (end < start) {
                    throw new Error('Fecha de fin debe ser posterior a fecha de inicio');
                }
                return true;
            })
    ],
    
    salesReport: [
        param('clientId').isUUID(4),
        
        query('period')
            .optional()
            .isIn(['day', 'week', 'month', 'year', 'custom'])
            .withMessage('Período inválido'),
        
        query('groupBy')
            .optional()
            .isIn(['hour', 'day', 'week', 'month', 'product', 'category'])
            .withMessage('Agrupación inválida')
    ]
};

// Función para sanitizar texto libre
const sanitizeText = (text, maxLength = 1000) => {
    if (typeof text !== 'string') return '';
    
    return text
        .trim()
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '')
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        .replace(/<(object|embed|applet|link|meta|style)[^>]*>/gi, '')
        .substring(0, maxLength);
};

// Función para validar arrays de IDs
const validateIdArray = (field, minLength = 1, maxLength = 100) => {
    return body(field)
        .isArray({ min: minLength, max: maxLength })
        .withMessage(`${field} debe ser array de ${minLength}-${maxLength} elementos`)
        .custom((array) => {
            const allValid = array.every(id => validator.isUUID(id, 4));
            if (!allValid) {
                throw new Error(`Todos los elementos de ${field} deben ser UUIDs válidos`);
            }
            return true;
        });
};

// Función para validar coordenadas de mesas
const validateTablePosition = () => [
    body('position_x')
        .optional()
        .isInt({ min: 0, max: 2000 })
        .withMessage('Posición X debe estar entre 0 y 2000'),
    
    body('position_y')
        .optional()
        .isInt({ min: 0, max: 2000 })
        .withMessage('Posición Y debe estar entre 0 y 2000')
];

// Middleware personalizado para validación de archivos
const validateFileUpload = (req, res, next) => {
    if (!req.file) return next();
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
            success: false,
            error: 'Tipo de archivo no permitido',
            code: 'INVALID_FILE_TYPE'
        });
    }
    
    if (req.file.size > maxSize) {
        return res.status(400).json({
            success: false,
            error: 'Archivo demasiado grande (máximo 5MB)',
            code: 'FILE_TOO_LARGE'
        });
    }
    
    next();
};

module.exports = {
    // Validadores por módulo
    authValidators,
    clientValidators,
    posValidators,
    inventoryValidators,
    userValidators,
    reportValidators,
    
    // Utilidades
    sanitizeText,
    validateIdArray,
    validateTablePosition,
    validateFileUpload,
    
    // Patrones regex
    patterns
};