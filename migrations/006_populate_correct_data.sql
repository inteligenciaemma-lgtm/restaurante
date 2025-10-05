-- ================================================
-- GASTROPYME: POBLACIÓN CORRECTA CON ESTRUCTURA REAL
-- ================================================

-- 1. POBLAR CLIENTES EN PLATFORM (con estructura correcta)
INSERT INTO platform.clients (business_name, contact_name, contact_email, contact_phone, plan_type, status, subdomain, created_at, updated_at) VALUES
('La Brasa Roja', 'Ana García', 'admin@labrasaroja.com', '+57 300 123 4567', 'profesional', 'active', 'labrasaroja', NOW() - INTERVAL '6 months', NOW()),
('El Corral Gourmet', 'Laura Sánchez', 'info@elcorral.com', '+57 301 234 5678', 'profesional', 'active', 'elcorral', NOW() - INTERVAL '5 months', NOW()),
('Sushi Bar Premium', 'Carlos Yamamoto', 'contacto@sushibar.com', '+57 302 345 6789', 'emprendedor', 'active', 'sushibar', NOW() - INTERVAL '4 months', NOW()),
('Café de la Esquina', 'María Café', 'hola@cafedelaesquina.com', '+57 303 456 7890', 'basico', 'active', 'cafedelaesquina', NOW() - INTERVAL '3 months', NOW()),
('Pizzería Donatello', 'Giuseppe Rossi', 'pizza@donatello.com', '+57 304 567 8901', 'profesional', 'active', 'donatello', NOW() - INTERVAL '3 months', NOW()),
('Restaurante Típico Boyacá', 'Pedro Boyacá', 'info@tipicoboyaca.com', '+57 305 678 9012', 'emprendedor', 'active', 'tipicoboyaca', NOW() - INTERVAL '2 months', NOW()),
('Bar El Nocturno', 'Roberto Bar', 'contacto@elnocturo.com', '+57 306 789 0123', 'basico', 'active', 'elnocturo', NOW() - INTERVAL '2 months', NOW()),
('Frutería La Fresca', 'Carmen Fruta', 'ventas@lafresca.com', '+57 307 890 1234', 'emprendedor', 'active', 'lafresca', NOW() - INTERVAL '1 month', NOW()),
('Asadero Central', 'Diego Asador', 'asados@asaderocentral.com', '+57 308 901 2345', 'profesional', 'active', 'asaderocentral', NOW() - INTERVAL '1 month', NOW()),
('Tacos & Cerveza Mexicana', 'José México', 'tacos@tacosycerveza.com', '+57 309 012 3456', 'basico', 'trial', 'tacosycerveza', NOW() - INTERVAL '2 weeks', NOW()),
('Mariscos del Pacífico', 'Luis Marinero', 'info@mariscospacifico.com', '+57 310 123 4567', 'profesional', 'active', 'mariscospacifico', NOW() - INTERVAL '5 months', NOW()),
('Hamburguesas Artesanales', 'Sandra Burger', 'burgers@artesanales.com', '+57 311 234 5678', 'emprendedor', 'active', 'artesanales', NOW() - INTERVAL '4 months', NOW()),
('Heladería Tropical', 'Mónica Helado', 'helados@tropical.com', '+57 312 345 6789', 'basico', 'active', 'tropical', NOW() - INTERVAL '3 months', NOW()),
('Panadería San José', 'Francisco Pan', 'pan@sanjose.com', '+57 313 456 7890', 'emprendedor', 'active', 'sanjose', NOW() - INTERVAL '3 months', NOW()),
('BBQ House Premium', 'Miguel BBQ', 'bbq@bbqhouse.com', '+57 314 567 8901', 'profesional', 'active', 'bbqhouse', NOW() - INTERVAL '2 months', NOW()),
('Comida Casera Abuela', 'Rosa Abuela', 'abuela@comidacasera.com', '+57 315 678 9012', 'basico', 'active', 'abuela', NOW() - INTERVAL '2 months', NOW()),
('Wok & Roll Asian', 'Chen Wong', 'asia@wokroll.com', '+57 316 789 0123', 'emprendedor', 'active', 'wokroll', NOW() - INTERVAL '1 month', NOW()),
('La Fogata Parrilla', 'Juan Parrilla', 'parrilla@lafogata.com', '+57 317 890 1234', 'profesional', 'active', 'lafogata', NOW() - INTERVAL '1 month', NOW()),
('Postres & Dulces María', 'María Dulce', 'maria@postresyculces.com', '+57 318 901 2345', 'basico', 'active', 'postresmaria', NOW() - INTERVAL '3 weeks', NOW()),
('Jugos Naturales Vida', 'Andrés Jugo', 'jugos@vida.com', '+57 319 012 3456', 'emprendedor', 'trial', 'jugosvida', NOW() - INTERVAL '1 week', NOW()),
('Restaurante Cinco Estrellas', 'Patricio Estrella', 'reservas@cincoestrellas.com', '+57 320 123 4567', 'profesional', 'active', 'cincoestrellas', NOW() - INTERVAL '4 months', NOW())
ON CONFLICT (contact_email) DO NOTHING;

