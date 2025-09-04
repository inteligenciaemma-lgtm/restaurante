-- ================================================
-- GASTROPYME OPTIMIZED DATABASE INDEXES
-- Índices específicos para mejorar performance según Plan QA
-- ================================================

-- IMPORTANTE: Ejecutar estos índices en orden para optimizar consultas frecuentes

-- =====================================================
-- ÍNDICES PARA ÓRDENES (queries más frecuentes)
-- =====================================================

-- Índice compuesto para órdenes por cliente y fecha (reportes diarios)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_client_date 
ON restaurant.orders (client_id, DATE(created_at)) 
INCLUDE (total_amount, status, order_type);

-- Índice para órdenes activas por cliente (POS)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_active 
ON restaurant.orders (client_id, status, created_at) 
WHERE status IN ('pending', 'preparing', 'ready');

-- Índice para órdenes por mesa (estado de mesas)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_table_status 
ON restaurant.orders (table_id, status) 
WHERE status IN ('pending', 'preparing', 'ready');

-- Índice para historial de órdenes por cliente
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_history 
ON restaurant.orders (client_id, created_at DESC) 
WHERE status IN ('paid', 'cancelled');

-- =====================================================
-- ÍNDICES PARA PRODUCTOS E INVENTARIO
-- =====================================================

-- Índice para productos activos por cliente (menú POS)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_active 
ON restaurant.products (client_id, is_active, sort_order) 
WHERE is_active = true;

-- Índice para productos por categoría
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_category 
ON restaurant.products (client_id, category_id, is_active) 
WHERE is_active = true;

-- Índice para búsqueda de productos por nombre/descripción
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_search 
ON restaurant.products USING gin(to_tsvector('spanish', name || ' ' || COALESCE(description, ''))) 
WHERE is_active = true;

-- Índice para productos disponibles (POS filtering)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_available 
ON restaurant.products (client_id, is_available, is_active) 
WHERE is_active = true AND is_available = true;

-- Índice para ingredientes con stock bajo (alertas)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_ingredients_low_stock 
ON restaurant.ingredients (client_id, current_stock, minimum_stock) 
WHERE is_active = true AND current_stock <= minimum_stock;

-- =====================================================
-- ÍNDICES PARA ITEMS DE ÓRDENES
-- =====================================================

-- Índice para items por orden (detalles de orden)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_items_order 
ON restaurant.order_items (order_id, client_id);

-- Índice para análisis de productos más vendidos
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_items_product_stats 
ON restaurant.order_items (client_id, product_id, created_at) 
INCLUDE (quantity, total_price);

-- =====================================================
-- ÍNDICES PARA MESAS
-- =====================================================

-- Índice para mesas activas por cliente
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tables_client_active 
ON restaurant.tables (client_id, is_active, status) 
WHERE is_active = true;

-- Índice espacial para posición de mesas (layout visual)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tables_position 
ON restaurant.tables (client_id, position_x, position_y) 
WHERE is_active = true;

-- =====================================================
-- ÍNDICES PARA USUARIOS Y AUDITORÍA
-- =====================================================

-- Índice para usuarios activos por cliente
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_client_active 
ON usuarios (client_id, activo, rol) 
WHERE activo = true;

-- Índice para login de usuarios por email
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_login 
ON usuarios (email, activo) 
WHERE activo = true;

-- Índice para logs de auditoría por cliente y fecha
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_client_date 
ON audit.logs (client_id, created_at DESC) 
INCLUDE (action, table_name, user_id);

-- =====================================================
-- ÍNDICES PARA CATEGORÍAS
-- =====================================================

-- Índice para categorías activas por cliente
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_categories_client_active 
ON restaurant.categories (client_id, is_active, sort_order) 
WHERE is_active = true;

-- =====================================================
-- ÍNDICES PARA CLIENTES PLATFORM (SuperAdmin)
-- =====================================================

-- Índice para clientes activos
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_clients_status 
ON platform.clients (status, created_at DESC);

-- Índice para búsqueda de clientes por email
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_clients_email 
ON platform.clients (contact_email, status);

