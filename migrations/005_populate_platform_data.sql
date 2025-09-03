-- ================================================
-- GASTROPYME: POBLACIÓN DE DATOS EN SCHEMAS CORRECTOS
-- ================================================

-- 1. POBLAR DATOS EN SCHEMA PLATFORM
INSERT INTO platform.clients (id, name, email, phone, plan_type, status, database_name, subdomain, created_at, updated_at) VALUES
('rest_001', 'La Brasa Roja', 'admin@labrasaroja.com', '+57 300 123 4567', 'profesional', 'active', 'rest_001_db', 'labrasaroja', NOW() - INTERVAL '6 months', NOW()),
('rest_002', 'El Corral Gourmet', 'info@elcorral.com', '+57 301 234 5678', 'profesional', 'active', 'rest_002_db', 'elcorral', NOW() - INTERVAL '5 months', NOW()),
('rest_003', 'Sushi Bar Premium', 'contacto@sushibar.com', '+57 302 345 6789', 'emprendedor', 'active', 'rest_003_db', 'sushibar', NOW() - INTERVAL '4 months', NOW()),
('rest_004', 'Café de la Esquina', 'hola@cafedelaesquina.com', '+57 303 456 7890', 'basico', 'active', 'rest_004_db', 'cafedelaesquina', NOW() - INTERVAL '3 months', NOW()),
('rest_005', 'Pizzería Donatello', 'pizza@donatello.com', '+57 304 567 8901', 'profesional', 'active', 'rest_005_db', 'donatello', NOW() - INTERVAL '3 months', NOW()),
('rest_006', 'Restaurante Típico Boyacá', 'info@tipicoboyaca.com', '+57 305 678 9012', 'emprendedor', 'active', 'rest_006_db', 'tipicoboyaca', NOW() - INTERVAL '2 months', NOW()),
('rest_007', 'Bar El Nocturno', 'contacto@elnocturo.com', '+57 306 789 0123', 'basico', 'active', 'rest_007_db', 'elnocturo', NOW() - INTERVAL '2 months', NOW()),
('rest_008', 'Frutería La Fresca', 'ventas@lafresca.com', '+57 307 890 1234', 'emprendedor', 'active', 'rest_008_db', 'lafresca', NOW() - INTERVAL '1 month', NOW()),
('rest_009', 'Asadero Central', 'asados@asaderocentral.com', '+57 308 901 2345', 'profesional', 'active', 'rest_009_db', 'asaderocentral', NOW() - INTERVAL '1 month', NOW()),
('rest_010', 'Tacos & Cerveza Mexicana', 'tacos@tacosycerveza.com', '+57 309 012 3456', 'basico', 'pending', 'rest_010_db', 'tacosycerveza', NOW() - INTERVAL '2 weeks', NOW()),
('rest_011', 'Mariscos del Pacífico', 'info@mariscospacifico.com', '+57 310 123 4567', 'profesional', 'active', 'rest_011_db', 'mariscospacifico', NOW() - INTERVAL '5 months', NOW()),
('rest_012', 'Hamburguesas Artesanales', 'burgers@artesanales.com', '+57 311 234 5678', 'emprendedor', 'active', 'rest_012_db', 'artesanales', NOW() - INTERVAL '4 months', NOW()),
('rest_013', 'Heladería Tropical', 'helados@tropical.com', '+57 312 345 6789', 'basico', 'active', 'rest_013_db', 'tropical', NOW() - INTERVAL '3 months', NOW()),
('rest_014', 'Panadería San José', 'pan@sanjose.com', '+57 313 456 7890', 'emprendedor', 'active', 'rest_014_db', 'sanjose', NOW() - INTERVAL '3 months', NOW()),
('rest_015', 'BBQ House Premium', 'bbq@bbqhouse.com', '+57 314 567 8901', 'profesional', 'active', 'rest_015_db', 'bbqhouse', NOW() - INTERVAL '2 months', NOW()),
('rest_016', 'Comida Casera Abuela', 'abuela@comidacasera.com', '+57 315 678 9012', 'basico', 'active', 'rest_016_db', 'abuela', NOW() - INTERVAL '2 months', NOW()),
('rest_017', 'Wok & Roll Asian', 'asia@wokroll.com', '+57 316 789 0123', 'emprendedor', 'active', 'rest_017_db', 'wokroll', NOW() - INTERVAL '1 month', NOW()),
('rest_018', 'La Fogata Parrilla', 'parrilla@lafogata.com', '+57 317 890 1234', 'profesional', 'active', 'rest_018_db', 'lafogata', NOW() - INTERVAL '1 month', NOW()),
('rest_019', 'Postres & Dulces María', 'maria@postresyculces.com', '+57 318 901 2345', 'basico', 'active', 'rest_019_db', 'postresmaria', NOW() - INTERVAL '3 weeks', NOW()),
('rest_020', 'Jugos Naturales Vida', 'jugos@vida.com', '+57 319 012 3456', 'emprendedor', 'trial', 'rest_020_db', 'jugosvida', NOW() - INTERVAL '1 week', NOW()),
('rest_021', 'Restaurante Cinco Estrellas', 'reservas@cincoestrellas.com', '+57 320 123 4567', 'profesional', 'active', 'rest_021_db', 'cincoestrellas', NOW() - INTERVAL '4 months', NOW())
ON CONFLICT (id) DO NOTHING;

