// ================================================
// GASTROPYME QUERY CACHE - Optimización de Consultas SQL
// ================================================

const { getFromCache, setToCache, getCacheKey, CACHE_TTL } = require('../config/redis');
const { query } = require('../config/database');

/**
 * Wrapper para consultas SQL con cache automático
 * @param {string} sql - Consulta SQL
 * @param {Array} params - Parámetros de la consulta
 * @param {Object} options - Opciones de cache
 * @returns {Promise<Object>} - Resultado de la consulta
 */
const cachedQuery = async (sql, params = [], options = {}) => {
    const {
        cacheKey = null,
        ttl = 300, // 5 minutos por defecto
        skipCache = false,
        cacheType = 'query'
    } = options;

    // Si no hay clave de cache, generar una basada en la consulta
    let finalCacheKey = cacheKey;
    if (!finalCacheKey && !skipCache) {
        const queryHash = require('crypto')
            .createHash('md5')
            .update(sql + JSON.stringify(params))
            .digest('hex');
        finalCacheKey = `query:${queryHash}`;
    }

    // Intentar obtener del cache primero
    if (!skipCache && finalCacheKey) {
        const cachedResult = await getFromCache(finalCacheKey);
        if (cachedResult) {
            return {
                ...cachedResult,
                cached: true
            };
        }
    }

    // Ejecutar consulta original
    try {
        const result = await query(sql, params);
        
        // Guardar en cache si está habilitado
        if (!skipCache && finalCacheKey && result.rows) {
            await setToCache(finalCacheKey, {
                rows: result.rows,
                rowCount: result.rowCount,
                fields: result.fields,
                command: result.command
            }, ttl);
        }

        return {
            ...result,
            cached: false
        };
    } catch (error) {
        console.error('❌ Error in cached query:', error);
        throw error;
    }
};

/**
 * Cache específico para consultas de productos
 * @param {string} clientId - ID del cliente
 * @param {Object} filters - Filtros opcionales
 * @returns {Promise<Array>} - Lista de productos
 */
const getCachedProducts = async (clientId, filters = {}) => {
    const { category_id, is_available, search } = filters;
    
    let sql = `
        SELECT 
            p.id,
            p.name,
            p.description,
            p.price,
            p.cost,
            p.emoji,
            p.sku,
            p.is_available,
            p.preparation_time,
            c.name as category_name,
            c.color as category_color
        FROM restaurant.products p
        LEFT JOIN restaurant.categories c ON p.category_id = c.id
        WHERE p.client_id = $1 AND p.is_active = true
    `;
    
    const params = [clientId];
    let paramIndex = 2;

    // Agregar filtros dinámicamente
    if (category_id) {
        sql += ` AND p.category_id = $${paramIndex}`;
        params.push(category_id);
        paramIndex++;
    }

    if (is_available !== undefined) {
        sql += ` AND p.is_available = $${paramIndex}`;
        params.push(is_available);
        paramIndex++;
    }

    if (search) {
        sql += ` AND (p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`;
        params.push(`%${search}%`);
        paramIndex++;
    }

    sql += ` ORDER BY p.sort_order, p.name`;

    const cacheKey = getCacheKey('products', clientId, 
        JSON.stringify(filters).replace(/[^\w]/g, '_'));

    const result = await cachedQuery(sql, params, {
        cacheKey,
        ttl: CACHE_TTL.products
    });

    return result.rows || [];
};

/**
 * Cache para menú completo de POS
 * @param {string} clientId - ID del cliente
 * @returns {Promise<Object>} - Menú con categorías y productos
 */
const getCachedMenu = async (clientId) => {
    const cacheKey = getCacheKey('menu', clientId);
    const cachedMenu = await getFromCache(cacheKey);
    
    if (cachedMenu) {
        return cachedMenu;
    }

    // Obtener categorías
    const categoriesQuery = `
        SELECT id, name, color, sort_order
        FROM restaurant.categories
        WHERE client_id = $1 AND is_active = true
        ORDER BY sort_order, name
    `;

    // Obtener productos
    const productsQuery = `
        SELECT 
            p.id,
            p.name,
            p.description,
            p.price,
            p.cost,
            p.emoji,
            p.category_id,
            p.is_available,
            p.preparation_time
        FROM restaurant.products p
        WHERE p.client_id = $1 AND p.is_active = true
        ORDER BY p.sort_order, p.name
    `;

    try {
        const [categoriesResult, productsResult] = await Promise.all([
            query(categoriesQuery, [clientId]),
            query(productsQuery, [clientId])
        ]);

        const menuData = {
            categories: categoriesResult.rows,
            products: productsResult.rows
        };

        // Guardar en cache
        await setToCache(cacheKey, menuData, CACHE_TTL.menu);

        return menuData;
    } catch (error) {
        console.error('❌ Error getting cached menu:', error);
        throw error;
    }
};

/**
 * Cache para estado de mesas
 * @param {string} clientId - ID del cliente
 * @returns {Promise<Array>} - Estado de todas las mesas
 */
const getCachedTables = async (clientId) => {
    const sql = `
        SELECT 
            t.id,
            t.table_number,
            t.capacity,
            t.status,
            t.position_x,
            t.position_y,
            o.order_number,
            o.total_amount,
            o.created_at as order_time
        FROM restaurant.tables t
        LEFT JOIN restaurant.orders o ON t.id = o.table_id 
            AND o.status IN ('pending', 'preparing', 'ready')
        WHERE t.client_id = $1 AND t.is_active = true
        ORDER BY t.table_number
    `;

    const cacheKey = getCacheKey('tables', clientId);

    const result = await cachedQuery(sql, [clientId], {
        cacheKey,
        ttl: CACHE_TTL.tables
    });

    return result.rows || [];
};