-- Índice para clientes por subdominio
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_clients_subdomain 
ON platform.clients (subdomain) 
WHERE status IN ('active', 'trial');

-- Índice para módulos de cliente
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_client_modules 
ON platform.client_modules (client_id, is_enabled, module_id) 
WHERE is_enabled = true;

-- =====================================================
-- ÍNDICES PARA MOVIMIENTOS DE INVENTARIO
-- =====================================================

-- Índice para movimientos por ingrediente y fecha
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_inventory_movements 
ON restaurant.inventory_movements (client_id, ingredient_id, created_at DESC) 
INCLUDE (movement_type, quantity);

-- =====================================================
-- ÍNDICES PARA CAJA Y TRANSACCIONES
-- =====================================================

-- Índice para sesiones de caja por usuario y fecha
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cash_sessions_user_date 
ON restaurant.cash_sessions (client_id, user_id, DATE(opened_at)) 
INCLUDE (status, opening_balance, closing_balance);

-- Índice para transacciones por sesión
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cash_transactions_session 
ON restaurant.cash_transactions (cash_session_id, transaction_type, created_at);

-- =====================================================
-- ÍNDICES PARTIALES PARA PERFORMANCE
-- =====================================================

-- Índice para órdenes del día actual (muy frecuente)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_today 
ON restaurant.orders (client_id, created_at, status, total_amount) 
WHERE DATE(created_at) = CURRENT_DATE;

-- Índice para productos sin stock (alertas críticas)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_no_stock 
ON restaurant.products (client_id, name) 
WHERE is_active = true AND is_available = false;

-- =====================================================
-- ÍNDICES PARA ANÁLISIS Y REPORTES
-- =====================================================

-- Índice para reportes de ventas por período
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_period_analysis 
ON restaurant.orders (client_id, DATE_TRUNC('day', created_at), status) 
WHERE status = 'paid';

-- Índice para análisis de productos por categoría
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_category_analysis 
ON restaurant.products (client_id, category_id, is_active, created_at) 
WHERE is_active = true;

-- =====================================================
-- ESTADÍSTICAS Y OPTIMIZACIÓN
-- =====================================================

-- Actualizar estadísticas después de crear índices
ANALYZE restaurant.orders;
ANALYZE restaurant.products;
ANALYZE restaurant.order_items;
ANALYZE restaurant.tables;
ANALYZE restaurant.ingredients;
ANALYZE usuarios;
ANALYZE platform.clients;

-- =====================================================
-- COMENTARIOS PARA DOCUMENTACIÓN
-- =====================================================

COMMENT ON INDEX idx_orders_client_date IS 'Optimiza consultas de reportes diarios y análisis por cliente';
COMMENT ON INDEX idx_orders_active IS 'Acelera consultas POS para órdenes activas';
COMMENT ON INDEX idx_products_active IS 'Optimiza carga de menú en POS';
COMMENT ON INDEX idx_products_search IS 'Permite búsqueda full-text en productos';
COMMENT ON INDEX idx_ingredients_low_stock IS 'Alertas rápidas de stock bajo';
COMMENT ON INDEX idx_tables_client_active IS 'Optimiza vista de mesas en tiempo real';
COMMENT ON INDEX idx_users_client_active IS 'Acelera gestión de usuarios por cliente';

-- =====================================================
-- CONFIGURACIONES DE OPTIMIZACIÓN
-- =====================================================

-- Configurar trabajo de mantenimiento automático
-- (Solo para PostgreSQL, ajustar según la configuración del servidor)

-- Configurar autovacuum más agresivo para tablas frecuentemente actualizadas
ALTER TABLE restaurant.orders SET (autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE restaurant.order_items SET (autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE restaurant.tables SET (autovacuum_vacuum_scale_factor = 0.2);

-- =====================================================
-- VERIFICACIÓN DE ÍNDICES
-- =====================================================

-- Query para verificar que los índices se crearon correctamente
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename IN (
    'orders', 'products', 'order_items', 'tables', 
    'ingredients', 'usuarios', 'clients'
) 
ORDER BY schemaname, tablename, indexname;