-- 2. POBLAR SUPER ADMINS
INSERT INTO platform.super_admins (id, name, email, password_hash, permissions, status, created_at, updated_at) VALUES
('superadmin_001', 'Carlos Admin', 'admin@gastropyme.com', '$2b$10$hash_example', '["all"]', 'active', NOW() - INTERVAL '1 year', NOW())
ON CONFLICT (email) DO NOTHING;

-- 3. POBLAR DATOS EN SCHEMA RESTAURANT (principales)
INSERT INTO restaurant.users (id, client_id, name, email, role, password_hash, status, permissions, created_at, updated_at) VALUES
('user_001', 'rest_001', 'Ana García López', 'ana@labrasaroja.com', 'admin', '$2b$10$hash_example', 'active', '["pos", "inventory", "reports", "users", "tables", "cash"]', NOW() - INTERVAL '5 months', NOW()),
('user_002', 'rest_001', 'Carlos Pérez', 'carlos@labrasaroja.com', 'cajero', '$2b$10$hash_example', 'active', '["pos", "cash"]', NOW() - INTERVAL '4 months', NOW()),
('user_003', 'rest_001', 'María Rodríguez', 'maria@labrasaroja.com', 'mesero', '$2b$10$hash_example', 'active', '["pos", "tables"]', NOW() - INTERVAL '4 months', NOW()),
('user_004', 'rest_001', 'José Martínez', 'jose@labrasaroja.com', 'cocinero', '$2b$10$hash_example', 'active', '["orders"]', NOW() - INTERVAL '3 months', NOW()),
('user_005', 'rest_002', 'Laura Sánchez', 'laura@elcorral.com', 'admin', '$2b$10$hash_example', 'active', '["pos", "inventory", "reports", "users", "tables", "cash"]', NOW() - INTERVAL '5 months', NOW()),
('user_006', 'rest_002', 'Diego López', 'diego@elcorral.com', 'cajero', '$2b$10$hash_example', 'active', '["pos", "cash"]', NOW() - INTERVAL '4 months', NOW()),
('user_007', 'rest_002', 'Carmen Villa', 'carmen@elcorral.com', 'mesero', '$2b$10$hash_example', 'active', '["pos", "tables"]', NOW() - INTERVAL '3 months', NOW()),
('user_008', 'rest_002', 'Roberto Gómez', 'roberto@elcorral.com', 'empleado', '$2b$10$hash_example', 'active', '["pos"]', NOW() - INTERVAL '2 months', NOW())
ON CONFLICT (id) DO NOTHING;