/**
 * Cache para inventario con niveles de stock
 * @param {string} clientId - ID del cliente
 * @returns {Promise<Array>} - Inventario con alertas
 */
const getCachedInventory = async (clientId) => {
    const sql = `
        SELECT 
            id,
            name,
            unit,
            current_stock,
            minimum_stock,
            cost_per_unit,
            CASE 
                WHEN current_stock <= 0 THEN 'out_of_stock'
                WHEN current_stock <= minimum_stock THEN 'low'
                WHEN current_stock <= (minimum_stock * 1.5) THEN 'medium'
                ELSE 'good'
            END as stock_status,
            (current_stock * cost_per_unit) as total_value
        FROM restaurant.ingredients
        WHERE client_id = $1 AND is_active = true
        ORDER BY 
            CASE 
                WHEN current_stock <= 0 THEN 1
                WHEN current_stock <= minimum_stock THEN 2
                ELSE 3
            END,
            name
    `;

    const cacheKey = getCacheKey('inventory', clientId);

    const result = await cachedQuery(sql, [clientId], {
        cacheKey,
        ttl: CACHE_TTL.inventory
    });

    return result.rows || [];
};

/**
 * Cache para órdenes activas con detalles
 * @param {string} clientId - ID del cliente
 * @returns {Promise<Array>} - Órdenes activas
 */
const getCachedActiveOrders = async (clientId) => {
    const sql = `
        SELECT 
            o.id,
            o.order_number,
            o.status,
            o.order_type,
            o.total_amount,
            o.created_at,
            t.table_number,
            u.nombre as server_name,
            COUNT(oi.id) as items_count,
            STRING_AGG(p.name, ', ') as items_summary
        FROM restaurant.orders o
        LEFT JOIN restaurant.tables t ON o.table_id = t.id
        LEFT JOIN usuarios u ON o.user_id = u.id
        LEFT JOIN restaurant.order_items oi ON o.id = oi.order_id
        LEFT JOIN restaurant.products p ON oi.product_id = p.id
        WHERE o.client_id = $1 AND o.status IN ('pending', 'preparing', 'ready')
        GROUP BY o.id, o.order_number, o.status, o.order_type, o.total_amount, 
                 o.created_at, t.table_number, u.nombre
        ORDER BY 
            CASE o.status
                WHEN 'ready' THEN 1
                WHEN 'preparing' THEN 2
                WHEN 'pending' THEN 3
                ELSE 4
            END,
            o.created_at
    `;

    const cacheKey = getCacheKey('orders_active', clientId);

    const result = await cachedQuery(sql, [clientId], {
        cacheKey,
        ttl: CACHE_TTL.orders_active
    });

    return result.rows || [];
};

/**
 * Cache para reportes de ventas diarias
 * @param {string} clientId - ID del cliente
 * @param {string} date - Fecha en formato YYYY-MM-DD
 * @returns {Promise<Object>} - Reporte de ventas
 */
const getCachedDailySales = async (clientId, date = null) => {
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    const sql = `
        SELECT 
            COUNT(*) as total_orders,
            COUNT(CASE WHEN status = 'paid' THEN 1 END) as completed_orders,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END), 0) as total_sales,
            COALESCE(AVG(CASE WHEN status = 'paid' THEN total_amount ELSE NULL END), 0) as average_ticket,
            COUNT(DISTINCT table_id) as tables_used
        FROM restaurant.orders
        WHERE client_id = $1 AND DATE(created_at) = $2
    `;

    const cacheKey = getCacheKey('daily_sales', clientId, targetDate);

    const result = await cachedQuery(sql, [clientId, targetDate], {
        cacheKey,
        ttl: CACHE_TTL.reports
    });

    return result.rows[0] || {};
};

/**
 * Invalidar cache relacionado con productos
 * @param {string} clientId - ID del cliente
 */
const invalidateProductCache = async (clientId) => {
    const patterns = [
        getCacheKey('products', clientId) + '*',
        getCacheKey('menu', clientId) + '*'
    ];

    for (const pattern of patterns) {
        await require('../config/redis').invalidateCachePattern(pattern);
    }
};

/**
 * Invalidar cache relacionado con órdenes
 * @param {string} clientId - ID del cliente
 */
const invalidateOrderCache = async (clientId) => {
    const patterns = [
        getCacheKey('orders_active', clientId) + '*',
        getCacheKey('tables', clientId) + '*',
        getCacheKey('daily_sales', clientId) + '*',
        getCacheKey('dashboard', clientId) + '*'
    ];

    for (const pattern of patterns) {
        await require('../config/redis').invalidateCachePattern(pattern);
    }
};

/**
 * Invalidar cache relacionado con inventario
 * @param {string} clientId - ID del cliente
 */
const invalidateInventoryCache = async (clientId) => {
    const patterns = [
        getCacheKey('inventory', clientId) + '*'
    ];

    for (const pattern of patterns) {
        await require('../config/redis').invalidateCachePattern(pattern);
    }
};

module.exports = {
    // Función base
    cachedQuery,
    
    // Consultas específicas con cache
    getCachedProducts,
    getCachedMenu,
    getCachedTables,
    getCachedInventory,
    getCachedActiveOrders,
    getCachedDailySales,
    
    // Invalidación de cache
    invalidateProductCache,
    invalidateOrderCache,
    invalidateInventoryCache
};