-- 2. OBTENER IDs DE CLIENTES PARA USAR EN SIGUIENTES INSERTS
-- Necesitamos obtener los UUIDs generados para los clientes

-- 3. POBLAR SUPER ADMINS
INSERT INTO platform.super_admins (name, email, password_hash, created_at, updated_at) VALUES
('Carlos Admin', 'admin@gastropyme.com', '$2b$10$hash_example_admin', NOW() - INTERVAL '1 year', NOW())
ON CONFLICT (email) DO NOTHING;

-- 4. CREAR FUNCIÓN PARA POBLAR DATOS DE RESTAURANTE CON CLIENTE ESPECÍFICO
DO $$
DECLARE
    cliente_1 UUID;
    cliente_2 UUID;
    usuario_1 UUID;
    usuario_2 UUID;
    categoria_1 UUID;
    categoria_2 UUID;
BEGIN
    -- Obtener IDs de los primeros clientes
    SELECT id INTO cliente_1 FROM platform.clients WHERE contact_email = 'admin@labrasaroja.com' LIMIT 1;
    SELECT id INTO cliente_2 FROM platform.clients WHERE contact_email = 'info@elcorral.com' LIMIT 1;
    
    -- Poblar usuarios para cliente 1 (La Brasa Roja)
    IF cliente_1 IS NOT NULL THEN
        INSERT INTO restaurant.users (client_id, name, email, password_hash, role, is_active, permissions, created_at, updated_at) VALUES
        (cliente_1, 'Ana García López', 'ana@labrasaroja.com', '$2b$10$hash_example', 'admin', true, '["pos", "inventory", "reports", "users", "tables", "cash"]'::jsonb, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 'Carlos Pérez', 'carlos@labrasaroja.com', '$2b$10$hash_example', 'cashier', true, '["pos", "cash"]'::jsonb, NOW() - INTERVAL '4 months', NOW()),
        (cliente_1, 'María Rodríguez', 'maria@labrasaroja.com', '$2b$10$hash_example', 'waiter', true, '["pos", "tables"]'::jsonb, NOW() - INTERVAL '4 months', NOW()),
        (cliente_1, 'José Martínez', 'jose@labrasaroja.com', '$2b$10$hash_example', 'chef', true, '["orders"]'::jsonb, NOW() - INTERVAL '3 months', NOW())
        ON CONFLICT (client_id, email) DO NOTHING;
        
        -- Poblar categorías para cliente 1
        INSERT INTO restaurant.categories (client_id, name, description, created_at, updated_at) VALUES
        (cliente_1, 'Principales', 'Platos principales', NOW() - INTERVAL '6 months', NOW()),
        (cliente_1, 'Bebidas', 'Bebidas frías y calientes', NOW() - INTERVAL '6 months', NOW()),
        (cliente_1, 'Postres', 'Postres y dulces', NOW() - INTERVAL '6 months', NOW()),
        (cliente_1, 'Acompañamientos', 'Guarniciones y extras', NOW() - INTERVAL '6 months', NOW())
        ON CONFLICT DO NOTHING;
        
        -- Obtener ID de categoría principales
        SELECT id INTO categoria_1 FROM restaurant.categories WHERE client_id = cliente_1 AND name = 'Principales' LIMIT 1;
        
        -- Poblar productos para cliente 1
        IF categoria_1 IS NOT NULL THEN
            INSERT INTO restaurant.products (client_id, name, description, price, category_id, created_at, updated_at) VALUES
            (cliente_1, 'Pollo Asado Completo', 'Pollo asado con papas, ensalada y arepa', 28000.00, categoria_1, NOW() - INTERVAL '5 months', NOW()),
            (cliente_1, 'Churrasco Premium', 'Carne de res 300g con guarnición', 35000.00, categoria_1, NOW() - INTERVAL '5 months', NOW()),
            (cliente_1, 'Costillas BBQ', 'Costillas en salsa barbacoa casera', 32000.00, categoria_1, NOW() - INTERVAL '4 months', NOW())
            ON CONFLICT DO NOTHING;
        END IF;
        
        -- Poblar mesas para cliente 1
        INSERT INTO restaurant.tables (client_id, table_number, capacity, created_at, updated_at) VALUES
        (cliente_1, 1, 4, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 2, 2, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 3, 6, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 4, 4, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 5, 2, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 6, 8, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 7, 4, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 8, 2, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 9, 6, NOW() - INTERVAL '5 months', NOW()),
        (cliente_1, 10, 4, NOW() - INTERVAL '5 months', NOW())
        ON CONFLICT DO NOTHING;
        
        -- Poblar clientes CRM para cliente 1
        INSERT INTO restaurant.customers (client_id, name, email, phone, created_at, updated_at) VALUES
        (cliente_1, 'Juan Pérez', 'juan.perez@email.com', '+57 320 111 2222', NOW() - INTERVAL '4 months', NOW()),
        (cliente_1, 'María González', 'maria.gonzalez@email.com', '+57 321 222 3333', NOW() - INTERVAL '3 months', NOW()),
        (cliente_1, 'Carlos Ruiz', 'carlos.ruiz@email.com', '+57 322 333 4444', NOW() - INTERVAL '2 months', NOW())
        ON CONFLICT DO NOTHING;
    END IF;
    
    -- Poblar usuarios para cliente 2 (El Corral)
    IF cliente_2 IS NOT NULL THEN
        INSERT INTO restaurant.users (client_id, name, email, password_hash, role, is_active, permissions, created_at, updated_at) VALUES
        (cliente_2, 'Laura Sánchez', 'laura@elcorral.com', '$2b$10$hash_example', 'admin', true, '["pos", "inventory", "reports", "users", "tables", "cash"]'::jsonb, NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 'Diego López', 'diego@elcorral.com', '$2b$10$hash_example', 'cashier', true, '["pos", "cash"]'::jsonb, NOW() - INTERVAL '4 months', NOW()),
        (cliente_2, 'Carmen Villa', 'carmen@elcorral.com', '$2b$10$hash_example', 'waiter', true, '["pos", "tables"]'::jsonb, NOW() - INTERVAL '3 months', NOW()),
        (cliente_2, 'Roberto Gómez', 'roberto@elcorral.com', '$2b$10$hash_example', 'employee', true, '["pos"]'::jsonb, NOW() - INTERVAL '2 months', NOW())
        ON CONFLICT (client_id, email) DO NOTHING;
        
        -- Poblar categorías para cliente 2
        INSERT INTO restaurant.categories (client_id, name, description, created_at, updated_at) VALUES
        (cliente_2, 'Principales', 'Platos principales', NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 'Bebidas', 'Bebidas frías y calientes', NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 'Acompañamientos', 'Guarniciones y extras', NOW() - INTERVAL '5 months', NOW())
        ON CONFLICT DO NOTHING;
        
        -- Obtener ID de categoría principales
        SELECT id INTO categoria_2 FROM restaurant.categories WHERE client_id = cliente_2 AND name = 'Principales' LIMIT 1;
        
        -- Poblar productos para cliente 2
        IF categoria_2 IS NOT NULL THEN
            INSERT INTO restaurant.products (client_id, name, description, price, category_id, created_at, updated_at) VALUES
            (cliente_2, 'Hamburguesa Corral Clásica', 'Carne, queso, tomate, lechuga', 18000.00, categoria_2, NOW() - INTERVAL '5 months', NOW()),
            (cliente_2, 'Hamburguesa Todoterreno', 'Doble carne, tocineta, queso', 25000.00, categoria_2, NOW() - INTERVAL '5 months', NOW())
            ON CONFLICT DO NOTHING;
        END IF;
        
        -- Poblar mesas para cliente 2
        INSERT INTO restaurant.tables (client_id, table_number, capacity, created_at, updated_at) VALUES
        (cliente_2, 1, 4, NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 2, 2, NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 3, 6, NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 4, 4, NOW() - INTERVAL '5 months', NOW()),
        (cliente_2, 5, 2, NOW() - INTERVAL '5 months', NOW())
        ON CONFLICT DO NOTHING;
        
        -- Poblar clientes CRM para cliente 2
        INSERT INTO restaurant.customers (client_id, name, email, phone, created_at, updated_at) VALUES
        (cliente_2, 'Ana López', 'ana.lopez@email.com', '+57 323 444 5555', NOW() - INTERVAL '4 months', NOW()),
        (cliente_2, 'Pedro Martínez', 'pedro.martinez@email.com', '+57 324 555 6666', NOW() - INTERVAL '2 months', NOW())
        ON CONFLICT DO NOTHING;
    END IF;
    
    -- Obtener usuarios para crear órdenes
    SELECT id INTO usuario_1 FROM restaurant.users WHERE client_id = cliente_1 AND email = 'carlos@labrasaroja.com' LIMIT 1;
    SELECT id INTO usuario_2 FROM restaurant.users WHERE client_id = cliente_2 AND email = 'diego@elcorral.com' LIMIT 1;
    
    -- Poblar órdenes para cliente 1
    IF usuario_1 IS NOT NULL THEN
        INSERT INTO restaurant.orders (client_id, user_id, subtotal, tax, total, payment_method, created_at, updated_at) VALUES
        (cliente_1, usuario_1, 56000.00, 10640.00, 66640.00, 'cash', NOW() - INTERVAL '2 days', NOW()),
        (cliente_1, usuario_1, 44000.00, 8360.00, 52360.00, 'card', NOW() - INTERVAL '3 days', NOW()),
        (cliente_1, usuario_1, 40500.00, 7695.00, 48195.00, 'transfer', NOW() - INTERVAL '1 day', NOW())
        ON CONFLICT DO NOTHING;
    END IF;
    
    -- Poblar órdenes para cliente 2
    IF usuario_2 IS NOT NULL THEN
        INSERT INTO restaurant.orders (client_id, user_id, subtotal, tax, total, payment_method, created_at, updated_at) VALUES
        (cliente_2, usuario_2, 60000.00, 11400.00, 71400.00, 'cash', NOW() - INTERVAL '1 day', NOW()),
        (cliente_2, usuario_2, 34500.00, 6555.00, 41055.00, 'card', NOW() - INTERVAL '2 days', NOW())
        ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- 5. POBLAR DATOS DE INTELIGENCIA ARTIFICIAL
INSERT INTO intelligence.daily_insights (client_id, insight_date, revenue, orders_count, avg_ticket_size, created_at) 
SELECT 
    c.id as client_id,
    CURRENT_DATE - INTERVAL '1 day' as insight_date,
    (RANDOM() * 200000 + 100000)::NUMERIC(10,2) as revenue,
    (RANDOM() * 30 + 10)::INTEGER as orders_count,
    (RANDOM() * 15000 + 5000)::NUMERIC(10,2) as avg_ticket_size,
    NOW() as created_at
FROM platform.clients c 
WHERE c.status = 'active'
LIMIT 5
ON CONFLICT DO NOTHING;

-- 6. REGISTRAR MIGRACIÓN
INSERT INTO migrations (filename, executed_at) VALUES
('006_populate_correct_data.sql', NOW());

-- ================================================
-- ✅ MIGRACIÓN 006: POBLACIÓN CORRECTA COMPLETADA
-- ================================================

SELECT 'MIGRACIÓN 006: POBLACIÓN CORRECTA DE DATOS - COMPLETADA ✅' AS resultado;