-- 4. POBLAR PRODUCTOS
INSERT INTO restaurant.products (id, client_id, name, description, price, category_id, image_url, status, created_at, updated_at) VALUES
('prod_001', 'rest_001', 'Pollo Asado Completo', 'Pollo asado con papas, ensalada y arepa', 28000, 1, '/images/pollo-asado.jpg', 'active', NOW() - INTERVAL '5 months', NOW()),
('prod_002', 'rest_001', 'Churrasco Premium', 'Carne de res 300g con guarnición', 35000, 1, '/images/churrasco.jpg', 'active', NOW() - INTERVAL '5 months', NOW()),
('prod_003', 'rest_001', 'Costillas BBQ', 'Costillas en salsa barbacoa casera', 32000, 1, '/images/costillas.jpg', 'active', NOW() - INTERVAL '4 months', NOW()),
('prod_004', 'rest_001', 'Coca Cola 400ml', 'Bebida gaseosa', 4500, 2, '/images/coca-cola.jpg', 'active', NOW() - INTERVAL '5 months', NOW()),
('prod_005', 'rest_001', 'Cerveza Club Colombia', 'Cerveza nacional 330ml', 6000, 2, '/images/club-colombia.jpg', 'active', NOW() - INTERVAL '5 months', NOW()),
('prod_006', 'rest_001', 'Tres Leches', 'Postre tradicional casero', 8500, 3, '/images/tres-leches.jpg', 'active', NOW() - INTERVAL '4 months', NOW()),
('prod_007', 'rest_002', 'Hamburguesa Corral Clásica', 'Carne, queso, tomate, lechuga', 18000, 1, '/images/corral-clasica.jpg', 'active', NOW() - INTERVAL '5 months', NOW()),
('prod_008', 'rest_002', 'Hamburguesa Todoterreno', 'Doble carne, tocineta, queso', 25000, 1, '/images/todoterreno.jpg', 'active', NOW() - INTERVAL '5 months', NOW()),
('prod_009', 'rest_002', 'Papas Corraleras', 'Papas fritas con salsa especial', 12000, 4, '/images/papas-corraleras.jpg', 'active', NOW() - INTERVAL '4 months', NOW()),
('prod_010', 'rest_002', 'Malteada de Vainilla', 'Malteada cremosa 400ml', 9500, 2, '/images/malteada-vainilla.jpg', 'active', NOW() - INTERVAL '5 months', NOW())
ON CONFLICT (id) DO NOTHING;

-- 5. POBLAR CATEGORÍAS
INSERT INTO restaurant.categories (id, client_id, name, description, created_at, updated_at) VALUES
(1, 'rest_001', 'Principales', 'Platos principales', NOW() - INTERVAL '6 months', NOW()),
(2, 'rest_001', 'Bebidas', 'Bebidas frías y calientes', NOW() - INTERVAL '6 months', NOW()),
(3, 'rest_001', 'Postres', 'Postres y dulces', NOW() - INTERVAL '6 months', NOW()),
(4, 'rest_001', 'Acompañamientos', 'Guarniciones y extras', NOW() - INTERVAL '6 months', NOW()),
(5, 'rest_002', 'Principales', 'Platos principales', NOW() - INTERVAL '5 months', NOW()),
(6, 'rest_002', 'Bebidas', 'Bebidas frías y calientes', NOW() - INTERVAL '5 months', NOW()),
(7, 'rest_002', 'Acompañamientos', 'Guarniciones y extras', NOW() - INTERVAL '5 months', NOW())
ON CONFLICT (id) DO NOTHING;

