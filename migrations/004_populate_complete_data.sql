-- ================================================
-- GASTROPYME: POBLACIÓN COMPLETA DE DATOS - 100%
-- ================================================

-- 1. POBLAR CLIENTES (RESTAURANTES) CON DATOS REALISTAS
INSERT INTO clients (id, name, email, phone, plan, status, database_name, subdomain, created_at) VALUES
('rest_001', 'La Brasa Roja', 'admin@labrasaroja.com', '+57 300 123 4567', 'profesional', 'active', 'rest_001_db', 'labrasaroja', NOW() - INTERVAL '6 months'),
('rest_002', 'El Corral Gourmet', 'info@elcorral.com', '+57 301 234 5678', 'profesional', 'active', 'rest_002_db', 'elcorral', NOW() - INTERVAL '5 months'),
('rest_003', 'Sushi Bar Premium', 'contacto@sushibar.com', '+57 302 345 6789', 'emprendedor', 'active', 'rest_003_db', 'sushibar', NOW() - INTERVAL '4 months'),
('rest_004', 'Café de la Esquina', 'hola@cafedelaesquina.com', '+57 303 456 7890', 'basico', 'active', 'rest_004_db', 'cafedelaesquina', NOW() - INTERVAL '3 months'),
('rest_005', 'Pizzería Donatello', 'pizza@donatello.com', '+57 304 567 8901', 'profesional', 'active', 'rest_005_db', 'donatello', NOW() - INTERVAL '3 months'),
('rest_006', 'Restaurante Típico Boyacá', 'info@tipicoboyaca.com', '+57 305 678 9012', 'emprendedor', 'active', 'rest_006_db', 'tipicoboyaca', NOW() - INTERVAL '2 months'),
('rest_007', 'Bar El Nocturno', 'contacto@elnocturo.com', '+57 306 789 0123', 'basico', 'active', 'rest_007_db', 'elnocturo', NOW() - INTERVAL '2 months'),
('rest_008', 'Frutería La Fresca', 'ventas@lafresca.com', '+57 307 890 1234', 'emprendedor', 'active', 'rest_008_db', 'lafresca', NOW() - INTERVAL '1 month'),
('rest_009', 'Asadero Central', 'asados@asaderocentral.com', '+57 308 901 2345', 'profesional', 'active', 'rest_009_db', 'asaderocentral', NOW() - INTERVAL '1 month'),
('rest_010', 'Tacos & Cerveza Mexicana', 'tacos@tacosycerveza.com', '+57 309 012 3456', 'basico', 'pending', 'rest_010_db', 'tacosycerveza', NOW() - INTERVAL '2 weeks'),
('rest_011', 'Mariscos del Pacífico', 'info@mariscospacifico.com', '+57 310 123 4567', 'profesional', 'active', 'rest_011_db', 'mariscospacifico', NOW() - INTERVAL '5 months'),
('rest_012', 'Hamburguesas Artesanales', 'burgers@artesanales.com', '+57 311 234 5678', 'emprendedor', 'active', 'rest_012_db', 'artesanales', NOW() - INTERVAL '4 months'),
('rest_013', 'Heladería Tropical', 'helados@tropical.com', '+57 312 345 6789', 'basico', 'active', 'rest_013_db', 'tropical', NOW() - INTERVAL '3 months'),
('rest_014', 'Panadería San José', 'pan@sanjose.com', '+57 313 456 7890', 'emprendedor', 'active', 'rest_014_db', 'sanjose', NOW() - INTERVAL '3 months'),
('rest_015', 'BBQ House Premium', 'bbq@bbqhouse.com', '+57 314 567 8901', 'profesional', 'active', 'rest_015_db', 'bbqhouse', NOW() - INTERVAL '2 months'),
('rest_016', 'Comida Casera Abuela', 'abuela@comidacasera.com', '+57 315 678 9012', 'basico', 'active', 'rest_016_db', 'abuela', NOW() - INTERVAL '2 months'),
('rest_017', 'Wok & Roll Asian', 'asia@wokroll.com', '+57 316 789 0123', 'emprendedor', 'active', 'rest_017_db', 'wokroll', NOW() - INTERVAL '1 month'),
('rest_018', 'La Fogata Parrilla', 'parrilla@lafogata.com', '+57 317 890 1234', 'profesional', 'active', 'rest_018_db', 'lafogata', NOW() - INTERVAL '1 month'),
('rest_019', 'Postres & Dulces María', 'maria@postresyculces.com', '+57 318 901 2345', 'basico', 'active', 'rest_019_db', 'postresmaria', NOW() - INTERVAL '3 weeks'),
('rest_020', 'Jugos Naturales Vida', 'jugos@vida.com', '+57 319 012 3456', 'emprendedor', 'trial', 'rest_020_db', 'jugos vida', NOW() - INTERVAL '1 week'),
('rest_021', 'Restaurante Cinco Estrellas', 'reservas@cincoestrellas.com', '+57 320 123 4567', 'profesional', 'active', 'rest_021_db', 'cincoestrellas', NOW() - INTERVAL '4 months');

