-- =====================================================
-- GASTROPYME REALISTIC SEED DATA
-- =====================================================
-- Este archivo llena la base de datos con datos ficticios realistas

-- =====================================================
-- LIMPIAR DATOS EXISTENTES (CUIDADO EN PRODUCCIÓN)
-- =====================================================
TRUNCATE TABLE system.user_sessions CASCADE;
TRUNCATE TABLE system.audit_log CASCADE;
TRUNCATE TABLE restaurant.inventory_movements CASCADE;
TRUNCATE TABLE restaurant.order_items CASCADE;
TRUNCATE TABLE restaurant.orders CASCADE;
TRUNCATE TABLE restaurant.cash_registers CASCADE;
TRUNCATE TABLE restaurant.recipes CASCADE;
TRUNCATE TABLE restaurant.customers CASCADE;
TRUNCATE TABLE restaurant.tables CASCADE;
TRUNCATE TABLE restaurant.ingredients CASCADE;
TRUNCATE TABLE restaurant.products CASCADE;
TRUNCATE TABLE restaurant.categories CASCADE;
TRUNCATE TABLE restaurant.users CASCADE;
TRUNCATE TABLE platform.client_modules CASCADE;
TRUNCATE TABLE platform.clients CASCADE;
TRUNCATE TABLE platform.super_admins CASCADE;
TRUNCATE TABLE platform.plan_limits CASCADE;
TRUNCATE TABLE platform.available_modules CASCADE;
TRUNCATE TABLE system.configurations CASCADE;

