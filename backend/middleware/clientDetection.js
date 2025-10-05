// ==========================================
// MIDDLEWARE DE DETECCIÓN DE CLIENTE POR SUBDOMINIO
// ==========================================

const { query } = require('../config/database');

/**
 * Middleware para detectar cliente por subdominio y configurar esquema
 * Funciona con URLs como: restaurante.agentesia.cloud/panaderia123
 */
const detectClientBySubdomain = async (req, res, next) => {
    try {
        // Extraer subdominio del path o header
        let clientSubdomain = null;
        
        // Método 1: Desde el header X-Client-Subdomain (agregado por Traefik) - PRIORITARIO
        if (req.headers['x-client-subdomain']) {
            clientSubdomain = req.headers['x-client-subdomain'];
        }
        
        // Método 2: Desde el path (/panaderia123/dashboard) - solo si no hay header
        // SKIP ESTE MÉTODO SI EL PATH EMPIEZA CON /api/
        if (!clientSubdomain && !req.path.startsWith('/api/')) {
            const pathMatch = req.path.match(/^\/([^\/]+)/);
            if (pathMatch) {
                clientSubdomain = pathMatch[1];
            }
        }
        
        // Método 3: Desde el header Host (panaderia123.restaurante.agentesia.cloud)
        // SKIP ESTE MÉTODO SI EL PATH EMPIEZA CON /api/
        if (!clientSubdomain && req.headers.host && !req.path.startsWith('/api/')) {
            const hostParts = req.headers.host.split('.');
            if (hostParts.length > 2) {
                clientSubdomain = hostParts[0];
            }
        }
        
        // Skip para rutas que no necesitan cliente
        const skipRoutes = [
            '/api/superadmin',
            '/api/auth/login',
            '/favicon.ico',
            '/assets',
            '/js',
            '/images',
            '/index.html',
            '/style.css',
            '/app.js'
        ];
        
        const exactMatchRoutes = ['/']; // Rutas que deben hacer match exacto
        
        const shouldSkip = skipRoutes.some(route => {
            const matches = req.path.startsWith(route);
            if (matches) {
                console.log(`🔍 SKIP MATCH: ${req.path} starts with ${route}`);
            }
            return matches;
        }) || exactMatchRoutes.some(route => {
            const matches = req.path === route;
            if (matches) {
                console.log(`🔍 SKIP EXACT MATCH: ${req.path} equals ${route}`);
            }
            return matches;
        });
        
        // Log para debug
        console.log(`🔍 PATH: ${req.path}, SUBDOMAIN: ${clientSubdomain}, SKIP: ${shouldSkip}`);
        
        if (shouldSkip) {
            console.log(`🔍 SKIPPING middleware for ${req.path}`);
            return next();
        }
        
        // Si no hay subdominio, usar cliente por defecto para APIs
        if (!clientSubdomain && req.path.startsWith('/api/')) {
            clientSubdomain = 'pergola'; // Cliente por defecto para desarrollo
            console.log(`🔍 Usando cliente por defecto: ${clientSubdomain}`);
        }
        
        if (!clientSubdomain) {
            console.log(`🔍 No client subdomain found for ${req.path}`);
            return next();
        }
        
        console.log(`🔍 Detectando cliente por subdominio: ${clientSubdomain}`);
        
        // Buscar cliente en la base de datos
        const clientResult = await query(`
            SELECT 
                c.id as client_uuid,
                c.business_name,
                c.subdomain,
                c.status,
                c.primary_color,
                get_client_schema_by_uuid(c.id) as schema_name
            FROM platform.clients c 
            WHERE c.subdomain = $1 AND c.status = 'active'
        `, [clientSubdomain]);
        
        if (clientResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: `Cliente con subdominio '${clientSubdomain}' no encontrado o inactivo`
            });
        }
        
        const client = clientResult.rows[0];
        
        // Verificar que el cliente tenga esquema creado
        if (!client.schema_name) {
            return res.status(500).json({
                success: false,
                message: 'Cliente no tiene esquema configurado. Contacte soporte.'
            });
        }
        
        console.log(`✅ Cliente detectado: ${client.business_name} → Esquema: ${client.schema_name}`);
        
        // Agregar información del cliente al request
        req.client = {
            uuid: client.client_uuid,
            businessName: client.business_name,
            subdomain: client.subdomain,
            status: client.status,
            primaryColor: client.primary_color,
            schemaName: client.schema_name
        };
        
        // Agregar helper para consultas con esquema
        req.clientQuery = async (sqlQuery, params = []) => {
            const schemaQuery = sqlQuery.replace(/\{schema\}/g, client.schema_name);
            return await query(schemaQuery, params);
        };
        
        next();
        
    } catch (error) {
        console.error('❌ Error en detección de cliente:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor',
            error: error.message
        });
    }
};

