-- =====================================================
-- RESTAURANT OPERATIONAL DATA SEED
-- =====================================================
-- Productos, inventario, órdenes y datos operativos

-- =====================================================
-- CATEGORÍAS DE PRODUCTOS POR RESTAURANTE
-- =====================================================

-- La Pergola Italiana
INSERT INTO restaurant.categories (id, client_id, name, description, color, sort_order, created_at) VALUES 
('55555555-5555-5555-5555-555555555511', '33333333-3333-3333-3333-333333333331', 'Antipasti', 'Entradas y aperitivos italianos', '#E57373', 1, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555512', '33333333-3333-3333-3333-333333333331', 'Pasta', 'Pastas frescas y tradicionales', '#FFB74D', 2, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555513', '33333333-3333-3333-3333-333333333331', 'Pizza', 'Pizzas artesanales al horno de leña', '#81C784', 3, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555514', '33333333-3333-3333-3333-333333333331', 'Secondi Piatti', 'Platos principales', '#64B5F6', 4, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555515', '33333333-3333-3333-3333-333333333331', 'Dolci', 'Postres tradicionales', '#F06292', 5, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555516', '33333333-3333-3333-3333-333333333331', 'Bevande', 'Bebidas y vinos', '#9575CD', 6, NOW() - INTERVAL '7 months');

-- Burger Palace
INSERT INTO restaurant.categories (id, client_id, name, description, color, sort_order, created_at) VALUES 
('55555555-5555-5555-5555-555555555521', '33333333-3333-3333-3333-333333333332', 'Hamburguesas', 'Hamburguesas gourmet', '#FF6B35', 1, NOW() - INTERVAL '6 months'),
('55555555-5555-5555-5555-555555555522', '33333333-3333-3333-3333-333333333332', 'Acompañamientos', 'Papas, aros de cebolla y más', '#FFC107', 2, NOW() - INTERVAL '6 months'),
('55555555-5555-5555-5555-555555555523', '33333333-3333-3333-3333-333333333332', 'Bebidas', 'Refrescos, jugos y batidos', '#2196F3', 3, NOW() - INTERVAL '6 months'),
('55555555-5555-5555-5555-555555555524', '33333333-3333-3333-3333-333333333332', 'Postres', 'Helados y dulces', '#E91E63', 4, NOW() - INTERVAL '6 months');

-- Sushi Zen
INSERT INTO restaurant.categories (id, client_id, name, description, color, sort_order, created_at) VALUES 
('55555555-5555-5555-5555-555555555531', '33333333-3333-3333-3333-333333333333', 'Nigiri', 'Sushi tradicional de pescado', '#FF5722', 1, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555532', '33333333-3333-3333-3333-333333333333', 'Maki Rolls', 'Rollos de sushi variados', '#4CAF50', 2, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555533', '33333333-3333-3333-3333-333333333333', 'Sashimi', 'Pescado fresco sin arroz', '#2196F3', 3, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555534', '33333333-3333-3333-3333-333333333333', 'Especiales', 'Creaciones del chef', '#9C27B0', 4, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555535', '33333333-3333-3333-3333-333333333333', 'Bebidas', 'Té, sake y bebidas asiáticas', '#607D8B', 5, NOW() - INTERVAL '7 months');

-- Café Central
INSERT INTO restaurant.categories (id, client_id, name, description, color, sort_order, created_at) VALUES 
('55555555-5555-5555-5555-555555555541', '33333333-3333-3333-3333-333333333334', 'Cafés', 'Variedades de café', '#795548', 1, NOW() - INTERVAL '5 months'),
('55555555-5555-5555-5555-555555555542', '33333333-3333-3333-3333-333333333334', 'Desayunos', 'Opciones matutinas', '#FF9800', 2, NOW() - INTERVAL '5 months'),
('55555555-5555-5555-5555-555555555543', '33333333-3333-3333-3333-333333333334', 'Sandwiches', 'Sándwiches y bocadillos', '#4CAF50', 3, NOW() - INTERVAL '5 months'),
('55555555-5555-5555-5555-555555555544', '33333333-3333-3333-3333-333333333334', 'Repostería', 'Pasteles y dulces caseros', '#E91E63', 4, NOW() - INTERVAL '5 months');

-- =====================================================
-- PRODUCTOS POR RESTAURANTE
-- =====================================================

-- La Pergola Italiana
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, preparation_time, sort_order, created_at) VALUES 
-- Antipasti
('66666666-6666-6666-6666-666666666611', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555511', 'Bruschetta Classica', 'Tostadas con tomate, albahaca y aceite de oliva', 18000, 7500, '🍞', 'ANT001', 8, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666612', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555511', 'Antipasto Misto', 'Selección de embutidos y quesos italianos', 35000, 18000, '🧀', 'ANT002', 12, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666613', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555511', 'Carpaccio di Manzo', 'Láminas de res con rúcula y parmesano', 42000, 22000, '🥩', 'ANT003', 10, 3, NOW() - INTERVAL '7 months'),

-- Pasta
('66666666-6666-6666-6666-666666666621', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555512', 'Spaghetti Carbonara', 'Pasta con huevo, panceta y queso pecorino', 28000, 12000, '🍝', 'PAS001', 15, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666622', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555512', 'Fettuccine Alfredo', 'Pasta en salsa blanca con mantequilla y parmesano', 25000, 10500, '🍝', 'PAS002', 12, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666623', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555512', 'Penne Arrabiata', 'Pasta con salsa de tomate picante', 22000, 9000, '🍝', 'PAS003', 10, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666624', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555512', 'Lasagna della Casa', 'Lasaña casera con carne y ricotta', 32000, 16000, '🍝', 'PAS004', 25, 4, NOW() - INTERVAL '7 months'),

-- Pizza
('66666666-6666-6666-6666-666666666631', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555513', 'Pizza Margherita', 'Salsa de tomate, mozzarella y albahaca fresca', 24000, 11000, '🍕', 'PIZ001', 18, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666632', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555513', 'Pizza Quattro Stagioni', 'Cuatro estaciones con jamón, champiñones, alcachofas', 32000, 16500, '🍕', 'PIZ002', 20, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666633', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555513', 'Pizza Diavola', 'Salami picante con mozzarella', 29000, 14000, '🍕', 'PIZ003', 18, 3, NOW() - INTERVAL '7 months'),

-- Bevande
('66666666-6666-6666-6666-666666666661', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555516', 'Chianti Classico', 'Copa de vino tinto italiano', 15000, 6000, '🍷', 'BEV001', 2, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666662', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555516', 'Prosecco', 'Copa de vino espumoso', 12000, 5000, '🥂', 'BEV002', 2, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666663', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555516', 'Acqua Panna', 'Agua mineral italiana', 6000, 2500, '💧', 'BEV003', 1, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666664', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555516', 'Espresso Romano', 'Café espresso tradicional', 4500, 1800, '☕', 'BEV004', 3, 4, NOW() - INTERVAL '7 months');

-- Burger Palace
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, preparation_time, sort_order, created_at) VALUES 
-- Hamburguesas
('66666666-6666-6666-6666-666666667711', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555521', 'Classic Burger', 'Carne 150g, lechuga, tomate, cebolla y salsa especial', 18500, 8000, '🍔', 'BUR001', 12, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667712', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555521', 'Cheese Bacon Burger', 'Carne 150g, queso cheddar, tocineta y vegetales', 22000, 10000, '🍔', 'BUR002', 15, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667713', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555521', 'BBQ Monster Burger', 'Doble carne 300g, salsa BBQ, aros de cebolla', 28000, 14000, '🍔', 'BUR003', 18, 3, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667714', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555521', 'Veggie Burger', 'Hamburguesa vegetariana con quinoa y vegetales', 19000, 9000, '🥕', 'BUR004', 12, 4, NOW() - INTERVAL '6 months'),

-- Acompañamientos
('66666666-6666-6666-6666-666666667721', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555522', 'Papas Francesas', 'Porción grande de papas crujientes', 8500, 3000, '🍟', 'ACC001', 8, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667722', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555522', 'Aros de Cebolla', 'Aros de cebolla empanizados y fritos', 9500, 3500, '🧅', 'ACC002', 10, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667723', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555522', 'Nachos con Queso', 'Nachos crujientes con salsa de queso', 12000, 5000, '🧀', 'ACC003', 8, 3, NOW() - INTERVAL '6 months'),

-- Bebidas
('66666666-6666-6666-6666-666666667731', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555523', 'Coca Cola', 'Refresco de cola 350ml', 4500, 1800, '🥤', 'BEB001', 2, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667732', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555523', 'Malteada de Vainilla', 'Batido cremoso de helado de vainilla', 9500, 4000, '🥤', 'BEB002', 5, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666667733', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555523', 'Jugo de Naranja Natural', 'Jugo recién exprimido', 6500, 2500, '🍊', 'BEB003', 3, 3, NOW() - INTERVAL '6 months');

-- Sushi Zen
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, preparation_time, sort_order, created_at) VALUES 
-- Nigiri
('66666666-6666-6666-6666-666666668811', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555531', 'Salmon Nigiri', 'Salmón fresco sobre arroz sazonado (2 piezas)', 8500, 4000, '🍣', 'NIG001', 8, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668812', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555531', 'Atun Nigiri', 'Atún rojo fresco sobre arroz (2 piezas)', 9500, 4500, '🍣', 'NIG002', 8, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668813', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555531', 'Eel Nigiri', 'Anguila glaseada sobre arroz (2 piezas)', 11000, 5500, '🍣', 'NIG003', 10, 3, NOW() - INTERVAL '7 months'),

-- Maki Rolls
('66666666-6666-6666-6666-666666668821', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555532', 'California Roll', 'Cangrejo, aguacate, pepino y masago (8 piezas)', 16000, 7500, '🍣', 'MAK001', 12, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668822', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555532', 'Philadelphia Roll', 'Salmón, queso crema y aguacate (8 piezas)', 18500, 9000, '🍣', 'MAK002', 15, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668823', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555532', 'Spicy Tuna Roll', 'Atún picante con tempura (8 piezas)', 19500, 10000, '🍣', 'MAK003', 15, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668824', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555532', 'Dragon Roll', 'Anguila, aguacate y pepino especial (8 piezas)', 24000, 12500, '🍣', 'MAK004', 18, 4, NOW() - INTERVAL '7 months'),

-- Sashimi
('66666666-6666-6666-6666-666666668831', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555533', 'Sashimi Mix', 'Selección de pescados frescos sin arroz (12 piezas)', 35000, 18000, '🐟', 'SAS001', 15, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668832', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555533', 'Salmon Sashimi', 'Salmón premium en láminas (8 piezas)', 22000, 11000, '🐟', 'SAS002', 10, 2, NOW() - INTERVAL '7 months'),

-- Bebidas
('66666666-6666-6666-6666-666666668851', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555535', 'Sake Premium', 'Sake japonés tradicional caliente', 12000, 5000, '🍶', 'SAK001', 5, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668852', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555535', 'Té Verde', 'Té verde japonés tradicional', 4500, 1500, '🍵', 'TEA001', 3, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666668853', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555535', 'Ramune', 'Soda japonesa de limón', 6500, 2800, '🥤', 'RAM001', 2, 3, NOW() - INTERVAL '7 months');

-- Café Central
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, preparation_time, sort_order, created_at) VALUES 
-- Cafés
('66666666-6666-6666-6666-666666669911', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555541', 'Café Americano', 'Café negro tradicional, grano colombiano', 4500, 1800, '☕', 'CAF001', 5, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669912', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555541', 'Cappuccino', 'Espresso con leche espumada y canela', 6500, 2800, '☕', 'CAF002', 7, 2, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669913', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555541', 'Café Latte', 'Espresso con leche vaporizada', 6000, 2500, '☕', 'CAF003', 6, 3, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669914', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555541', 'Mocha', 'Café con chocolate y crema batida', 8000, 3500, '☕', 'CAF004', 8, 4, NOW() - INTERVAL '5 months'),

-- Desayunos
('66666666-6666-6666-6666-666666669921', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555542', 'Desayuno Completo', 'Huevos, arepa, queso, jamón y café', 12000, 6000, '🍳', 'DES001', 15, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669922', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555542', 'Croissant con Jamón', 'Croissant tostado con jamón y queso', 8500, 4000, '🥐', 'DES002', 8, 2, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669923', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555542', 'Tostadas Francesas', 'Pan tostado con miel y frutas', 9500, 4200, '🍞', 'DES003', 10, 3, NOW() - INTERVAL '5 months'),

-- Sandwiches
('66666666-6666-6666-6666-666666669931', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555543', 'Club Sandwich', 'Triple sandwich con pollo, tocineta y vegetales', 14000, 7500, '🥪', 'SAN001', 12, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669932', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555543', 'Sandwich Vegetariano', 'Pan integral con vegetales y aguacate', 11000, 5500, '🥪', 'SAN002', 10, 2, NOW() - INTERVAL '5 months'),

-- Repostería
('66666666-6666-6666-6666-666666669941', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555544', 'Torta de Chocolate', 'Porción de torta casera de chocolate', 7500, 3200, '🍰', 'REP001', 5, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669942', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555544', 'Cheesecake de Frutos Rojos', 'Porción con salsa de frutos rojos', 8500, 4000, '🍰', 'REP002', 5, 2, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666669943', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555544', 'Muffin de Arándanos', 'Muffin casero con arándanos frescos', 5500, 2300, '🧁', 'REP003', 3, 3, NOW() - INTERVAL '5 months');

-- =====================================================
-- INGREDIENTES DE INVENTARIO
-- =====================================================

-- La Pergola Italiana - Ingredientes
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier, created_at) VALUES 
('77777777-7777-7777-7777-777777777711', '33333333-3333-3333-3333-333333333331', 'Harina 00 Italiana', 'kg', 45.5, 20.0, 8500, 'Importadora Italia SAS', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777712', '33333333-3333-3333-3333-333333333331', 'Tomates San Marzano', 'kg', 25.2, 15.0, 12000, 'Importadora Italia SAS', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777713', '33333333-3333-3333-3333-333333333331', 'Mozzarella di Bufala', 'kg', 8.5, 5.0, 35000, 'Lácteos Premium Ltda', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777714', '33333333-3333-3333-3333-333333333331', 'Parmigiano Reggiano', 'kg', 4.2, 3.0, 85000, 'Importadora Italia SAS', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777715', '33333333-3333-3333-3333-333333333331', 'Aceite de Oliva Extra Virgen', 'litro', 12.0, 8.0, 25000, 'Aceites Mediterráneos', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777716', '33333333-3333-3333-3333-333333333331', 'Pasta Spaghetti', 'kg', 35.0, 20.0, 6500, 'Pastas Artesanales', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777717', '33333333-3333-3333-3333-333333333331', 'Panceta Italiana', 'kg', 6.8, 4.0, 28000, 'Carnes Selectas SA', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777718', '33333333-3333-3333-3333-333333333331', 'Vino Chianti', 'botella', 24, 12, 45000, 'Vinos y Licores Europeos', NOW() - INTERVAL '7 months');

-- Burger Palace - Ingredientes
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier, created_at) VALUES 
('77777777-7777-7777-7777-777777777721', '33333333-3333-3333-3333-333333333332', 'Carne Molida Premium 80/20', 'kg', 85.5, 50.0, 22000, 'Frigorífico El Rancho', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777722', '33333333-3333-3333-3333-333333333332', 'Pan Brioche para Hamburguesa', 'unidad', 200, 100, 1800, 'Panadería Artesanal', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777723', '33333333-3333-3333-3333-333333333332', 'Queso Cheddar Americano', 'kg', 15.8, 10.0, 18500, 'Lácteos La Vaca Feliz', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777724', '33333333-3333-3333-3333-333333333332', 'Tocineta Ahumada', 'kg', 12.5, 8.0, 32000, 'Embutidos Premium', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777725', '33333333-3333-3333-3333-333333333332', 'Papas para Freír', 'kg', 150.0, 80.0, 3500, 'Distribuidora de Papas', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777726', '33333333-3333-3333-3333-333333333332', 'Lechuga Iceberg', 'unidad', 35, 20, 2500, 'Verduras Frescas SA', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777727', '33333333-3333-3333-3333-333333333332', 'Tomate Riñón', 'kg', 25.4, 15.0, 4200, 'Verduras Frescas SA', NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777728', '33333333-3333-3333-3333-333333333332', 'Cebolla Blanca', 'kg', 18.2, 10.0, 3800, 'Verduras Frescas SA', NOW() - INTERVAL '6 months');

-- Sushi Zen - Ingredientes
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier, created_at) VALUES 
('77777777-7777-7777-7777-777777777731', '33333333-3333-3333-3333-333333333333', 'Arroz para Sushi', 'kg', 25.0, 15.0, 8500, 'Importadora Asiática', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777732', '33333333-3333-3333-3333-333333333333', 'Salmón Atlántico Sashimi', 'kg', 8.2, 5.0, 65000, 'Pescados del Pacífico', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777733', '33333333-3333-3333-3333-333333333333', 'Atún Rojo Sashimi', 'kg', 6.5, 4.0, 85000, 'Pescados del Pacífico', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777734', '33333333-3333-3333-3333-333333333333', 'Nori (Alga Marina)', 'paquete', 15, 10, 12000, 'Importadora Asiática', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777735', '33333333-3333-3333-3333-333333333333', 'Vinagre de Arroz', 'litro', 8, 5, 15000, 'Importadora Asiática', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777736', '33333333-3333-3333-3333-333333333333', 'Aguacate Hass', 'unidad', 50, 30, 3200, 'Fruver Central', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777737', '33333333-3333-3333-3333-333333333333', 'Pepino Japonés', 'unidad', 25, 15, 2800, 'Verduras Orientales', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777738', '33333333-3333-3333-3333-333333333333', 'Wasabi en Polvo', 'kg', 2.1, 1.0, 95000, 'Importadora Asiática', NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777739', '33333333-3333-3333-3333-333333333333', 'Sake Premium', 'botella', 18, 10, 35000, 'Licores Orientales', NOW() - INTERVAL '7 months');

-- Café Central - Ingredientes
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier, created_at) VALUES 
('77777777-7777-7777-7777-777777777741', '33333333-3333-3333-3333-333333333334', 'Café en Grano Especial', 'kg', 15.5, 10.0, 28000, 'Café de Colombia Premium', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777742', '33333333-3333-3333-3333-333333333334', 'Leche Entera', 'litro', 25.0, 15.0, 3200, 'Lácteos La Vaca Feliz', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777743', '33333333-3333-3333-3333-333333333334', 'Azúcar Refinada', 'kg', 8.2, 5.0, 2800, 'Azúcares del Valle', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777744', '33333333-3333-3333-3333-333333333334', 'Pan Tostado Artesanal', 'unidad', 45, 25, 1800, 'Panadería Del Centro', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777745', '33333333-3333-3333-3333-333333333334', 'Huevos AA', 'unidad', 60, 36, 800, 'Granja Los Pollos', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777746', '33333333-3333-3333-3333-333333333334', 'Jamón de Pavo', 'kg', 4.5, 3.0, 22000, 'Carnes Frías Premium', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777747', '33333333-3333-3333-3333-333333333334', 'Chocolate en Polvo', 'kg', 3.2, 2.0, 18500, 'Chocolates Nacionales', NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777777748', '33333333-3333-3333-3333-333333333334', 'Fresas Frescas', 'kg', 5.8, 3.0, 8500, 'Frutas del Campo', NOW() - INTERVAL '5 months');

-- =====================================================
-- MESAS POR RESTAURANTE
-- =====================================================

-- La Pergola Italiana - 15 mesas
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, created_at) VALUES 
('88888888-8888-8888-8888-888888888811', '33333333-3333-3333-3333-333333333331', '1', 2, 'available', 10.0, 15.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888812', '33333333-3333-3333-3333-333333333331', '2', 4, 'occupied', 30.0, 15.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888813', '33333333-3333-3333-3333-333333333331', '3', 4, 'available', 50.0, 15.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888814', '33333333-3333-3333-3333-333333333331', '4', 6, 'reserved', 10.0, 35.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888815', '33333333-3333-3333-3333-333333333331', '5', 2, 'available', 30.0, 35.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888816', '33333333-3333-3333-3333-333333333331', '6', 4, 'occupied', 50.0, 35.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888817', '33333333-3333-3333-3333-333333333331', '7', 8, 'available', 10.0, 55.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888818', '33333333-3333-3333-3333-333333333331', '8', 2, 'available', 30.0, 55.0, NOW() - INTERVAL '7 months');

-- Burger Palace - 12 mesas
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, created_at) VALUES 
('88888888-8888-8888-8888-888888888821', '33333333-3333-3333-3333-333333333332', '1', 4, 'available', 15.0, 20.0, NOW() - INTERVAL '6 months'),
('88888888-8888-8888-8888-888888888822', '33333333-3333-3333-3333-333333333332', '2', 4, 'occupied', 35.0, 20.0, NOW() - INTERVAL '6 months'),
('88888888-8888-8888-8888-888888888823', '33333333-3333-3333-3333-333333333332', '3', 2, 'available', 55.0, 20.0, NOW() - INTERVAL '6 months'),
('88888888-8888-8888-8888-888888888824', '33333333-3333-3333-3333-333333333332', '4', 6, 'available', 15.0, 40.0, NOW() - INTERVAL '6 months'),
('88888888-8888-8888-8888-888888888825', '33333333-3333-3333-3333-333333333332', '5', 4, 'occupied', 35.0, 40.0, NOW() - INTERVAL '6 months'),
('88888888-8888-8888-8888-888888888826', '33333333-3333-3333-3333-333333333332', '6', 2, 'available', 55.0, 40.0, NOW() - INTERVAL '6 months');

-- Sushi Zen - 10 mesas
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, created_at) VALUES 
('88888888-8888-8888-8888-888888888831', '33333333-3333-3333-3333-333333333333', '1', 2, 'available', 20.0, 25.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888832', '33333333-3333-3333-3333-333333333333', '2', 2, 'occupied', 40.0, 25.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888833', '33333333-3333-3333-3333-333333333333', '3', 4, 'available', 60.0, 25.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888834', '33333333-3333-3333-3333-333333333333', '4', 4, 'reserved', 20.0, 45.0, NOW() - INTERVAL '7 months'),
('88888888-8888-8888-8888-888888888835', '33333333-3333-3333-3333-333333333333', '5', 6, 'available', 40.0, 45.0, NOW() - INTERVAL '7 months');

-- Café Central - 8 mesas
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, created_at) VALUES 
('88888888-8888-8888-8888-888888888841', '33333333-3333-3333-3333-333333333334', '1', 2, 'occupied', 25.0, 30.0, NOW() - INTERVAL '5 months'),
('88888888-8888-8888-8888-888888888842', '33333333-3333-3333-3333-333333333334', '2', 2, 'available', 45.0, 30.0, NOW() - INTERVAL '5 months'),
('88888888-8888-8888-8888-888888888843', '33333333-3333-3333-3333-333333333334', '3', 4, 'available', 25.0, 50.0, NOW() - INTERVAL '5 months'),
('88888888-8888-8888-8888-888888888844', '33333333-3333-3333-3333-333333333334', '4', 4, 'available', 45.0, 50.0, NOW() - INTERVAL '5 months');

-- =====================================================
-- ÓRDENES DE EJEMPLO PARA CADA CLIENTE
-- =====================================================

-- Órdenes para La Taverna Italiana (cliente 1)
INSERT INTO restaurant.orders (id, client_id, table_id, user_id, customer_id, order_number, order_type, subtotal, tax_amount, total_amount, status, created_at, updated_at) VALUES
('12345678-1234-1234-1234-123456789001', '11111111-1111-1111-1111-111111111001', '88888888-8888-8888-8888-888888888801', '11111111-1111-1111-1111-111111111101', '11111111-1111-1111-1111-111111111201', 'ORD-001', 'dine_in', 45000, 8550, 53550, 'completed', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '2 hours'),
('12345678-1234-1234-1234-123456789002', '11111111-1111-1111-1111-111111111001', '88888888-8888-8888-8888-888888888802', '11111111-1111-1111-1111-111111111101', NULL, 'ORD-002', 'dine_in', 32000, 6080, 38080, 'completed', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '4 hours'),
('12345678-1234-1234-1234-123456789003', '11111111-1111-1111-1111-111111111001', NULL, '11111111-1111-1111-1111-111111111101', NULL, 'ORD-003', 'takeout', 28000, 5320, 33320, 'completed', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day');

-- Órdenes para Burger Central (cliente 2)
INSERT INTO restaurant.orders (id, client_id, table_id, user_id, customer_id, order_number, order_type, subtotal, tax_amount, total_amount, status, created_at, updated_at) VALUES
('12345678-1234-1234-1234-123456789004', '11111111-1111-1111-1111-111111111002', '88888888-8888-8888-8888-888888888811', '11111111-1111-1111-1111-111111111102', NULL, 'ORD-004', 'dine_in', 37000, 7030, 44030, 'completed', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '3 hours'),
('12345678-1234-1234-1234-123456789005', '11111111-1111-1111-1111-111111111002', NULL, '11111111-1111-1111-1111-111111111102', '11111111-1111-1111-1111-111111111202', 'ORD-005', 'delivery', 25000, 4750, 29750, 'completed', NOW() - INTERVAL '5 hours', NOW() - INTERVAL '5 hours');

-- Items de órdenes para La Taverna Italiana
INSERT INTO restaurant.order_items (id, order_id, product_id, quantity, unit_price, subtotal, notes, created_at) VALUES
('11111111-1111-1111-1111-111111111601', '12345678-1234-1234-1234-123456789001', '44444444-4444-4444-4444-444444444401', 1, 28000, 28000, 'Sin cebolla', NOW() - INTERVAL '2 hours'),
('11111111-1111-1111-1111-111111111602', '12345678-1234-1234-1234-123456789001', '44444444-4444-4444-4444-444444444402', 1, 17000, 17000, NULL, NOW() - INTERVAL '2 hours'),
('11111111-1111-1111-1111-111111111603', '12345678-1234-1234-1234-123456789002', '44444444-4444-4444-4444-444444444402', 2, 17000, 34000, 'Para compartir', NOW() - INTERVAL '4 hours'),
('11111111-1111-1111-1111-111111111604', '12345678-1234-1234-1234-123456789003', '44444444-4444-4444-4444-444444444403', 1, 28000, 28000, NULL, NOW() - INTERVAL '1 day');

-- Items de órdenes para Burger Central
INSERT INTO restaurant.order_items (id, order_id, product_id, quantity, unit_price, subtotal, notes, created_at) VALUES
('11111111-1111-1111-1111-111111111605', '12345678-1234-1234-1234-123456789004', '44444444-4444-4444-4444-444444444411', 2, 18500, 37000, 'Bien cocida', NOW() - INTERVAL '3 hours'),
('11111111-1111-1111-1111-111111111606', '12345678-1234-1234-1234-123456789005', '44444444-4444-4444-4444-444444444411', 1, 18500, 18500, NULL, NOW() - INTERVAL '5 hours'),
('11111111-1111-1111-1111-111111111607', '12345678-1234-1234-1234-123456789005', '44444444-4444-4444-4444-444444444412', 1, 6500, 6500, NULL, NOW() - INTERVAL '5 hours');

-- =====================================================
-- MOVIMIENTOS DE INVENTARIO
-- =====================================================

-- Entradas de inventario (compras)
INSERT INTO restaurant.inventory_movements (id, client_id, ingredient_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id, notes, created_by, created_at) VALUES
-- La Taverna Italiana - Compra inicial
('11111111-1111-1111-1111-111111111701', '11111111-1111-1111-1111-111111111001', '55555555-5555-5555-5555-555555555501', 'purchase', 50.00, 12000, 600000, 'purchase_order', 'PO-001', 'Compra inicial de harina italiana', '11111111-1111-1111-1111-111111111101', NOW() - INTERVAL '7 days'),
('11111111-1111-1111-1111-111111111702', '11111111-1111-1111-1111-111111111001', '55555555-5555-5555-5555-555555555502', 'purchase', 25.00, 15000, 375000, 'purchase_order', 'PO-001', 'Queso mozzarella premium', '11111111-1111-1111-1111-111111111101', NOW() - INTERVAL '7 days'),
('11111111-1111-1111-1111-111111111703', '11111111-1111-1111-1111-111111111001', '55555555-5555-5555-5555-555555555503', 'purchase', 20.00, 8000, 160000, 'purchase_order', 'PO-001', 'Tomates San Marzano', '11111111-1111-1111-1111-111111111101', NOW() - INTERVAL '7 days'),

-- Burger Central - Compra inicial
('11111111-1111-1111-1111-111111111704', '11111111-1111-1111-1111-111111111002', '55555555-5555-5555-5555-555555555511', 'purchase', 30.00, 18000, 540000, 'purchase_order', 'PO-002', 'Carne molida premium', '11111111-1111-1111-1111-111111111102', NOW() - INTERVAL '6 days'),
('11111111-1111-1111-1111-111111111705', '11111111-1111-1111-1111-111111111002', '55555555-5555-5555-5555-555555555512', 'purchase', 100.00, 2500, 250000, 'purchase_order', 'PO-002', 'Pan para hamburguesas artesanal', '11111111-1111-1111-1111-111111111102', NOW() - INTERVAL '6 days'),

-- Salidas por consumo (órdenes completadas)
('11111111-1111-1111-1111-111111111706', '11111111-1111-1111-1111-111111111001', '55555555-5555-5555-5555-555555555501', 'consumption', -0.5, 12000, -6000, 'order', '12345678-1234-1234-1234-123456789001', 'Pizza Margherita - Orden ORD-001', '11111111-1111-1111-1111-111111111101', NOW() - INTERVAL '2 hours'),
('11111111-1111-1111-1111-111111111707', '11111111-1111-1111-1111-111111111001', '55555555-5555-5555-5555-555555555502', 'consumption', -0.2, 15000, -3000, 'order', '12345678-1234-1234-1234-123456789001', 'Pizza Margherita - Orden ORD-001', '11111111-1111-1111-1111-111111111101', NOW() - INTERVAL '2 hours'),

('11111111-1111-1111-1111-111111111708', '11111111-1111-1111-1111-111111111002', '55555555-5555-5555-5555-555555555511', 'consumption', -0.4, 18000, -7200, 'order', '12345678-1234-1234-1234-123456789004', 'Hamburguesas - Orden ORD-004', '11111111-1111-1111-1111-111111111102', NOW() - INTERVAL '3 hours'),
('11111111-1111-1111-1111-111111111709', '11111111-1111-1111-1111-111111111002', '55555555-5555-5555-5555-555555555512', 'consumption', -2.0, 2500, -5000, 'order', '12345678-1234-1234-1234-123456789004', 'Hamburguesas - Orden ORD-004', '11111111-1111-1111-1111-111111111102', NOW() - INTERVAL '3 hours');

-- =====================================================
-- PAGOS Y TRANSACCIONES
-- =====================================================

INSERT INTO restaurant.payments (id, order_id, payment_method, amount, status, transaction_id, created_at) VALUES
('11111111-1111-1111-1111-111111111801', '12345678-1234-1234-1234-123456789001', 'cash', 53550, 'completed', 'TXN-001', NOW() - INTERVAL '2 hours'),
('11111111-1111-1111-1111-111111111802', '12345678-1234-1234-1234-123456789002', 'card', 38080, 'completed', 'TXN-002', NOW() - INTERVAL '4 hours'),
('11111111-1111-1111-1111-111111111803', '12345678-1234-1234-1234-123456789003', 'digital', 33320, 'completed', 'TXN-003', NOW() - INTERVAL '1 day'),
('11111111-1111-1111-1111-111111111804', '12345678-1234-1234-1234-123456789004', 'cash', 44030, 'completed', 'TXN-004', NOW() - INTERVAL '3 hours'),
('11111111-1111-1111-1111-111111111805', '12345678-1234-1234-1234-123456789005', 'digital', 29750, 'completed', 'TXN-005', NOW() - INTERVAL '5 hours');