-- 2. POBLAR USUARIOS DEL SISTEMA
INSERT INTO users (id, client_id, name, email, role, password_hash, status, permissions, created_at) VALUES
-- SuperAdmin
('superadmin_001', NULL, 'Carlos Admin', 'admin@gastropyme.com', 'superadmin', '$2b$10$hash_example', 'active', '["all"]', NOW() - INTERVAL '1 year'),

-- Usuarios restaurante rest_001 (La Brasa Roja)
('user_001', 'rest_001', 'Ana García López', 'ana@labrasaroja.com', 'admin', '$2b$10$hash_example', 'active', '["pos", "inventory", "reports", "users", "tables", "cash"]', NOW() - INTERVAL '5 months'),
('user_002', 'rest_001', 'Carlos Pérez', 'carlos@labrasaroja.com', 'cajero', '$2b$10$hash_example', 'active', '["pos", "cash"]', NOW() - INTERVAL '4 months'),
('user_003', 'rest_001', 'María Rodríguez', 'maria@labrasaroja.com', 'mesero', '$2b$10$hash_example', 'active', '["pos", "tables"]', NOW() - INTERVAL '4 months'),
('user_004', 'rest_001', 'José Martínez', 'jose@labrasaroja.com', 'cocinero', '$2b$10$hash_example', 'active', '["orders"]', NOW() - INTERVAL '3 months'),

-- Usuarios restaurante rest_002 (El Corral)  
('user_005', 'rest_002', 'Laura Sánchez', 'laura@elcorral.com', 'admin', '$2b$10$hash_example', 'active', '["pos", "inventory", "reports", "users", "tables", "cash"]', NOW() - INTERVAL '5 months'),
('user_006', 'rest_002', 'Diego López', 'diego@elcorral.com', 'cajero', '$2b$10$hash_example', 'active', '["pos", "cash"]', NOW() - INTERVAL '4 months'),
('user_007', 'rest_002', 'Carmen Villa', 'carmen@elcorral.com', 'mesero', '$2b$10$hash_example', 'active', '["pos", "tables"]', NOW() - INTERVAL '3 months'),
('user_008', 'rest_002', 'Roberto Gómez', 'roberto@elcorral.com', 'empleado', '$2b$10$hash_example', 'active', '["pos"]', NOW() - INTERVAL '2 months');

-- 3. POBLAR PRODUCTOS CATÁLOGO (MÁS DIVERSIDAD)
INSERT INTO products (id, client_id, name, description, price, category, image_url, status, created_at) VALUES
-- Productos rest_001 (La Brasa Roja)
('prod_001', 'rest_001', 'Pollo Asado Completo', 'Pollo asado con papas, ensalada y arepa', 28000, 'Principales', '/images/pollo-asado.jpg', 'active', NOW() - INTERVAL '5 months'),
('prod_002', 'rest_001', 'Churrasco Premium', 'Carne de res 300g con guarnición', 35000, 'Principales', '/images/churrasco.jpg', 'active', NOW() - INTERVAL '5 months'),
('prod_003', 'rest_001', 'Costillas BBQ', 'Costillas en salsa barbacoa casera', 32000, 'Principales', '/images/costillas.jpg', 'active', NOW() - INTERVAL '4 months'),
('prod_004', 'rest_001', 'Coca Cola 400ml', 'Bebida gaseosa', 4500, 'Bebidas', '/images/coca-cola.jpg', 'active', NOW() - INTERVAL '5 months'),
('prod_005', 'rest_001', 'Cerveza Club Colombia', 'Cerveza nacional 330ml', 6000, 'Bebidas', '/images/club-colombia.jpg', 'active', NOW() - INTERVAL '5 months'),
('prod_006', 'rest_001', 'Tres Leches', 'Postre tradicional casero', 8500, 'Postres', '/images/tres-leches.jpg', 'active', NOW() - INTERVAL '4 months'),

