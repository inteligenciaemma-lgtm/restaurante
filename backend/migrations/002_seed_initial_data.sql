-- =====================================================
-- GASTROPYME INITIAL DATA SEEDER
-- =====================================================
-- Este archivo pobla la base de datos con datos iniciales necesarios

-- =====================================================
-- SUPERADMIN INICIAL
-- =====================================================
-- Contraseña: Emma#17219396 (hasheada con bcrypt)
INSERT INTO platform.super_admins (id, email, password_hash, name, is_active) VALUES 
(
    '00000000-0000-0000-0000-000000000001',
    'emma@gastropyme.com', 
    '$2b$10$xK8vZ9mFsB9gX7aE2cR1v.pG8tF7mN9sL3cV4rE6wQ2aX8nM7pK5Y', -- Emma#17219396
    'Emma Administrador',
    true
) ON CONFLICT (email) DO NOTHING;

-- =====================================================
-- MÓDULOS DISPONIBLES EN LA PLATAFORMA
-- =====================================================
INSERT INTO platform.available_modules (id, name, code, description, icon, is_active) VALUES 
(
    '10000000-0000-0000-0000-000000000001',
    'Punto de Venta (POS)',
    'pos',
    'Punto de venta digital rápido e intuitivo con interfaz táctil y órdenes instantáneas',
    '💳',
    true
),
(
    '10000000-0000-0000-0000-000000000002',
    'Gestión de Usuarios y Caja',
    'users_cash',
    'Control de equipo y dinero con perfiles de empleados y cierres de caja',
    '👥',
    true
),
(
    '10000000-0000-0000-0000-000000000003',
    'Inventario',
    'inventory',
    'Control total de costos con descuento automático y compras inteligentes',
    '📦',
    true
),
(
    '10000000-0000-0000-0000-000000000004',
    'Informes',
    'reports',
    'Decisiones basadas en datos con gráficos claros y análisis de rentabilidad',
    '📈',
    true
),
(
    '10000000-0000-0000-0000-000000000005',
    'Asesor IA',
    'ai_advisor',
    'Consultor personal inteligente con consejos proactivos y optimización automática',
    '🤖',
    true
),
(
    '10000000-0000-0000-0000-000000000006',
    'Gestión de Mesas',
    'tables',
    'Mapa digital del restaurante con estado en tiempo real y mejor rotación',
    '🪑',
    true
),
(
    '10000000-0000-0000-0000-000000000007',
    'CRM y Lealtad',
    'crm_loyalty',
    'Sistema para convertir clientes en fanáticos con programa de puntos',
    '❤️',
    true
),
(
    '10000000-0000-0000-0000-000000000008',
    'Auditoría',
    'audit',
    'Registro inborrable de acciones con máxima seguridad y transparencia',
    '🔒',
    true
) ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- LÍMITES POR PLAN
-- =====================================================
INSERT INTO platform.plan_limits (plan_type, limit_type, limit_value) VALUES 
-- Plan Básico
('basico', 'products', 20),
('basico', 'customers', 50),
('basico', 'users', 2),
('basico', 'modules', 3),

-- Plan Emprendedor
('emprendedor', 'products', 40),
('emprendedor', 'customers', 100),
('emprendedor', 'users', 5),
('emprendedor', 'modules', 5),

-- Plan Profesional
('profesional', 'products', 60),
('profesional', 'customers', 200),
('profesional', 'users', 8),
('profesional', 'modules', 8)
ON CONFLICT (plan_type, limit_type) DO UPDATE SET 
    limit_value = EXCLUDED.limit_value;

-- =====================================================
-- CLIENTE DEMO
-- =====================================================
INSERT INTO platform.clients (
    id,
    business_name,
    contact_name,
    contact_email,
    contact_phone,
    address,
    city,
    country,
    plan_type,
    status,
    implementation_date,
    monthly_fee,
    setup_fee,
    subdomain,
    primary_color
) VALUES (
    '20000000-0000-0000-0000-000000000001',
    'Restaurante Demo',
    'Juan Pérez',
    'demo@restaurante.com',
    '+57 300 123 4567',
    'Calle 123 #45-67',
    'Bogotá',
    'Colombia',
    'emprendedor',
    'active',
    CURRENT_DATE,
    135000,
    350000,
    'demo',
    '#4CAF50'
) ON CONFLICT (contact_email) DO NOTHING;

-- =====================================================
-- MÓDULOS ACTIVOS PARA EL CLIENTE DEMO
-- =====================================================
INSERT INTO platform.client_modules (client_id, module_id, is_enabled, enabled_by) 
SELECT 
    '20000000-0000-0000-0000-000000000001',
    id,
    true,
    '00000000-0000-0000-0000-000000000001'
