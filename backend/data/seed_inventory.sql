-- =====================================================
-- DATOS DE INVENTARIO PARA GASTROPYME
-- Cliente: La Pergola Italiana (33333333-3333-3333-3333-333333333331)
-- =====================================================

-- Insertar ingredientes básicos para un restaurante
INSERT INTO restaurant.ingredients (client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier) VALUES 
-- CARNES Y PROTEÍNAS
('33333333-3333-3333-3333-333333333331', 'Carne molida de res', 'kg', 15.5, 5.0, 18000, 'Frigorífico San Martín'),
('33333333-3333-3333-3333-333333333331', 'Pollo pechuga', 'kg', 8.2, 3.0, 12500, 'Frigorífico San Martín'),
('33333333-3333-3333-3333-333333333331', 'Salmón fresco', 'kg', 2.1, 1.0, 35000, 'Pescados del Atlántico'),
('33333333-3333-3333-3333-333333333331', 'Pepperoni', 'kg', 3.5, 1.5, 28000, 'Embutidos Premium'),

-- VEGETALES Y FRUTAS  
('33333333-3333-3333-3333-333333333331', 'Tomate', 'kg', 12.0, 8.0, 3500, 'Mercado Central'),
('33333333-3333-3333-3333-333333333331', 'Lechuga', 'unidad', 25, 15, 2000, 'Mercado Central'),
('33333333-3333-3333-3333-333333333331', 'Cebolla blanca', 'kg', 8.7, 5.0, 2800, 'Mercado Central'),
('33333333-3333-3333-3333-333333333331', 'Pimentón rojo', 'kg', 4.2, 2.0, 4500, 'Mercado Central'),
('33333333-3333-3333-3333-333333333331', 'Champiñones', 'kg', 2.8, 2.0, 8500, 'Hongos Frescos Ltda'),
('33333333-3333-3333-3333-333333333331', 'Aguacate', 'unidad', 35, 20, 1500, 'Mercado Central'),

-- LÁCTEOS
('33333333-3333-3333-3333-333333333331', 'Queso mozzarella', 'kg', 4.5, 3.0, 15000, 'Lácteos Alpina'),
('33333333-3333-3333-3333-333333333331', 'Queso parmesano', 'kg', 1.8, 1.0, 28000, 'Lácteos Premium'),
('33333333-3333-3333-3333-333333333331', 'Crema de leche', 'litro', 6.5, 3.0, 4500, 'Lácteos Alpina'),
('33333333-3333-3333-3333-333333333331', 'Mantequilla', 'kg', 2.2, 1.0, 12000, 'Lácteos Alpina'),

-- CEREALES Y HARINAS
('33333333-3333-3333-3333-333333333331', 'Harina de trigo', 'kg', 25.0, 10.0, 2200, 'Molinos Modernos'),
('33333333-3333-3333-3333-333333333331', 'Pasta spaghetti', 'kg', 18.5, 8.0, 3800, 'Pasta Doria'),
('33333333-3333-3333-3333-333333333331', 'Pasta penne', 'kg', 12.2, 6.0, 3800, 'Pasta Doria'),
('33333333-3333-3333-3333-333333333331', 'Arroz', 'kg', 20.0, 8.0, 2800, 'Arroz Roa'),

-- CONDIMENTOS Y ESPECIAS
('33333333-3333-3333-3333-333333333331', 'Sal', 'kg', 8.0, 3.0, 1200, 'Sal Marina'),
('33333333-3333-3333-3333-333333333331', 'Pimienta negra', 'kg', 0.8, 0.5, 18000, 'Especias del Mundo'),
('33333333-3333-3333-3333-333333333331', 'Oregano', 'kg', 0.3, 0.2, 25000, 'Especias del Mundo'),
('33333333-3333-3333-3333-333333333331', 'Albahaca fresca', 'kg', 0.5, 0.3, 15000, 'Hierbas Frescas'),
('33333333-3333-3333-3333-333333333331', 'Ajo', 'kg', 2.5, 1.0, 8500, 'Mercado Central'),

-- ACEITES Y LÍQUIDOS
('33333333-3333-3333-3333-333333333331', 'Aceite de oliva', 'litro', 4.2, 2.0, 22000, 'Aceites Premium'),
('33333333-3333-3333-3333-333333333331', 'Aceite vegetal', 'litro', 8.5, 4.0, 8500, 'Aceites Gourmet'),
('33333333-3333-3333-3333-333333333331', 'Vinagre balsámico', 'litro', 1.8, 1.0, 18000, 'Vinagres Artesanales'),

-- BEBIDAS
('33333333-3333-3333-3333-333333333331', 'Café en grano', 'kg', 3.2, 2.0, 28000, 'Café Juan Valdez'),
('33333333-3333-3333-3333-333333333331', 'Agua embotellada', 'litro', 48.0, 30.0, 800, 'Agua Cristal'),

-- PRODUCTOS CON STOCK BAJO (para alertas)
('33333333-3333-3333-3333-333333333331', 'Salsa de tomate', 'kg', 1.2, 4.0, 3500, 'Salsas Premium'),
('33333333-3333-3333-3333-333333333331', 'Pan hamburguesa', 'unidad', 8, 20, 1200, 'Panadería Central'),
('33333333-3333-3333-3333-333333333331', 'Levadura', 'gr', 150, 500, 45, 'Insumos Panadería');

-- =====================================================
-- MOVIMIENTOS DE INVENTARIO (HISTORIAL)
-- =====================================================

