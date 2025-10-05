// ================================================
// GASTROPYME REDIS CACHE CONFIGURATION
// Optimización de performance según Plan QA
// ================================================

const redis = require('redis');

// Configuración de Redis
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
    retryDelayOnFailover: 100,
    enableReadyCheck: true,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    keepAlive: true
};

// Crear cliente Redis
let redisClient = null;
let isConnected = false;

const createRedisClient = async () => {
    try {
        redisClient = redis.createClient({
            url: `redis://${redisConfig.host}:${redisConfig.port}`,
            password: redisConfig.password,
            database: redisConfig.db,
            socket: {
                keepAlive: redisConfig.keepAlive,
                reconnectStrategy: (retries) => {
                    if (retries < 3) {
                        console.log(`🔄 Reconnecting to Redis... attempt ${retries + 1}`);
                        return Math.min(retries * 50, 500);
                    }
                    console.error('❌ Redis connection failed after 3 attempts');
                    return new Error('Redis connection failed');
                }
            }
        });

        // Event handlers
        redisClient.on('connect', () => {
            console.log('🔌 Connecting to Redis...');
        });

        redisClient.on('ready', () => {
            console.log('✅ Redis connected and ready');
            isConnected = true;
        });

        redisClient.on('error', (err) => {
            console.error('❌ Redis error:', err.message);
            isConnected = false;
        });

        redisClient.on('end', () => {
            console.log('🔌 Redis connection ended');
            isConnected = false;
        });

        // Conectar
        await redisClient.connect();
        return redisClient;

    } catch (error) {
        console.error('❌ Error creating Redis client:', error);
        return null;
    }
};

// Cache TTL por tipo de dato (en segundos)
const CACHE_TTL = {
    products: 300,      // 5 minutos - productos cambian poco
    menu: 600,          // 10 minutos - menú es bastante estático
    tables: 60,         // 1 minuto - estado de mesas cambia frecuentemente
    inventory: 180,     // 3 minutos - inventario cambia moderadamente
    reports: 900,       // 15 minutos - reportes pueden ser pesados
    dashboard: 120,     // 2 minutos - dashboard necesita datos frescos
    clients: 1800,      // 30 minutos - datos de clientes raramente cambian
    users: 600,         // 10 minutos - usuarios cambian poco
    orders_active: 30,  // 30 segundos - órdenes activas muy dinámicas
    orders_history: 3600, // 1 hora - historial de órdenes es estático
    analytics: 1800     // 30 minutos - analíticas pueden ser pesadas
};

/**
 * Genera clave de cache con prefijo y formato estandarizado
 * @param {string} type - Tipo de dato (products, menu, etc.)
 * @param {string} clientId - ID del cliente
 * @param {string} suffix - Sufijo adicional opcional
 * @returns {string} - Clave de cache formateada
 */
const getCacheKey = (type, clientId, suffix = '') => {
    const key = `gastropyme:${type}:${clientId}`;
    return suffix ? `${key}:${suffix}` : key;
};

/**
 * Obtener datos del cache
 * @param {string} key - Clave del cache
 * @returns {Promise<any|null>} - Datos del cache o null si no existe
 */
const getFromCache = async (key) => {
    if (!redisClient || !isConnected) {
        console.warn('⚠️ Redis not available, skipping cache get');
        return null;
    }

    try {
        const data = await redisClient.get(key);
        if (data) {
            const parsed = JSON.parse(data);
            console.log(`📖 Cache HIT: ${key}`);
            return parsed;
        }
        console.log(`📂 Cache MISS: ${key}`);
        return null;
    } catch (error) {
        console.error('❌ Error getting from cache:', error);
        return null;
    }
};

/**
 * Guardar datos en el cache
 * @param {string} key - Clave del cache
 * @param {any} data - Datos a guardar
 * @param {number} ttl - TTL en segundos (opcional)
 * @returns {Promise<boolean>} - True si se guardó correctamente
 */
const setToCache = async (key, data, ttl = null) => {
    if (!redisClient || !isConnected) {
        console.warn('⚠️ Redis not available, skipping cache set');
        return false;
    }

    try {
        const serialized = JSON.stringify(data);
        
        if (ttl) {
            await redisClient.setEx(key, ttl, serialized);
        } else {
            await redisClient.set(key, serialized);
        }
        
        console.log(`💾 Cache SET: ${key} (TTL: ${ttl || 'none'}s)`);
        return true;
    } catch (error) {
        console.error('❌ Error setting cache:', error);
        return false;
    }
};

/**
 * Eliminar clave específica del cache
 * @param {string} key - Clave a eliminar
 * @returns {Promise<boolean>} - True si se eliminó
 */
const deleteFromCache = async (key) => {
    if (!redisClient || !isConnected) return false;

    try {
        const result = await redisClient.del(key);
        console.log(`🗑️ Cache DELETE: ${key}`);
        return result > 0;
    } catch (error) {
        console.error('❌ Error deleting from cache:', error);
        return false;
    }
};

/**
 * Invalidar cache por patrón
 * @param {string} pattern - Patrón de claves a eliminar
 * @returns {Promise<number>} - Número de claves eliminadas
 */