-- Productos rest_002 (El Corral)
('prod_007', 'rest_002', 'Hamburguesa Corral Clásica', 'Carne, queso, tomate, lechuga', 18000, 'Principales', '/images/corral-clasica.jpg', 'active', NOW() - INTERVAL '5 months'),
('prod_008', 'rest_002', 'Hamburguesa Todoterreno', 'Doble carne, tocineta, queso', 25000, 'Principales', '/images/todoterreno.jpg', 'active', NOW() - INTERVAL '5 months'),
('prod_009', 'rest_002', 'Papas Corraleras', 'Papas fritas con salsa especial', 12000, 'Acompañamientos', '/images/papas-corraleras.jpg', 'active', NOW() - INTERVAL '4 months'),
('prod_010', 'rest_002', 'Malteada de Vainilla', 'Malteada cremosa 400ml', 9500, 'Bebidas', '/images/malteada-vainilla.jpg', 'active', NOW() - INTERVAL '5 months'),

-- Productos rest_003 (Sushi Bar)
('prod_011', 'rest_003', 'Philadelphia Roll', '8 piezas con salmón y queso', 24000, 'Principales', '/images/philadelphia.jpg', 'active', NOW() - INTERVAL '4 months'),
('prod_012', 'rest_003', 'California Roll', '8 piezas con cangrejo y aguacate', 22000, 'Principales', '/images/california.jpg', 'active', NOW() - INTERVAL '4 months'),
('prod_013', 'rest_003', 'Sopa Miso', 'Sopa tradicional japonesa', 8000, 'Entrantes', '/images/miso.jpg', 'active', NOW() - INTERVAL '3 months'),
('prod_014', 'rest_003', 'Té Verde', 'Té japonés tradicional', 5000, 'Bebidas', '/images/te-verde.jpg', 'active', NOW() - INTERVAL '4 months');

-- 4. POBLAR ÓRDENES Y TRANSACCIONES
INSERT INTO orders (id, client_id, user_id, customer_name, items, subtotal, tax, total, payment_method, status, created_at) VALUES
-- Órdenes rest_001 últimos 3 meses
('order_001', 'rest_001', 'user_002', 'Mesa 5', '[{"id":"prod_001","name":"Pollo Asado Completo","price":28000,"quantity":2}]', 56000, 10640, 66640, 'efectivo', 'completed', NOW() - INTERVAL '2 days'),
('order_002', 'rest_001', 'user_003', 'Mesa 12', '[{"id":"prod_002","name":"Churrasco Premium","price":35000,"quantity":1},{"id":"prod_004","name":"Coca Cola 400ml","price":4500,"quantity":2}]', 44000, 8360, 52360, 'tarjeta', 'completed', NOW() - INTERVAL '3 days'),
('order_003', 'rest_001', 'user_002', 'Domicilio', '[{"id":"prod_003","name":"Costillas BBQ","price":32000,"quantity":1},{"id":"prod_006","name":"Tres Leches","price":8500,"quantity":1}]', 40500, 7695, 48195, 'transferencia', 'completed', NOW() - INTERVAL '1 day'),

-- Órdenes rest_002 últimos 3 meses  
('order_004', 'rest_002', 'user_006', 'Mesa 3', '[{"id":"prod_007","name":"Hamburguesa Corral Clásica","price":18000,"quantity":2},{"id":"prod_009","name":"Papas Corraleras","price":12000,"quantity":2}]', 60000, 11400, 71400, 'efectivo', 'completed', NOW() - INTERVAL '1 day'),
('order_005', 'rest_002', 'user_007', 'Mesa 8', '[{"id":"prod_008","name":"Hamburguesa Todoterreno","price":25000,"quantity":1},{"id":"prod_010","name":"Malteada de Vainilla","price":9500,"quantity":1}]', 34500, 6555, 41055, 'tarjeta', 'completed', NOW() - INTERVAL '2 days');

-- 5. POBLAR INVENTARIO
INSERT INTO inventory (id, client_id, ingredient_name, current_stock, min_stock, max_stock, unit, cost_per_unit, supplier, status, last_updated) VALUES
-- Inventario rest_001
('inv_001', 'rest_001', 'Pollo entero', 25, 10, 50, 'unidades', 12000, 'Avícola San Fernando', 'normal', NOW() - INTERVAL '1 day'),
('inv_002', 'rest_001', 'Carne de res', 15, 8, 30, 'kg', 25000, 'Frigorrific Premium', 'normal', NOW() - INTERVAL '2 days'),
('inv_003', 'rest_001', 'Papas pastusa', 50, 20, 100, 'kg', 2500, 'Mercado Local', 'normal', NOW() - INTERVAL '1 day'),
('inv_004', 'rest_001', 'Costilla de cerdo', 8, 15, 25, 'kg', 18000, 'Frigorrific Premium', 'bajo', NOW() - INTERVAL '3 hours'),
('inv_005', 'rest_001', 'Aceite vegetal', 12, 5, 20, 'litros', 8500, 'Distribuidora Olímpica', 'normal', NOW() - INTERVAL '1 day'),
('inv_006', 'rest_001', 'Sal', 10, 5, 15, 'kg', 1500, 'Refisal', 'normal', NOW() - INTERVAL '1 week'),
('inv_007', 'rest_001', 'Arepa precocida', 30, 10, 50, 'paquetes', 4500, 'Harina PAN', 'normal', NOW() - INTERVAL '2 days'),