-- Movimientos de inventario recientes
INSERT INTO restaurant.inventory_movements (client_id, ingredient_id, movement_type, quantity, cost_per_unit, total_cost, notes, created_at) VALUES 
-- Compras recientes
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Carne molida de res' AND client_id = '33333333-3333-3333-3333-333333333331'), 'purchase', 25.0, 18000, 450000, 'Compra semanal', NOW() - INTERVAL '2 days'),
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Queso mozzarella' AND client_id = '33333333-3333-3333-3333-333333333331'), 'purchase', 10.0, 15000, 150000, 'Restock quesos', NOW() - INTERVAL '1 day'),
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Tomate' AND client_id = '33333333-3333-3333-3333-333333333331'), 'purchase', 20.0, 3500, 70000, 'Vegetales frescos', NOW() - INTERVAL '6 hours'),

-- Consumo diario
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Pasta spaghetti' AND client_id = '33333333-3333-3333-3333-333333333331'), 'usage', -5.5, NULL, NULL, 'Consumo del día', NOW() - INTERVAL '4 hours'),
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Pollo pechuga' AND client_id = '33333333-3333-3333-3333-333333333331'), 'usage', -3.2, NULL, NULL, 'Platos del almuerzo', NOW() - INTERVAL '3 hours'),
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Lechuga' AND client_id = '33333333-3333-3333-3333-333333333331'), 'usage', -8, NULL, NULL, 'Ensaladas del día', NOW() - INTERVAL '2 hours'),

-- Ajustes y desperdicios
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Aguacate' AND client_id = '33333333-3333-3333-3333-333333333331'), 'adjustment', -5, NULL, NULL, 'Ajuste por producto vencido', NOW() - INTERVAL '12 hours'),
('33333333-3333-3333-3333-333333333331', (SELECT id FROM restaurant.ingredients WHERE name = 'Pan hamburguesa' AND client_id = '33333333-3333-3333-3333-333333333331'), 'waste', -4, NULL, NULL, 'Pan que se venció', NOW() - INTERVAL '8 hours');

-- =====================================================
-- RECETAS PARA ALGUNOS PRODUCTOS EXISTENTES
-- =====================================================

-- Recetas básicas para algunos productos 
-- Hamburguesa Clásica
INSERT INTO restaurant.recipes (client_id, product_id, ingredient_id, quantity_needed) 
SELECT 
    '33333333-3333-3333-3333-333333333331',
    p.id,
    i.id,
    recipe_data.quantity
FROM restaurant.products p
CROSS JOIN (
    VALUES 
    ('Carne molida de res', 0.15),
    ('Pan hamburguesa', 1),
    ('Lechuga', 1),
    ('Tomate', 0.08),
    ('Queso mozzarella', 0.05)
) AS recipe_data(ingredient_name, quantity)
JOIN restaurant.ingredients i ON i.name = recipe_data.ingredient_name AND i.client_id = '33333333-3333-3333-3333-333333333331'
WHERE p.name = 'Hamburguesa Clásica' AND p.client_id = '33333333-3333-3333-3333-333333333331';

-- Pizza Margarita
INSERT INTO restaurant.recipes (client_id, product_id, ingredient_id, quantity_needed) 
SELECT 
    '33333333-3333-3333-3333-333333333331',
    p.id,
    i.id,
    recipe_data.quantity
FROM restaurant.products p
CROSS JOIN (
    VALUES 
    ('Harina de trigo', 0.25),
    ('Queso mozzarella', 0.12),
    ('Tomate', 0.15),
    ('Albahaca fresca', 0.005),
    ('Aceite de oliva', 0.02)
) AS recipe_data(ingredient_name, quantity)
JOIN restaurant.ingredients i ON i.name = recipe_data.ingredient_name AND i.client_id = '33333333-3333-3333-3333-333333333331'
WHERE p.name = 'Pizza Margarita' AND p.client_id = '33333333-3333-3333-3333-333333333331';

-- Ensalada César
INSERT INTO restaurant.recipes (client_id, product_id, ingredient_id, quantity_needed) 
SELECT 
    '33333333-3333-3333-3333-333333333331',
    p.id,
    i.id,
    recipe_data.quantity
FROM restaurant.products p
CROSS JOIN (
    VALUES 
    ('Lechuga', 2),
    ('Queso parmesano', 0.03),
    ('Pollo pechuga', 0.08),
    ('Crema de leche', 0.05)
) AS recipe_data(ingredient_name, quantity)
JOIN restaurant.ingredients i ON i.name = recipe_data.ingredient_name AND i.client_id = '33333333-3333-3333-3333-333333333331'
WHERE p.name = 'Ensalada César' AND p.client_id = '33333333-3333-3333-3333-333333333331';

-- Café Americano
INSERT INTO restaurant.recipes (client_id, product_id, ingredient_id, quantity_needed) 
SELECT 
    '33333333-3333-3333-3333-333333333331',
    p.id,
    i.id,
    recipe_data.quantity
FROM restaurant.products p
CROSS JOIN (
    VALUES 
    ('Café en grano', 0.015),
    ('Agua embotellada', 0.2)
) AS recipe_data(ingredient_name, quantity)
JOIN restaurant.ingredients i ON i.name = recipe_data.ingredient_name AND i.client_id = '33333333-3333-3333-3333-333333333331'
WHERE p.name = 'Café Americano' AND p.client_id = '33333333-3333-3333-3333-333333333331';