FROM platform.available_modules 
WHERE code IN ('pos', 'users_cash', 'inventory', 'reports', 'tables')
ON CONFLICT (client_id, module_id) DO NOTHING;

-- =====================================================
-- USUARIO ADMIN DEL RESTAURANTE DEMO
-- =====================================================
INSERT INTO restaurant.users (
    id,
    client_id,
    email,
    password_hash,
    name,
    role,
    is_active
) VALUES (
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'admin@demo.restaurante.com',
    '$2b$10$xK8vZ9mFsB9gX7aE2cR1v.pG8tF7mN9sL3cV4rE6wQ2aX8nM7pK5Y', -- Emma#17219396
    'Admin Demo',
    'admin',
    true
) ON CONFLICT (client_id, email) DO NOTHING;

-- =====================================================
-- EMPLEADO DEL RESTAURANTE DEMO
-- =====================================================
INSERT INTO restaurant.users (
    id,
    client_id,
    email,
    password_hash,
    name,
    role,
    is_active
) VALUES (
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'empleado@demo.restaurante.com',
    '$2b$10$xK8vZ9mFsB9gX7aE2cR1v.pG8tF7mN9sL3cV4rE6wQ2aX8nM7pK5Y', -- Emma#17219396
    'Carlos López',
    'employee',
    true
) ON CONFLICT (client_id, email) DO NOTHING;

-- =====================================================
-- CATEGORÍAS DE PRODUCTOS DEMO
-- =====================================================
INSERT INTO restaurant.categories (id, client_id, name, description, color, sort_order) VALUES 
(
    '40000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'Principales',
    'Platos principales del menú',
    '#FF6B6B',
    1
),
(
    '40000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'Bebidas',
    'Bebidas calientes y frías',
    '#4ECDC4',
    2
),
(
    '40000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    'Postres',
    'Postres y dulces',
    '#45B7D1',
    3
),
(
    '40000000-0000-0000-0000-000000000004',
    '20000000-0000-0000-0000-000000000001',
    'Ensaladas',
    'Ensaladas frescas y saludables',
    '#96CEB4',
    4
) ON CONFLICT (client_id, name) DO NOTHING;

-- =====================================================
-- PRODUCTOS DEMO
-- =====================================================
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, is_available, sort_order) VALUES 
(
    '50000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    'Hamburguesa Clásica',
    'Hamburguesa de carne con queso, lechuga, tomate y papas fritas',
    18500,
    8500,
    '🍔',
    'HAM001',
    true,
    1
),
(
    '50000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    'Pizza Margarita',
    'Pizza tradicional con tomate, mozzarella y albahaca',
    25000,
    12000,
    '🍕',
    'PIZ001',
    true,
    2
),
(
    '50000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000004',
    'Ensalada César',
    'Lechuga romana, pollo a la parrilla, crutones y aderezo césar',
    15000,
    7500,
    '🥗',
    'ENS001',
    true,
    3
),
(
    '50000000-0000-0000-0000-000000000004',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000002',
    'Café Americano',
    'Café negro tradicional',
    5500,
    2000,
    '☕',
    'BEB001',
    true,
    4
),
(
    '50000000-0000-0000-0000-000000000005',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000003',
    'Postre del Día',
    'Postre especial que cambia diariamente',
    12000,
    5500,
    '🍰',
    'POS001',
    true,
    5
),
(
    '50000000-0000-0000-0000-000000000006',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    'Sándwich Club',
    'Sándwich triple con pollo, tocineta, lechuga y tomate',
    16000,
    7000,
    '🥪',
    'SAN001',
    true,
    6
),
(
    '50000000-0000-0000-0000-000000000007',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000002',
    'Jugo Natural',
    'Jugo de fruta natural del día',
    8000,
    3500,
    '🥤',
    'BEB002',
    true,
    7
),
(
    '50000000-0000-0000-0000-000000000008',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000003',
    'Torta de Chocolate',
    'Deliciosa torta de chocolate con crema',
    14000,
    6500,
    '🎂',
    'POS002',
    true,
    8
) ON CONFLICT (client_id, name) DO NOTHING;