-- =====================================================
-- SUPERADMINISTRADORES REALISTAS
-- =====================================================
INSERT INTO platform.super_admins (id, email, password_hash, name, is_active, last_login_at, created_at) VALUES 
-- Contraseña: admin123
('11111111-1111-1111-1111-111111111111', 'admin@gastropyme.com', '$2b$10$8K7vN2kFsE9nX6aB1cQ2v.pD7tE8mL9sK3bV5rC6wN2aY8nM6pJ4Y', 'Emma Rodríguez', true, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '6 months'),
-- Contraseña: super456  
('11111111-1111-1111-1111-111111111112', 'emma.admin@gastropyme.com', '$2b$10$9L8wO3lGtF0oY7bC2dR3w.qE8uF9nM0tL4cW6sD7xO3bZ9oN7qK5Z', 'Ana María Torres', true, NOW() - INTERVAL '1 day', NOW() - INTERVAL '4 months'),
-- Contraseña: gastropyme789
('11111111-1111-1111-1111-111111111113', 'super@gastropyme.com', '$2b$10$0M9xP4mHuG1pZ8cD3eS4x.rF9vG0oN1uM5dX7tE8yP4cA0pO8rL6A', 'Carlos Mendoza', true, NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 months');

-- =====================================================
-- MÓDULOS DISPONIBLES EN LA PLATAFORMA
-- =====================================================
INSERT INTO platform.available_modules (id, name, code, description, icon, is_active, created_at) VALUES 
('22222222-2222-2222-2222-222222222221', 'Punto de Venta (POS)', 'pos', 'Sistema de punto de venta digital con interfaz táctil, procesamiento de órdenes instantáneo y sincronización en tiempo real', '💳', true, NOW() - INTERVAL '8 months'),
('22222222-2222-2222-2222-222222222222', 'Gestión de Usuarios y Caja', 'users_cash', 'Control completo de equipos de trabajo, perfiles de empleados, cierres de caja automáticos y seguridad avanzada', '👥', true, NOW() - INTERVAL '8 months'),
('22222222-2222-2222-2222-222222222223', 'Inventario Inteligente', 'inventory', 'Control automático de costos, descuentos de inventario en tiempo real, alertas de stock bajo y compras inteligentes', '📦', true, NOW() - INTERVAL '8 months'),
('22222222-2222-2222-2222-222222222224', 'Informes y Analytics', 'reports', 'Reportes avanzados con gráficos interactivos, análisis de rentabilidad y identificación de productos estrella', '📈', true, NOW() - INTERVAL '8 months'),
('22222222-2222-2222-2222-222222222225', 'Asesor IA', 'ai_advisor', 'Inteligencia artificial que analiza patrones y ofrece recomendaciones proactivas para optimizar ventas y operaciones', '🤖', true, NOW() - INTERVAL '6 months'),
('22222222-2222-2222-2222-222222222226', 'Gestión de Mesas', 'tables', 'Mapa visual del restaurante, control de estado de mesas en tiempo real y optimización de rotación de clientes', '🪑', true, NOW() - INTERVAL '8 months'),
('22222222-2222-2222-2222-222222222227', 'CRM y Programa de Lealtad', 'crm_loyalty', 'Base de datos de clientes, programa de puntos personalizable y herramientas de marketing directo', '❤️', true, NOW() - INTERVAL '7 months'),
('22222222-2222-2222-2222-222222222228', 'Auditoría y Trazabilidad', 'audit', 'Registro inmutable de todas las transacciones, seguimiento completo de cambios y máxima transparencia operativa', '🔒', true, NOW() - INTERVAL '8 months');

-- =====================================================
-- LÍMITES POR PLAN
-- =====================================================
INSERT INTO platform.plan_limits (plan_type, limit_type, limit_value, created_at) VALUES 
-- Plan Básico ($99,000/mes)
('basico', 'products', 20, NOW()),
('basico', 'customers', 50, NOW()),
('basico', 'users', 2, NOW()),
('basico', 'modules', 3, NOW()),
('basico', 'orders_per_day', 100, NOW()),
('basico', 'storage_mb', 100, NOW()),

-- Plan Emprendedor ($135,000/mes)  
('emprendedor', 'products', 40, NOW()),
('emprendedor', 'customers', 100, NOW()),
('emprendedor', 'users', 5, NOW()),
('emprendedor', 'modules', 5, NOW()),
('emprendedor', 'orders_per_day', 250, NOW()),
('emprendedor', 'storage_mb', 500, NOW()),

-- Plan Profesional ($229,000/mes)
('profesional', 'products', 60, NOW()),
('profesional', 'customers', 200, NOW()),
('profesional', 'users', 8, NOW()),
('profesional', 'modules', 8, NOW()),
('profesional', 'orders_per_day', 500, NOW()),
('profesional', 'storage_mb', 1000, NOW()),

-- Plan Enterprise (personalizado)
('enterprise', 'products', -1, NOW()), -- Ilimitado
('enterprise', 'customers', -1, NOW()),
('enterprise', 'users', -1, NOW()),
('enterprise', 'modules', 8, NOW()),
('enterprise', 'orders_per_day', -1, NOW()),
('enterprise', 'storage_mb', 5000, NOW());

-- =====================================================
-- CLIENTES/RESTAURANTES FICTICIOS REALISTAS
-- =====================================================
INSERT INTO platform.clients (
    id, business_name, contact_name, contact_email, contact_phone, address, city, country, 
    plan_type, status, implementation_date, monthly_fee, setup_fee, subdomain, primary_color, created_at, updated_at
) VALUES 
('33333333-3333-3333-3333-333333333331', 'La Pergola Italiana', 'Giuseppe Rossi', 'giuseppe@lapergola.co', '+57 301 456 7890', 'Carrera 15 #85-32', 'Bogotá', 'Colombia', 'profesional', 'active', '2024-01-15', 229000, 350000, 'pergola', '#D32F2F', NOW() - INTERVAL '7 months', NOW() - INTERVAL '1 week'),

('33333333-3333-3333-3333-333333333332', 'Burger Palace', 'María Elena Vargas', 'maria@burgerpalace.co', '+57 302 567 8901', 'Calle 116 #7-15', 'Bogotá', 'Colombia', 'emprendedor', 'active', '2024-02-20', 135000, 350000, 'burgerpalace', '#FF5722', NOW() - INTERVAL '6 months', NOW() - INTERVAL '3 days'),

('33333333-3333-3333-3333-333333333333', 'Sushi Zen', 'Takeshi Yamamoto', 'takeshi@sushizen.co', '+57 303 678 9012', 'Zona Rosa, Local 203', 'Bogotá', 'Colombia', 'profesional', 'active', '2024-01-10', 229000, 350000, 'sushizen', '#4CAF50', NOW() - INTERVAL '7 months', NOW() - INTERVAL '2 days'),

('33333333-3333-3333-3333-333333333334', 'Café Central', 'Ana Lucía Pérez', 'ana@cafecentral.co', '+57 304 789 0123', 'Carrera 11 #93-20', 'Bogotá', 'Colombia', 'basico', 'active', '2024-03-05', 99000, 350000, 'cafecentral', '#795548', NOW() - INTERVAL '5 months', NOW() - INTERVAL '1 day'),

('33333333-3333-3333-3333-333333333335', 'El Asador Criollo', 'Roberto Martínez', 'roberto@elasador.co', '+57 305 890 1234', 'Calle 85 #11-45', 'Bogotá', 'Colombia', 'emprendedor', 'active', '2024-02-28', 135000, 350000, 'elasador', '#8BC34A', NOW() - INTERVAL '6 months', NOW() - INTERVAL '5 hours'),

('33333333-3333-3333-3333-333333333336', 'Pizza & Pasta Romano', 'Lucía Romano', 'lucia@romano.co', '+57 306 901 2345', 'Carrera 15 #127-18', 'Bogotá', 'Colombia', 'emprendedor', 'active', '2024-03-12', 135000, 350000, 'romano', '#FF9800', NOW() - INTERVAL '5 months', NOW() - INTERVAL '2 hours'),

('33333333-3333-3333-3333-333333333337', 'Mariscos del Caribe', 'Carlos Herrera', 'carlos@mariscoscaribe.co', '+57 307 012 3456', 'Calle 63 #11-58', 'Bogotá', 'Colombia', 'profesional', 'active', '2024-01-25', 229000, 350000, 'mariscoscaribe', '#00BCD4', NOW() - INTERVAL '7 months', NOW() - INTERVAL '6 hours'),

('33333333-3333-3333-3333-333333333338', 'Vegetalia', 'Isabella Green', 'isabella@vegetalia.co', '+57 308 123 4567', 'Carrera 13 #85-67', 'Bogotá', 'Colombia', 'emprendedor', 'active', '2024-04-01', 135000, 350000, 'vegetalia', '#4CAF50', NOW() - INTERVAL '4 months', NOW() - INTERVAL '8 hours'),

('33333333-3333-3333-3333-333333333339', 'Taco Loco Mexicano', 'Diego Fernández', 'diego@tacoloco.co', '+57 309 234 5678', 'Zona T, Local 105', 'Bogotá', 'Colombia', 'basico', 'active', '2024-04-15', 99000, 350000, 'tacoloco', '#FFC107', NOW() - INTERVAL '4 months', NOW() - INTERVAL '12 hours'),

('33333333-3333-3333-3333-333333333340', 'Steakhouse Premium', 'Alejandro Castro', 'alejandro@steakhouse.co', '+57 310 345 6789', 'Carrera 14 #96-15', 'Bogotá', 'Colombia', 'profesional', 'active', '2024-02-10', 229000, 350000, 'steakhouse', '#607D8B', NOW() - INTERVAL '6 months', NOW() - INTERVAL '1 day'),

-- Clientes inactivos para mostrar variedad
('33333333-3333-3333-3333-333333333341', 'Bistro Francés', 'Pierre Dubois', 'pierre@bistro.co', '+57 311 456 7890', 'Calle 70 #5-32', 'Bogotá', 'Colombia', 'emprendedor', 'inactive', '2024-01-05', 135000, 350000, 'bistro', '#9C27B0', NOW() - INTERVAL '7 months', NOW() - INTERVAL '2 months'),

('33333333-3333-3333-3333-333333333342', 'Wok Express', 'Li Wei Chen', 'li@wokexpress.co', '+57 312 567 8901', 'Centro Comercial Andino', 'Bogotá', 'Colombia', 'basico', 'suspended', '2024-03-20', 99000, 350000, 'wokexpress', '#E91E63', NOW() - INTERVAL '5 months', NOW() - INTERVAL '1 month');

-- =====================================================
-- ASIGNACIÓN DE MÓDULOS A CLIENTES
-- =====================================================

-- La Pergola Italiana (Profesional - 8 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333331', id, true, '11111111-1111-1111-1111-111111111111', NOW() - INTERVAL '7 months'
FROM platform.available_modules;

-- Burger Palace (Emprendedor - 5 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333332', id, true, '11111111-1111-1111-1111-111111111111', NOW() - INTERVAL '6 months'
FROM platform.available_modules WHERE code IN ('pos', 'users_cash', 'inventory', 'reports', 'tables');

-- Sushi Zen (Profesional - 8 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333333', id, true, '11111111-1111-1111-1111-111111111112', NOW() - INTERVAL '7 months'
FROM platform.available_modules;

-- Café Central (Básico - 3 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333334', id, true, '11111111-1111-1111-1111-111111111111', NOW() - INTERVAL '5 months'
FROM platform.available_modules WHERE code IN ('pos', 'users_cash', 'inventory');

-- El Asador Criollo (Emprendedor - 5 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333335', id, true, '11111111-1111-1111-1111-111111111112', NOW() - INTERVAL '6 months'
FROM platform.available_modules WHERE code IN ('pos', 'inventory', 'reports', 'tables', 'crm_loyalty');

-- Pizza & Pasta Romano (Emprendedor - 5 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333336', id, true, '11111111-1111-1111-1111-111111111111', NOW() - INTERVAL '5 months'
FROM platform.available_modules WHERE code IN ('pos', 'users_cash', 'inventory', 'reports', 'ai_advisor');

-- Mariscos del Caribe (Profesional - 8 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333337', id, true, '11111111-1111-1111-1111-111111111113', NOW() - INTERVAL '7 months'
FROM platform.available_modules;

-- Vegetalia (Emprendedor - 5 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333338', id, true, '11111111-1111-1111-1111-111111111111', NOW() - INTERVAL '4 months'
FROM platform.available_modules WHERE code IN ('pos', 'inventory', 'reports', 'crm_loyalty', 'ai_advisor');

-- Taco Loco (Básico - 3 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333339', id, true, '11111111-1111-1111-1111-111111111112', NOW() - INTERVAL '4 months'
FROM platform.available_modules WHERE code IN ('pos', 'users_cash', 'reports');

-- Steakhouse Premium (Profesional - 8 módulos)
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by, enabled_at) 
SELECT '33333333-3333-3333-3333-333333333340', id, true, '11111111-1111-1111-1111-111111111113', NOW() - INTERVAL '6 months'
FROM platform.available_modules;

-- =====================================================
-- USUARIOS DE RESTAURANTES
-- =====================================================
-- Contraseña para todos: "resto123"
INSERT INTO restaurant.users (id, client_id, email, password_hash, name, role, is_active, created_at) VALUES 
-- La Pergola Italiana
('44444444-4444-4444-4444-444444444441', '33333333-3333-3333-3333-333333333331', 'admin@lapergola.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Giuseppe Rossi', 'admin', true, NOW() - INTERVAL '7 months'),
('44444444-4444-4444-4444-444444444442', '33333333-3333-3333-3333-333333333331', 'marco@lapergola.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Marco Ferrari', 'employee', true, NOW() - INTERVAL '6 months'),
('44444444-4444-4444-4444-444444444443', '33333333-3333-3333-3333-333333333331', 'sofia@lapergola.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Sofia Benedetti', 'employee', true, NOW() - INTERVAL '5 months'),

-- Burger Palace
('44444444-4444-4444-4444-444444444451', '33333333-3333-3333-3333-333333333332', 'admin@burgerpalace.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'María Elena Vargas', 'admin', true, NOW() - INTERVAL '6 months'),
('44444444-4444-4444-4444-444444444452', '33333333-3333-3333-3333-333333333332', 'juan@burgerpalace.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Juan Carlos Ruiz', 'employee', true, NOW() - INTERVAL '5 months'),

-- Sushi Zen  
('44444444-4444-4444-4444-444444444461', '33333333-3333-3333-3333-333333333333', 'admin@sushizen.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Takeshi Yamamoto', 'admin', true, NOW() - INTERVAL '7 months'),
('44444444-4444-4444-4444-444444444462', '33333333-3333-3333-3333-333333333333', 'yuki@sushizen.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Yuki Tanaka', 'employee', true, NOW() - INTERVAL '6 months'),

-- Café Central
('44444444-4444-4444-4444-444444444471', '33333333-3333-3333-3333-333333333334', 'admin@cafecentral.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Ana Lucía Pérez', 'admin', true, NOW() - INTERVAL '5 months'),

-- El Asador Criollo
('44444444-4444-4444-4444-444444444481', '33333333-3333-3333-3333-333333333335', 'admin@elasador.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Roberto Martínez', 'admin', true, NOW() - INTERVAL '6 months'),
('44444444-4444-4444-4444-444444444482', '33333333-3333-3333-3333-333333333335', 'miguel@elasador.co', '$2b$10$7J6uM1jErD8mW5aA0bP1u.oC6sD7lI8rJ2aU4pB5vL1aX7mL5oI3X', 'Miguel Ángel Torres', 'employee', true, NOW() - INTERVAL '4 months');

-- =====================================================
-- CONFIGURACIONES GLOBALES Y POR CLIENTE
-- =====================================================
INSERT INTO system.configurations (client_id, config_key, config_value, description, is_global, created_at) VALUES 
-- Configuraciones globales
(NULL, 'platform_name', '"GastroPyme"', 'Nombre de la plataforma', true, NOW()),
(NULL, 'platform_version', '"1.2.0"', 'Versión actual de la plataforma', true, NOW()),
(NULL, 'default_currency', '"COP"', 'Moneda por defecto', true, NOW()),
(NULL, 'default_tax_rate', '0.19', 'Tasa de impuesto por defecto (19%)', true, NOW()),
(NULL, 'max_file_upload_size', '10485760', 'Tamaño máximo de archivo en bytes (10MB)', true, NOW()),
(NULL, 'support_email', '"soporte@gastropyme.com"', 'Email de soporte técnico', true, NOW()),
(NULL, 'backup_retention_days', '30', 'Días de retención de backups', true, NOW()),

-- Configuraciones específicas de La Pergola Italiana
('33333333-3333-3333-3333-333333333331', 'business_hours', '{"monday": {"open": "17:00", "close": "23:00"}, "tuesday": {"open": "17:00", "close": "23:00"}, "wednesday": {"open": "17:00", "close": "23:00"}, "thursday": {"open": "17:00", "close": "23:00"}, "friday": {"open": "17:00", "close": "00:00"}, "saturday": {"open": "12:00", "close": "00:00"}, "sunday": {"open": "12:00", "close": "22:00"}}', 'Horarios de atención', false, NOW()),
('33333333-3333-3333-3333-333333333331', 'tax_rate', '0.19', 'Tasa de impuesto', false, NOW()),
('33333333-3333-3333-3333-333333333331', 'currency', '"COP"', 'Moneda del restaurante', false, NOW()),
('33333333-3333-3333-3333-333333333331', 'loyalty_program', '{"points_per_peso": 0.02, "peso_per_point": 50}', 'Programa de lealtad: 2% en puntos', false, NOW()),

-- Burger Palace
('33333333-3333-3333-3333-333333333332', 'business_hours', '{"monday": {"open": "11:00", "close": "22:00"}, "tuesday": {"open": "11:00", "close": "22:00"}, "wednesday": {"open": "11:00", "close": "22:00"}, "thursday": {"open": "11:00", "close": "22:00"}, "friday": {"open": "11:00", "close": "23:00"}, "saturday": {"open": "11:00", "close": "23:00"}, "sunday": {"open": "12:00", "close": "21:00"}}', 'Horarios de atención', false, NOW()),
('33333333-3333-3333-3333-333333333332', 'loyalty_program', '{"points_per_peso": 0.015, "peso_per_point": 67}', 'Programa de lealtad: 1.5% en puntos', false, NOW());

-- =====================================================
-- ESTADÍSTICAS PARA HACER EL DASHBOARD REALISTA
-- =====================================================

-- Crear algunas órdenes ficticias para generar ingresos realistas
-- Esto se hará en un script separado de datos transaccionales

-- Actualizar last_login de algunos superadmins para realismo
UPDATE platform.super_admins SET last_login_at = NOW() - INTERVAL '30 minutes' WHERE email = 'admin@gastropyme.com';
UPDATE platform.super_admins SET last_login_at = NOW() - INTERVAL '2 days' WHERE email = 'emma.admin@gastropyme.com';