/**
 * Helper para verificar si el cliente tiene un módulo específico
 */
const requireModule = (moduleCode) => {
    return async (req, res, next) => {
        if (!req.client) {
            return res.status(400).json({
                success: false,
                message: 'Cliente no detectado'
            });
        }
        
        try {
            // Obtener módulos activos del cliente
            const moduleCheck = await req.clientQuery(`
                SELECT value as active_modules 
                FROM {schema}.client_settings 
                WHERE key = 'active_modules'
            `);
            
            if (moduleCheck.rows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Configuración de módulos no encontrada'
                });
            }
            
            let activeModules = [];
            try {
                activeModules = JSON.parse(moduleCheck.rows[0].active_modules || '[]');
            } catch (error) {
                // Fallback para datos no-JSON
                const rawValue = moduleCheck.rows[0].active_modules;
                if (typeof rawValue === 'string') {
                    activeModules = rawValue.split(',');
                } else if (Array.isArray(rawValue)) {
                    activeModules = rawValue;
                } else {
                    activeModules = [];
                }
            }
            
            if (!activeModules.includes(moduleCode)) {
                return res.status(403).json({
                    success: false,
                    message: `Módulo '${moduleCode}' no está activo para este cliente`
                });
            }
            
            next();
        } catch (error) {
            console.error('❌ Error verificando módulo:', error);
            res.status(500).json({
                success: false,
                message: 'Error verificando permisos de módulo'
            });
        }
    };
};

/**
 * Obtener información del cliente para el frontend
 */
const getClientInfo = async (req, res) => {
    if (!req.client) {
        return res.status(400).json({
            success: false,
            message: 'Cliente no detectado'
        });
    }
    
    try {
        // Obtener configuración completa del cliente
        const settings = await req.clientQuery(`
            SELECT key, value 
            FROM {schema}.client_settings
        `);
        
        const clientSettings = {};
        settings.rows.forEach(row => {
            try {
                clientSettings[row.key] = JSON.parse(row.value);
            } catch (error) {
                // Fallback para valores que no son JSON válido
                console.log(`🔍 Fallback for key: ${row.key}, value type: ${typeof row.value}, value:`, row.value);
                if (row.key === 'restaurant_name') {
                    clientSettings[row.key] = row.value;
                } else if (row.key === 'active_modules') {
                    if (typeof row.value === 'string') {
                        clientSettings[row.key] = row.value.split(',');
                    } else if (Array.isArray(row.value)) {
                        clientSettings[row.key] = row.value;
                    } else {
                        clientSettings[row.key] = [];
                    }
                } else {
                    console.error(`❌ Error parsing JSON for key ${row.key}:`, error.message);
                }
            }
        });
        
        res.json({
            success: true,
            data: {
                client: req.client,
                settings: clientSettings,
                access_url: `https://restaurante.agentesia.cloud/${req.client.subdomain}`,
                dashboard_url: `https://restaurante.agentesia.cloud/${req.client.subdomain}/dashboard`
            }
        });
        
    } catch (error) {
        console.error('❌ Error obteniendo información del cliente:', error);
        res.status(500).json({
            success: false,
            message: 'Error obteniendo información del cliente'
        });
    }
};

module.exports = {
    detectClientBySubdomain,
    requireModule,
    getClientInfo
};