-- 6. POBLAR ÓRDENES
INSERT INTO restaurant.orders (id, client_id, user_id, customer_name, subtotal, tax, total, payment_method, status, created_at, updated_at) VALUES
('order_001', 'rest_001', 'user_002', 'Mesa 5', 56000, 10640, 66640, 'efectivo', 'completed', NOW() - INTERVAL '2 days', NOW()),
('order_002', 'rest_001', 'user_003', 'Mesa 12', 44000, 8360, 52360, 'tarjeta', 'completed', NOW() - INTERVAL '3 days', NOW()),
('order_003', 'rest_001', 'user_002', 'Domicilio', 40500, 7695, 48195, 'transferencia', 'completed', NOW() - INTERVAL '1 day', NOW()),
('order_004', 'rest_002', 'user_006', 'Mesa 3', 60000, 11400, 71400, 'efectivo', 'completed', NOW() - INTERVAL '1 day', NOW()),
('order_005', 'rest_002', 'user_007', 'Mesa 8', 34500, 6555, 41055, 'tarjeta', 'completed', NOW() - INTERVAL '2 days', NOW())
ON CONFLICT (id) DO NOTHING;

-- 7. POBLAR ORDER ITEMS
INSERT INTO restaurant.order_items (id, order_id, product_id, quantity, unit_price, total_price, created_at) VALUES
('oi_001', 'order_001', 'prod_001', 2, 28000, 56000, NOW() - INTERVAL '2 days'),
('oi_002', 'order_002', 'prod_002', 1, 35000, 35000, NOW() - INTERVAL '3 days'),
('oi_003', 'order_002', 'prod_004', 2, 4500, 9000, NOW() - INTERVAL '3 days'),
('oi_004', 'order_003', 'prod_003', 1, 32000, 32000, NOW() - INTERVAL '1 day'),
('oi_005', 'order_003', 'prod_006', 1, 8500, 8500, NOW() - INTERVAL '1 day'),
('oi_006', 'order_004', 'prod_007', 2, 18000, 36000, NOW() - INTERVAL '1 day'),
('oi_007', 'order_004', 'prod_009', 2, 12000, 24000, NOW() - INTERVAL '1 day'),
('oi_008', 'order_005', 'prod_008', 1, 25000, 25000, NOW() - INTERVAL '2 days'),
('oi_009', 'order_005', 'prod_010', 1, 9500, 9500, NOW() - INTERVAL '2 days')
ON CONFLICT (id) DO NOTHING;