-- =====================================================
-- INGREDIENTES DEMO
-- =====================================================
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit) VALUES 
(
    '60000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'Carne molida',
    'kg',
    25.0,
    10.0,
    18000
),
(
    '60000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'Queso mozzarella',
    'kg',
    5.0,
    8.0,
    25000
),
(
    '60000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    'Tomates',
    'kg',
    15.0,
    5.0,
    4000
),
(
    '60000000-0000-0000-0000-000000000004',
    '20000000-0000-0000-0000-000000000001',
    'Lechuga',
    'kg',
    8.0,
    3.0,
    3500
),
(
    '60000000-0000-0000-0000-000000000005',
    '20000000-0000-0000-0000-000000000001',
    'Pan hamburguesa',
    'unidad',
    50,
    20,
    1200
),
(
    '60000000-0000-0000-0000-000000000006',
    '20000000-0000-0000-0000-000000000001',
    'Café en grano',
    'kg',
    10.0,
    5.0,
    35000
),
(
    '60000000-0000-0000-0000-000000000007',
    '20000000-0000-0000-0000-000000000001',
    'Harina de trigo',
    'kg',
    20.0,
    10.0,
    3000
),
(
    '60000000-0000-0000-0000-000000000008',
    '20000000-0000-0000-0000-000000000001',
    'Huevos',
    'unidad',
    100,
    50,
    600
) ON CONFLICT (client_id, name) DO NOTHING;

-- =====================================================
-- MESAS DEMO
-- =====================================================
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y) VALUES 
(
    '70000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '1',
    4,
    'available',
    10.0,
    10.0
),
(
    '70000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    '2',
    2,
    'occupied',
    30.0,
    10.0
),
(
    '70000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    '3',
    6,
    'available',
    50.0,
    10.0
),
(
    '70000000-0000-0000-0000-000000000004',
    '20000000-0000-0000-0000-000000000001',
    '4',
    4,
    'reserved',
    10.0,
    30.0
),
(
    '70000000-0000-0000-0000-000000000005',
    '20000000-0000-0000-0000-000000000001',
    '5',
    2,
    'occupied',
    30.0,
    30.0
),
(
    '70000000-0000-0000-0000-000000000006',
    '20000000-0000-0000-0000-000000000001',
    '6',
    8,
    'available',
    50.0,
    30.0
) ON CONFLICT (client_id, table_number) DO NOTHING;

-- =====================================================
-- CLIENTES DEMO
-- =====================================================
INSERT INTO restaurant.customers (id, client_id, name, email, phone, loyalty_points, total_visits, total_spent, last_visit_at) VALUES 
(
    '80000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'Ana García',
    'ana.garcia@email.com',
    '+57 300 111 2222',
    150,
    12,
    420000,
    NOW() - INTERVAL '2 days'
),
(
    '80000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'Carlos Mendoza',
    'carlos.mendoza@email.com',
    '+57 301 333 4444',
    85,
    8,
    280000,
    NOW() - INTERVAL '1 week'
),
(
    '80000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    'María Rodríguez',
    'maria.rodriguez@email.com',
    '+57 302 555 6666',
    220,
    18,
    650000,
    NOW() - INTERVAL '1 day'
) ON CONFLICT (client_id, email) DO NOTHING;

-- =====================================================
-- CONFIGURACIONES GLOBALES
-- =====================================================
INSERT INTO system.configurations (client_id, config_key, config_value, description, is_global) VALUES 
(NULL, 'platform_name', '"GastroPyme"', 'Nombre de la plataforma', true),
(NULL, 'platform_version', '"1.0.0"', 'Versión actual de la plataforma', true),
(NULL, 'default_currency', '"COP"', 'Moneda por defecto', true),
(NULL, 'default_tax_rate', '0.19', 'Tasa de impuesto por defecto (19%)', true),
(NULL, 'max_file_upload_size', '5242880', 'Tamaño máximo de archivo en bytes (5MB)', true)
ON CONFLICT (client_id, config_key) DO NOTHING;

-- =====================================================
-- CONFIGURACIONES DEL CLIENTE DEMO
-- =====================================================
INSERT INTO system.configurations (client_id, config_key, config_value, description, is_global) VALUES 
(
    '20000000-0000-0000-0000-000000000001',
    'business_hours',
    '{"monday": {"open": "08:00", "close": "22:00"}, "tuesday": {"open": "08:00", "close": "22:00"}, "wednesday": {"open": "08:00", "close": "22:00"}, "thursday": {"open": "08:00", "close": "22:00"}, "friday": {"open": "08:00", "close": "23:00"}, "saturday": {"open": "09:00", "close": "23:00"}, "sunday": {"open": "09:00", "close": "21:00"}}',
    'Horarios de atención del restaurante',
    false
),
(
    '20000000-0000-0000-0000-000000000001',
    'tax_rate',
    '0.19',
    'Tasa de impuesto del restaurante',
    false
),
(
    '20000000-0000-0000-0000-000000000001',
    'loyalty_program',
    '{"points_per_peso": 0.01, "peso_per_point": 100}',
    'Configuración del programa de lealtad',
    false
),
(
    '20000000-0000-0000-0000-000000000001',
    'notification_settings',
    '{"low_inventory": true, "new_orders": true, "daily_reports": true}',
    'Configuraciones de notificaciones',
    false
)
ON CONFLICT (client_id, config_key) DO NOTHING;