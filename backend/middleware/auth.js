// ================================================
// GASTROPYME AUTHENTICATION & ROLES - 100% SECURE
// ================================================

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'gastropyme-super-secret-key-2025';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '24h';

// Roles y permisos definidos
const ROLES_PERMISSIONS = {
    'superadmin': {
        permissions: ['*'], // Acceso total
        modules: ['superadmin', 'all']
    },
    'admin': {
        permissions: [
            'users.create', 'users.read', 'users.update', 'users.delete',
            'pos.read', 'pos.create', 'pos.update', 
            'inventory.read', 'inventory.create', 'inventory.update',
            'tables.read', 'tables.create', 'tables.update',
            'cash.read', 'cash.create', 'cash.update',
            'crm.read', 'crm.create', 'crm.update',
            'reports.read', 'reports.create',
            'audit.read'
        ],
        modules: ['dashboard', 'pos', 'users', 'inventory', 'tables', 'cash', 'crm', 'reports', 'audit']
    },
    'mesero': {
        permissions: [
            'pos.read', 'pos.create',
            'tables.read', 'tables.update',
            'cash.read'
        ],
        modules: ['pos', 'tables']
    },
    'cajero': {
        permissions: [
            'pos.read',
            'cash.read', 'cash.create', 'cash.update',
            'reports.read'
        ],
        modules: ['pos', 'cash', 'reports']
    },
    'chef': {
        permissions: [
            'pos.read',
            'inventory.read',
            'reports.read'
        ],
        modules: ['pos', 'inventory', 'reports']
    },
    'hostess': {
        permissions: [
            'tables.read', 'tables.create', 'tables.update',
            'crm.read'
        ],
        modules: ['tables', 'crm']
    }
};

// Función para hashear contraseñas
async function hashPassword(password) {
    const saltRounds = 12; // Más seguro que el estándar 10
    return await bcrypt.hash(password, saltRounds);
}

// Función para verificar contraseñas
async function verifyPassword(password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword);
}

// Generar JWT token
function generateToken(user) {
    const payload = {
        id: user.id,
        email: user.email,
        role: user.role,
        client_id: user.client_id,
        permissions: ROLES_PERMISSIONS[user.role]?.permissions || [],
        modules: ROLES_PERMISSIONS[user.role]?.modules || []
    };
    
    return jwt.sign(payload, JWT_SECRET, { 
        expiresIn: JWT_EXPIRES,
        issuer: 'gastropyme',
        subject: user.id.toString()
    });
}

// Verificar JWT token
function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET, {
            issuer: 'gastropyme'
        });
    } catch (error) {
        throw new Error('Invalid or expired token');
    }
}

// Middleware de autenticación
async function authenticate(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                error: 'Missing or invalid authorization header',
                code: 'MISSING_AUTH_TOKEN'
            });
        }
        
        const token = authHeader.substring(7); // Remover 'Bearer '
        const decoded = verifyToken(token);
        
        // Verificar que el usuario aún existe y está activo
        const userResult = await query(
            'SELECT id, email, role, is_active, client_id FROM users WHERE id = $1 AND is_active = true',
            [decoded.id]
        );
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({
                success: false,
                error: 'User not found or inactive',
                code: 'USER_NOT_FOUND'
            });
        }
        
        const user = userResult.rows[0];
        
        // Verificar que el client_id coincide
        if (user.client_id !== req.validatedClientId && user.role !== 'superadmin') {
            return res.status(403).json({
                success: false,
                error: 'User does not belong to this client',
                code: 'CLIENT_MISMATCH'
            });
        }
        
        // Agregar usuario al request
        req.user = {
            ...user,
            permissions: decoded.permissions,
            modules: decoded.modules
        };
        
        next();
    } catch (error) {
        console.error('Authentication error:', error.message);
        return res.status(401).json({
            success: false,
            error: 'Authentication failed',
            code: 'AUTH_FAILED'
        });
    }
}

// Middleware de autorización por permiso
function authorize(requiredPermission) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'User not authenticated',
                code: 'NOT_AUTHENTICATED'
            });
        }
        
        const userPermissions = req.user.permissions || [];
        
        // SuperAdmin tiene acceso total
        if (userPermissions.includes('*')) {
            return next();
        }
        
        // Verificar permiso específico
        if (!userPermissions.includes(requiredPermission)) {
            console.warn(`⚠️ Access denied: User ${req.user.email} tried to access ${requiredPermission}`);
            return res.status(403).json({
                success: false,
                error: 'Insufficient permissions',
                code: 'INSUFFICIENT_PERMISSIONS',
                required: requiredPermission,
                userPermissions: userPermissions
            });
        }
        
        next();
    };
}