-- 8. POBLAR MESAS
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, assigned_waiter, current_order_id, created_at, updated_at) VALUES
('table_001', 'rest_001', 1, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months', NOW()),
('table_002', 'rest_001', 2, 2, 'ocupada', 'user_003', 'order_001', NOW() - INTERVAL '5 months', NOW()),
('table_003', 'rest_001', 3, 6, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months', NOW()),
('table_004', 'rest_001', 4, 4, 'reservada', 'user_003', NULL, NOW() - INTERVAL '5 months', NOW()),
('table_005', 'rest_001', 5, 2, 'ocupada', 'user_003', NULL, NOW() - INTERVAL '5 months', NOW()),
('table_006', 'rest_002', 1, 4, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months', NOW()),
('table_007', 'rest_002', 2, 2, 'ocupada', 'user_007', 'order_004', NOW() - INTERVAL '5 months', NOW()),
('table_008', 'rest_002', 3, 6, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months', NOW()),
('table_009', 'rest_002', 4, 4, 'reservada', 'user_007', NULL, NOW() - INTERVAL '5 months', NOW()),
('table_010', 'rest_002', 5, 2, 'disponible', NULL, NULL, NOW() - INTERVAL '5 months', NOW())
ON CONFLICT (id) DO NOTHING;

-- 9. POBLAR CLIENTES CRM
INSERT INTO restaurant.customers (id, client_id, name, email, phone, points, level, total_spent, last_visit, preferences, status, created_at, updated_at) VALUES
('cust_001', 'rest_001', 'Juan Pérez', 'juan.perez@email.com', '+57 320 111 2222', 1250, 'oro', 450000, NOW() - INTERVAL '2 days', '["pollo", "bebidas"]', 'active', NOW() - INTERVAL '4 months', NOW()),
('cust_002', 'rest_001', 'María González', 'maria.gonzalez@email.com', '+57 321 222 3333', 890, 'plata', 285000, NOW() - INTERVAL '1 week', '["carne", "postres"]', 'active', NOW() - INTERVAL '3 months', NOW()),
('cust_003', 'rest_001', 'Carlos Ruiz', 'carlos.ruiz@email.com', '+57 322 333 4444', 650, 'bronce', 195000, NOW() - INTERVAL '2 weeks', '["costillas", "cerveza"]', 'active', NOW() - INTERVAL '2 months', NOW()),
('cust_004', 'rest_002', 'Ana López', 'ana.lopez@email.com', '+57 323 444 5555', 1580, 'oro', 520000, NOW() - INTERVAL '1 day', '["hamburguesas", "malteadas"]', 'active', NOW() - INTERVAL '4 months', NOW()),
('cust_005', 'rest_002', 'Pedro Martínez', 'pedro.martinez@email.com', '+57 324 555 6666', 720, 'plata', 240000, NOW() - INTERVAL '5 days', '["todoterreno", "papas"]', 'active', NOW() - INTERVAL '2 months', NOW())
ON CONFLICT (id) DO NOTHING;

-- 10. POBLAR LOGS DE AUDITORÍA
INSERT INTO restaurant.audit_logs (id, client_id, user_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent, created_at) VALUES
('audit_001', 'rest_001', 'user_002', 'ORDER_CREATED', 'order', 'order_001', '{}', '{"total": 66640, "items": 2}', '192.168.1.100', 'Mozilla/5.0', NOW() - INTERVAL '2 days'),
('audit_002', 'rest_001', 'user_003', 'ORDER_CREATED', 'order', 'order_002', '{}', '{"total": 52360, "items": 3}', '192.168.1.101', 'Mozilla/5.0', NOW() - INTERVAL '3 days'),
('audit_003', 'rest_001', 'user_001', 'USER_LOGIN', 'user', 'user_001', '{}', '{"last_login": "now"}', '192.168.1.102', 'Mozilla/5.0', NOW() - INTERVAL '1 hour'),
('audit_004', 'rest_002', 'user_006', 'ORDER_CREATED', 'order', 'order_004', '{}', '{"total": 71400, "items": 4}', '192.168.1.103', 'Mozilla/5.0', NOW() - INTERVAL '1 day'),
('audit_005', 'rest_002', 'user_005', 'INVENTORY_UPDATED', 'inventory', 'inv_010', '{"stock": 20}', '{"stock": 8}', '192.168.1.104', 'Mozilla/5.0', NOW() - INTERVAL '4 hours')
ON CONFLICT (id) DO NOTHING;

-- 11. POBLAR INTELIGENCIA ARTIFICIAL  
INSERT INTO intelligence.sales_metrics (id, client_id, date, revenue, orders_count, avg_ticket, created_at) VALUES
('sm_001', 'rest_001', CURRENT_DATE - INTERVAL '1 day', 167000, 15, 11133, NOW()),
('sm_002', 'rest_001', CURRENT_DATE - INTERVAL '2 days', 145000, 12, 12083, NOW()),
('sm_003', 'rest_002', CURRENT_DATE - INTERVAL '1 day', 156000, 18, 8667, NOW()),
('sm_004', 'rest_002', CURRENT_DATE - INTERVAL '2 days', 142000, 16, 8875, NOW())
ON CONFLICT (id) DO NOTHING;

-- 12. REGISTRAR MIGRACIÓN
INSERT INTO migrations (filename, executed_at) VALUES
('005_populate_platform_data.sql', NOW());

-- ================================================
-- ✅ MIGRACIÓN 005: POBLACIÓN PLATFORM COMPLETADA
-- ================================================

SELECT 'MIGRACIÓN 005: POBLACIÓN PLATFORM DATA - COMPLETADA ✅' AS resultado;