const invalidateCachePattern = async (pattern) => {
    if (!redisClient || !isConnected) return 0;

    try {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
            const result = await redisClient.del(keys);
            console.log(`🗑️ Cache PATTERN DELETE: ${pattern} (${result} keys)`);
            return result;
        }
        return 0;
    } catch (error) {
        console.error('❌ Error invalidating cache pattern:', error);
        return 0;
    }
};

/**
 * Middleware de cache para Express
 * @param {string} cacheType - Tipo de cache a usar
 * @param {function} keyGenerator - Función para generar la clave (opcional)
 * @returns {function} - Middleware de Express
 */
const cacheMiddleware = (cacheType, keyGenerator = null) => {
    return async (req, res, next) => {
        // Generar clave de cache
        const clientId = req.params.clientId || req.headers['x-client-id'] || 'default';
        const key = keyGenerator ? 
            keyGenerator(req, clientId) : 
            getCacheKey(cacheType, clientId, req.originalUrl.replace(/[^\w]/g, '_'));

        try {
            // Intentar obtener del cache
            const cachedData = await getFromCache(key);
            
            if (cachedData) {
                return res.json({
                    success: true,
                    data: cachedData,
                    cached: true,
                    timestamp: new Date().toISOString()
                });
            }

            // Si no está en cache, interceptar la respuesta
            const originalSend = res.send;
            res.send = function(data) {
                // Solo cachear respuestas exitosas
                if (res.statusCode === 200 && data) {
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.success && parsed.data) {
                            const ttl = CACHE_TTL[cacheType] || 300;
                            setToCache(key, parsed.data, ttl);
                        }
                    } catch (e) {
                        // Ignorar errores de parsing
                    }
                }
                originalSend.call(this, data);
            };

            next();
        } catch (error) {
            console.error('❌ Cache middleware error:', error);
            next(); // Continuar sin cache
        }
    };
};

/**
 * Obtener estadísticas del cache
 * @returns {Promise<Object>} - Estadísticas de Redis
 */
const getCacheStats = async () => {
    if (!redisClient || !isConnected) {
        return { connected: false, error: 'Redis not available' };
    }

    try {
        const info = await redisClient.info();
        const dbSize = await redisClient.dbSize();
        
        return {
            connected: true,
            keys: dbSize,
            memory: info.used_memory_human || 'unknown',
            hits: info.keyspace_hits || 0,
            misses: info.keyspace_misses || 0,
            uptime: info.uptime_in_seconds || 0
        };
    } catch (error) {
        return { connected: false, error: error.message };
    }
};

/**
 * Limpiar todo el cache
 * @returns {Promise<boolean>} - True si se limpió
 */
const clearAllCache = async () => {
    if (!redisClient || !isConnected) return false;

    try {
        await redisClient.flushDb();
        console.log('🧹 All cache cleared');
        return true;
    } catch (error) {
        console.error('❌ Error clearing cache:', error);
        return false;
    }
};

// Funciones específicas para tipos de datos comunes

/**
 * Cache para productos de un cliente
 */
const productCache = {
    get: (clientId) => getFromCache(getCacheKey('products', clientId)),
    set: (clientId, data) => setToCache(getCacheKey('products', clientId), data, CACHE_TTL.products),
    invalidate: (clientId) => deleteFromCache(getCacheKey('products', clientId))
};

/**
 * Cache para menú de POS
 */
const menuCache = {
    get: (clientId) => getFromCache(getCacheKey('menu', clientId)),
    set: (clientId, data) => setToCache(getCacheKey('menu', clientId), data, CACHE_TTL.menu),
    invalidate: (clientId) => deleteFromCache(getCacheKey('menu', clientId))
};

/**
 * Cache para mesas
 */
const tablesCache = {
    get: (clientId) => getFromCache(getCacheKey('tables', clientId)),
    set: (clientId, data) => setToCache(getCacheKey('tables', clientId), data, CACHE_TTL.tables),
    invalidate: (clientId) => deleteFromCache(getCacheKey('tables', clientId))
};

/**
 * Cache para dashboard
 */
const dashboardCache = {
    get: (clientId, period = 'today') => getFromCache(getCacheKey('dashboard', clientId, period)),
    set: (clientId, data, period = 'today') => setToCache(getCacheKey('dashboard', clientId, period), data, CACHE_TTL.dashboard),
    invalidate: (clientId) => invalidateCachePattern(getCacheKey('dashboard', clientId) + '*')
};

// Inicializar Redis al cargar el módulo
createRedisClient().catch(err => {
    console.error('❌ Failed to initialize Redis:', err);
});

module.exports = {
    // Cliente Redis
    getRedisClient: () => redisClient,
    isRedisConnected: () => isConnected,
    
    // Funciones básicas de cache
    getFromCache,
    setToCache,
    deleteFromCache,
    invalidateCachePattern,
    
    // Utilidades
    getCacheKey,
    cacheMiddleware,
    getCacheStats,
    clearAllCache,
    
    // Caches específicos
    productCache,
    menuCache,
    tablesCache,
    dashboardCache,
    
    // Constantes
    CACHE_TTL
};