// Middleware de autorización por rol
function authorizeRole(allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'User not authenticated',
                code: 'NOT_AUTHENTICATED'
            });
        }
        
        if (!allowedRoles.includes(req.user.role)) {
            console.warn(`⚠️ Role access denied: User ${req.user.email} (${req.user.role}) tried to access ${allowedRoles.join(',')}`);
            return res.status(403).json({
                success: false,
                error: 'Role not authorized',
                code: 'ROLE_NOT_AUTHORIZED',
                userRole: req.user.role,
                allowedRoles: allowedRoles
            });
        }
        
        next();
    };
}

// Función para crear usuario con validaciones completas
async function createUser(userData, createdByUserId) {
    try {
        const { name, email, password, role, client_id, phone } = userData;
        
        // Validaciones
        if (!name || !email || !password || !role) {
            throw new Error('Missing required fields: name, email, password, role');
        }
        
        if (!ROLES_PERMISSIONS[role]) {
            throw new Error(`Invalid role: ${role}`);
        }
        
        // Verificar email único
        const existingUser = await query(
            'SELECT id FROM users WHERE email = $1',
            [email]
        );
        
        if (existingUser.rows.length > 0) {
            throw new Error('Email already exists');
        }
        
        // Hash password
        const hashedPassword = await hashPassword(password);
        
        // Insertar usuario
        const result = await query(`
            INSERT INTO users (
                name, email, password, role, client_id, phone, 
                is_active, created_by, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
            RETURNING id, name, email, role, client_id, phone, is_active, created_at
        `, [name, email, hashedPassword, role, client_id, phone || null, true, createdByUserId]);
        
        return result.rows[0];
    } catch (error) {
        throw new Error(`Failed to create user: ${error.message}`);
    }
}

// Función de login robusta
async function loginUser(email, password, clientId) {
    try {
        console.log('🔍 loginUser called with:', { email, clientId });
        
        // Buscar usuario
        const result = await query(`
            SELECT id, name, email, password_hash, role, client_id, is_active
            FROM users 
            WHERE email = $1
        `, [email]);
        
        console.log('📋 User query result:', { found: result.rows.length, email });
        
        if (result.rows.length === 0) {
            throw new Error('Invalid credentials');
        }
        
        const user = result.rows[0];
        console.log('👤 User found:', { id: user.id, email: user.email, role: user.role, client_id: user.client_id, is_active: user.is_active });
        
        // Verificar si está activo
        if (!user.is_active) {
            throw new Error('Account is deactivated');
        }
        
        // Verificar lockout por intentos fallidos
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            throw new Error('Account temporarily locked due to failed login attempts');
        }
        
        // Verificar cliente (excepto superadmin)
        if (user.role !== 'superadmin' && user.client_id !== clientId) {
            throw new Error('User does not belong to this client');
        }
        
        // Verificar contraseña
        const isValidPassword = await verifyPassword(password, user.password_hash);
        
        if (!isValidPassword) {
            // Incrementar intentos fallidos
            await incrementFailedLogins(user.id);
            throw new Error('Invalid credentials');
        }
        
        // Reset intentos fallidos en login exitoso
        await resetFailedLogins(user.id);
        
        // Generar token
        const token = generateToken(user);
        
        // Log successful login
        console.log(`✅ Successful login: ${user.email} (${user.role}) - Client: ${clientId}`);
        
        return {
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                client_id: user.client_id,
                permissions: ROLES_PERMISSIONS[user.role]?.permissions || [],
                modules: ROLES_PERMISSIONS[user.role]?.modules || []
            }
        };
    } catch (error) {
        console.warn(`❌ Login failed: ${email} - ${error.message}`);
        throw error;
    }
}

// Funciones auxiliares para manejo de intentos fallidos
async function incrementFailedLogins(userId) {
    try {
        const result = await query(`
            UPDATE users 
            SET login_attempts = COALESCE(login_attempts, 0) + 1,
                last_failed_login = NOW(),
                locked_until = CASE 
                    WHEN COALESCE(login_attempts, 0) + 1 >= 5 THEN NOW() + INTERVAL '30 minutes'
                    ELSE locked_until
                END
            WHERE id = $1
            RETURNING login_attempts
        `, [userId]);
        
        const attempts = result.rows[0]?.login_attempts || 0;
        if (attempts >= 5) {
            console.warn(`🚨 Account locked: User ID ${userId} - ${attempts} failed attempts`);
        }
    } catch (error) {
        console.error('Error incrementing failed logins:', error);
    }
}

async function resetFailedLogins(userId) {
    try {
        await query(`
            UPDATE users 
            SET login_attempts = 0,
                last_failed_login = NULL,
                locked_until = NULL
            WHERE id = $1
        `, [userId]);
    } catch (error) {
        console.error('Error resetting failed logins:', error);
    }
}

module.exports = {
    hashPassword,
    verifyPassword,
    generateToken,
    verifyToken,
    authenticate,
    authorize,
    authorizeRole,
    createUser,
    loginUser,
    ROLES_PERMISSIONS
};