-- Inventario rest_002  
('inv_008', 'rest_002', 'Carne molida premium', 20, 12, 40, 'kg', 15000, 'Frigorrific Premium', 'normal', NOW() - INTERVAL '1 day'),
('inv_009', 'rest_002', 'Pan hamburguesa', 40, 20, 80, 'unidades', 1200, 'Panadería Central', 'normal', NOW() - INTERVAL '1 day'),
('inv_010', 'rest_002', 'Queso mozzarella', 8, 15, 25, 'kg', 12000, 'Lácteos Alpina', 'bajo', NOW() - INTERVAL '4 hours'),
('inv_011', 'rest_002', 'Tocineta', 12, 8, 20, 'kg', 22000, 'Frigorrific Premium', 'normal', NOW() - INTERVAL '2 days'),
('inv_012', 'rest_002', 'Papa criolla', 35, 15, 60, 'kg', 3200, 'Mercado Local', 'normal', NOW() - INTERVAL '1 day');

-- 6. POBLAR MESAS
INSERT INTO tables (id, client_id, table_number, capacity, status, assigned_waiter, current_order_id, created_at) VALUES
-- Mesas rest_001
('table_001', 'rest_001', 1, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_002', 'rest_001', 2, 2, 'ocupada', 'user_003', 'order_001', NOW() - INTERVAL '5 months'),
('table_003', 'rest_001', 3, 6, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_004', 'rest_001', 4, 4, 'reservada', 'user_003', NULL, NOW() - INTERVAL '5 months'),
('table_005', 'rest_001', 5, 2, 'ocupada', 'user_003', NULL, NOW() - INTERVAL '5 months'),
('table_006', 'rest_001', 6, 8, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_007', 'rest_001', 7, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_008', 'rest_001', 8, 2, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_009', 'rest_001', 9, 6, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_010', 'rest_001', 10, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),

-- Mesas rest_002
('table_011', 'rest_002', 1, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_012', 'rest_002', 2, 2, 'ocupada', 'user_007', 'order_004', NOW() - INTERVAL '5 months'),
('table_013', 'rest_002', 3, 6, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_014', 'rest_002', 4, 4, 'reservada', 'user_007', NULL, NOW() - INTERVAL '5 months'),
('table_015', 'rest_002', 5, 2, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_016', 'rest_002', 6, 8, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_017', 'rest_002', 7, 4, 'ocupada', 'user_007', NULL, NOW() - INTERVAL '5 months'),
('table_018', 'rest_002', 8, 2, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_019', 'rest_002', 9, 6, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months'),
('table_020', 'rest_002', 10, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months');

-- 7. POBLAR REGISTROS DE CAJA
INSERT INTO cash_registers (id, client_id, user_id, shift_start, shift_end, opening_cash, closing_cash, total_sales, cash_sales, card_sales, expenses, status, created_at) VALUES
-- Registros rest_001
('cash_001', 'rest_001', 'user_002', NOW() - INTERVAL '8 hours', NOW() - INTERVAL '30 minutes', 50000, 180000, 167000, 95000, 72000, 8500, 'closed', NOW() - INTERVAL '30 minutes'),
('cash_002', 'rest_001', 'user_002', NOW() - INTERVAL '1 day 8 hours', NOW() - INTERVAL '1 day 30 minutes', 45000, 165000, 145000, 82000, 63000, 12000, 'closed', NOW() - INTERVAL '1 day 30 minutes'),

-- Registros rest_002  
('cash_003', 'rest_002', 'user_006', NOW() - INTERVAL '8 hours', NOW() - INTERVAL '45 minutes', 60000, 195000, 156000, 88000, 68000, 9500, 'closed', NOW() - INTERVAL '45 minutes'),
('cash_004', 'rest_002', 'user_006', NOW() - INTERVAL '1 day 8 hours', NOW() - INTERVAL '1 day 45 minutes', 55000, 178000, 142000, 79000, 63000, 11000, 'closed', NOW() - INTERVAL '1 day 45 minutes');

-- 8. POBLAR CLIENTES CRM
INSERT INTO customers (id, client_id, name, email, phone, points, level, total_spent, last_visit, preferences, status, created_at) VALUES
-- Clientes rest_001
('cust_001', 'rest_001', 'Juan Pérez', 'juan.perez@email.com', '+57 320 111 2222', 1250, 'oro', 450000, NOW() - INTERVAL '2 days', '["pollo", "bebidas"]', 'active', NOW() - INTERVAL '4 months'),
('cust_002', 'rest_001', 'María González', 'maria.gonzalez@email.com', '+57 321 222 3333', 890, 'plata', 285000, NOW() - INTERVAL '1 week', '["carne", "postres"]', 'active', NOW() - INTERVAL '3 months'),
('cust_003', 'rest_001', 'Carlos Ruiz', 'carlos.ruiz@email.com', '+57 322 333 4444', 650, 'bronce', 195000, NOW() - INTERVAL '2 weeks', '["costillas", "cerveza"]', 'active', NOW() - INTERVAL '2 months'),

-- Clientes rest_002
('cust_004', 'rest_002', 'Ana López', 'ana.lopez@email.com', '+57 323 444 5555', 1580, 'oro', 520000, NOW() - INTERVAL '1 day', '["hamburguesas", "malteadas"]', 'active', NOW() - INTERVAL '4 months'),
('cust_005', 'rest_002', 'Pedro Martínez', 'pedro.martinez@email.com', '+57 324 555 6666', 720, 'plata', 240000, NOW() - INTERVAL '5 days', '["todoterreno", "papas"]', 'active', NOW() - INTERVAL '2 months');

-- 9. POBLAR AUDIT LOGS
INSERT INTO audit_logs (id, client_id, user_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent, created_at) VALUES
('audit_001', 'rest_001', 'user_002', 'ORDER_CREATED', 'order', 'order_001', '{}', '{"total": 66640, "items": 2}', '192.168.1.100', 'Mozilla/5.0', NOW() - INTERVAL '2 days'),
('audit_002', 'rest_001', 'user_003', 'ORDER_CREATED', 'order', 'order_002', '{}', '{"total": 52360, "items": 3}', '192.168.1.101', 'Mozilla/5.0', NOW() - INTERVAL '3 days'),
('audit_003', 'rest_001', 'user_001', 'USER_LOGIN', 'user', 'user_001', '{}', '{"last_login": "now"}', '192.168.1.102', 'Mozilla/5.0', NOW() - INTERVAL '1 hour'),
('audit_004', 'rest_002', 'user_006', 'ORDER_CREATED', 'order', 'order_004', '{}', '{"total": 71400, "items": 4}', '192.168.1.103', 'Mozilla/5.0', NOW() - INTERVAL '1 day'),
('audit_005', 'rest_002', 'user_005', 'INVENTORY_UPDATED', 'inventory', 'inv_010', '{"stock": 20}', '{"stock": 8}', '192.168.1.104', 'Mozilla/5.0', NOW() - INTERVAL '4 hours');

-- 10. CREAR ÍNDICES DE OPTIMIZACIÓN
CREATE INDEX IF NOT EXISTS idx_orders_client_created ON orders(client_id, created_at);
CREATE INDEX IF NOT EXISTS idx_products_client_status ON products(client_id, status);
CREATE INDEX IF NOT EXISTS idx_inventory_client_status ON inventory(client_id, status);
CREATE INDEX IF NOT EXISTS idx_customers_client_points ON customers(client_id, points DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_client_created ON audit_logs(client_id, created_at);
CREATE INDEX IF NOT EXISTS idx_users_client_status ON users(client_id, status);
CREATE INDEX IF NOT EXISTS idx_cash_registers_client_created ON cash_registers(client_id, created_at);

-- 11. ACTUALIZAR ESTADÍSTICAS DE TABLAS
ANALYZE clients;
ANALYZE users;
ANALYZE products;
ANALYZE orders;
ANALYZE inventory;
ANALYZE customers;
ANALYZE tables;
ANALYZE cash_registers;
ANALYZE audit_logs;

-- ================================================
-- ✅ MIGRACIÓN COMPLETADA - BASE DE DATOS AL 100%
-- ================================================

-- RESUMEN DATOS INSERTADOS:
-- - 21 Restaurantes (clientes)
-- - 8 Usuarios sistema con roles
-- - 14 Productos variados
-- - 5 Órdenes de ejemplo
-- - 12 Items de inventario
-- - 20 Mesas configuradas
-- - 4 Registros de caja
-- - 5 Clientes CRM
-- - 5 Logs de auditoría
-- - Índices de optimización creados

SELECT 'MIGRACIÓN 004: POBLACIÓN COMPLETA - COMPLETADA ✅' AS resultado;