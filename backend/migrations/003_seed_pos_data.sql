-- =====================================================
-- GASTROPYME POS MODULE - DEMO DATA
-- =====================================================
-- Este archivo llena la base de datos con datos específicos para el módulo POS

-- =====================================================
-- CATEGORÍAS DE PRODUCTOS
-- =====================================================
INSERT INTO restaurant.categories (id, client_id, name, description, color, sort_order, is_active, created_at) VALUES 
-- La Pergola Italiana
('55555555-5555-5555-5555-555555555501', '33333333-3333-3333-3333-333333333331', 'Antipasti', 'Entradas y aperitivos tradicionales italianos', '#FF5722', 1, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555502', '33333333-3333-3333-3333-333333333331', 'Pasta', 'Pasta fresca artesanal', '#4CAF50', 2, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555503', '33333333-3333-3333-3333-333333333331', 'Pizza', 'Pizzas al horno de leña', '#FF9800', 3, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555504', '33333333-3333-3333-3333-333333333331', 'Secondi', 'Platos principales', '#D32F2F', 4, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555505', '33333333-3333-3333-3333-333333333331', 'Dolci', 'Postres tradicionales', '#E91E63', 5, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555506', '33333333-3333-3333-3333-333333333331', 'Bevande', 'Bebidas y vinos', '#9C27B0', 6, true, NOW() - INTERVAL '7 months'),

-- Burger Palace
('55555555-5555-5555-5555-555555555511', '33333333-3333-3333-3333-333333333332', 'Hamburguesas', 'Hamburguesas artesanales', '#FF5722', 1, true, NOW() - INTERVAL '6 months'),
('55555555-5555-5555-5555-555555555512', '33333333-3333-3333-3333-333333333332', 'Acompañantes', 'Papas, aros de cebolla y más', '#FFC107', 2, true, NOW() - INTERVAL '6 months'),
('55555555-5555-5555-5555-555555555513', '33333333-3333-3333-3333-333333333332', 'Bebidas', 'Refrescos, jugos y malteadas', '#2196F3', 3, true, NOW() - INTERVAL '6 months'),
('55555555-5555-5555-5555-555555555514', '33333333-3333-3333-3333-333333333332', 'Postres', 'Helados y postres', '#E91E63', 4, true, NOW() - INTERVAL '6 months'),

-- Sushi Zen
('55555555-5555-5555-5555-555555555521', '33333333-3333-3333-3333-333333333333', 'Sushi Rolls', 'Rollos tradicionales y especiales', '#4CAF50', 1, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555522', '33333333-3333-3333-3333-333333333333', 'Sashimi', 'Pescado fresco en láminas', '#00BCD4', 2, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555523', '33333333-3333-3333-3333-333333333333', 'Tempura', 'Frituras japonesas', '#FF9800', 3, true, NOW() - INTERVAL '7 months'),
('55555555-5555-5555-5555-555555555524', '33333333-3333-3333-3333-333333333333', 'Bebidas', 'Té, sake y refrescos', '#9C27B0', 4, true, NOW() - INTERVAL '7 months'),

-- Café Central
('55555555-5555-5555-5555-555555555531', '33333333-3333-3333-3333-333333333334', 'Cafés', 'Café de especialidad', '#795548', 1, true, NOW() - INTERVAL '5 months'),
('55555555-5555-5555-5555-555555555532', '33333333-3333-3333-3333-333333333334', 'Desayunos', 'Opciones de desayuno', '#FF9800', 2, true, NOW() - INTERVAL '5 months'),
('55555555-5555-5555-5555-555555555533', '33333333-3333-3333-3333-333333333334', 'Repostería', 'Pasteles y galletas', '#E91E63', 3, true, NOW() - INTERVAL '5 months');

-- =====================================================
-- PRODUCTOS DEL MENÚ
-- =====================================================
-- La Pergola Italiana
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, is_available, preparation_time, sort_order, created_at) VALUES 
-- Antipasti
('66666666-6666-6666-6666-666666666601', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555501', 'Bruschetta alla Pomodoro', 'Pan tostado con tomate, albahaca y aceite de oliva', 18500, 8200, '🍞', 'ANT001', true, 8, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666602', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555501', 'Antipasto Misto', 'Selección de embutidos, quesos y aceitunas', 32000, 15800, '🧀', 'ANT002', true, 12, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666603', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555501', 'Carpaccio di Manzo', 'Láminas de res con rúcula, parmesano y limón', 28000, 12500, '🥩', 'ANT003', true, 10, 3, NOW() - INTERVAL '7 months'),

-- Pasta
('66666666-6666-6666-6666-666666666611', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555502', 'Spaghetti Carbonara', 'Pasta con guanciale, huevo, pecorino y pimienta negra', 35000, 16200, '🍝', 'PAS001', true, 15, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666612', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555502', 'Fettuccine Alfredo', 'Pasta en salsa de mantequilla y parmesano', 32000, 14800, '🍝', 'PAS002', true, 12, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666613', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555502', 'Penne Arrabbiata', 'Pasta con salsa de tomate picante', 29000, 13200, '🍝', 'PAS003', true, 12, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666614', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555502', 'Lasagna della Casa', 'Lasaña tradicional con carne y bechamel', 38000, 17900, '🍝', 'PAS004', true, 25, 4, NOW() - INTERVAL '7 months'),

-- Pizza
('66666666-6666-6666-6666-666666666621', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555503', 'Pizza Margherita', 'Salsa de tomate, mozzarella y albahaca', 28000, 12500, '🍕', 'PIZ001', true, 18, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666622', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555503', 'Pizza Pepperoni', 'Salsa de tomate, mozzarella y pepperoni', 32000, 14200, '🍕', 'PIZ002', true, 18, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666623', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555503', 'Pizza Quattro Formaggi', 'Cuatro quesos: mozzarella, gorgonzola, parmesano y ricotta', 36000, 16800, '🍕', 'PIZ003', true, 20, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666624', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555503', 'Pizza Prosciutto e Funghi', 'Jamón serrano, champiñones y mozzarella', 34000, 15500, '🍕', 'PIZ004', true, 18, 4, NOW() - INTERVAL '7 months'),

-- Secondi
('66666666-6666-6666-6666-666666666631', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555504', 'Osso Buco alla Milanese', 'Jarrete de ternera braseado con risotto', 58000, 26500, '🥩', 'SEC001', true, 35, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666632', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555504', 'Scaloppine al Limone', 'Escalopes de ternera con limón', 45000, 20800, '🥩', 'SEC002', true, 20, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666633', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555504', 'Salmone alla Griglia', 'Salmón a la parrilla con verduras', 42000, 19200, '🐟', 'SEC003', true, 18, 3, NOW() - INTERVAL '7 months'),

-- Dolci
('66666666-6666-6666-6666-666666666641', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555505', 'Tiramisu', 'El clásico postre italiano', 16000, 7200, '🍰', 'DOL001', true, 5, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666642', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555505', 'Panna Cotta ai Frutti di Bosco', 'Panna cotta con frutos rojos', 14000, 6500, '🍮', 'DOL002', true, 5, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666643', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555505', 'Gelato Artigianale', 'Helado artesanal (3 sabores)', 12000, 5800, '🍨', 'DOL003', true, 3, 3, NOW() - INTERVAL '7 months'),

-- Bevande
('66666666-6666-6666-6666-666666666651', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555506', 'Chianti Classico', 'Vino tinto de la Toscana (copa)', 22000, 9800, '🍷', 'BEV001', true, 2, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666652', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555506', 'Prosecco di Valdobbiadene', 'Espumante italiano (copa)', 18000, 8200, '🥂', 'BEV002', true, 2, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666653', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555506', 'Acqua Panna', 'Agua natural italiana', 8000, 3200, '💧', 'BEV003', true, 1, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666654', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555506', 'Espresso', 'Café italiano tradicional', 6500, 2800, '☕', 'BEV004', true, 3, 4, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666655', '33333333-3333-3333-3333-333333333331', '55555555-5555-5555-5555-555555555506', 'Limoncello', 'Licor de limón tradicional', 15000, 6200, '🍋', 'BEV005', true, 1, 5, NOW() - INTERVAL '7 months');

-- Burger Palace
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, is_available, preparation_time, sort_order, created_at) VALUES 
-- Hamburguesas
('66666666-6666-6666-6666-666666666701', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555511', 'Classic Burger', 'Carne de res, lechuga, tomate, cebolla, pepinillos', 22000, 9800, '🍔', 'BUR001', true, 12, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666702', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555511', 'Cheese Burger', 'Carne de res, queso cheddar, lechuga, tomate', 25000, 11200, '🍔', 'BUR002', true, 12, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666703', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555511', 'Bacon Deluxe', 'Carne de res, tocino, queso, cebolla caramelizada', 28000, 12800, '🍔', 'BUR003', true, 15, 3, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666704', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555511', 'BBQ Burger', 'Carne de res, salsa BBQ, aros de cebolla, queso', 26000, 11800, '🍔', 'BUR004', true, 15, 4, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666705', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555511', 'Veggie Burger', 'Hamburguesa vegetariana con quinoa y verduras', 24000, 10500, '🥕', 'BUR005', true, 12, 5, NOW() - INTERVAL '6 months'),

-- Acompañantes
('66666666-6666-6666-6666-666666666711', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555512', 'Papas Francesas', 'Papas fritas clásicas', 12000, 5200, '🍟', 'ACP001', true, 8, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666712', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555512', 'Aros de Cebolla', 'Aros de cebolla empanizados', 14000, 6200, '🧅', 'ACP002', true, 10, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666713', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555512', 'Nuggets de Pollo', '8 piezas de nuggets crujientes', 16000, 7200, '🍗', 'ACP003', true, 10, 3, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666714', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555512', 'Ensalada César', 'Lechuga romana, crutones, parmesano', 18000, 8500, '🥗', 'ACP004', true, 8, 4, NOW() - INTERVAL '6 months'),

-- Bebidas
('66666666-6666-6666-6666-666666666721', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555513', 'Coca Cola', 'Gaseosa 350ml', 8000, 3200, '🥤', 'BEB001', true, 2, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666722', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555513', 'Jugo de Naranja', 'Jugo natural 300ml', 10000, 4200, '🍊', 'BEB002', true, 3, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666723', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555513', 'Malteada de Vainilla', 'Malteada cremosa con helado', 15000, 6800, '🥤', 'BEB003', true, 5, 3, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666724', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555513', 'Agua Mineral', 'Agua con gas 350ml', 6000, 2500, '💧', 'BEB004', true, 1, 4, NOW() - INTERVAL '6 months'),

-- Postres
('66666666-6666-6666-6666-666666666731', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555514', 'Helado Sundae', 'Helado con salsa de chocolate y cereza', 12000, 5500, '🍨', 'POS001', true, 5, 1, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666732', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555514', 'Brownie con Helado', 'Brownie caliente con helado de vainilla', 14000, 6800, '🍰', 'POS002', true, 8, 2, NOW() - INTERVAL '6 months'),
('66666666-6666-6666-6666-666666666733', '33333333-3333-3333-3333-333333333332', '55555555-5555-5555-5555-555555555514', 'Apple Pie', 'Tarta de manzana casera', 11000, 5200, '🥧', 'POS003', true, 5, 3, NOW() - INTERVAL '6 months');

-- Sushi Zen
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, is_available, preparation_time, sort_order, created_at) VALUES 
-- Sushi Rolls
('66666666-6666-6666-6666-666666666801', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555521', 'California Roll', 'Cangrejo, aguacate, pepino, masago', 28000, 12500, '🍣', 'SUS001', true, 15, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666802', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555521', 'Philadelphia Roll', 'Salmón, queso crema, aguacate', 32000, 14800, '🍣', 'SUS002', true, 15, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666803', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555521', 'Spicy Tuna Roll', 'Atún picante, aguacate, tempura', 30000, 13800, '🍣', 'SUS003', true, 15, 3, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666804', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555521', 'Dragon Roll', 'Anguila, aguacate, pepino, salsa especial', 38000, 17200, '🍣', 'SUS004', true, 20, 4, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666805', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555521', 'Rainbow Roll', 'Varios pescados, aguacate, pepino', 42000, 19500, '🍣', 'SUS005', true, 25, 5, NOW() - INTERVAL '7 months'),

-- Sashimi
('66666666-6666-6666-6666-666666666811', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555522', 'Sashimi de Salmón', '8 piezas de salmón fresco', 35000, 16200, '🐟', 'SAS001', true, 10, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666812', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555522', 'Sashimi de Atún', '8 piezas de atún rojo', 38000, 17800, '🐟', 'SAS002', true, 10, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666813', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555522', 'Sashimi Mixto', '12 piezas variadas de pescado', 45000, 20800, '🐟', 'SAS003', true, 12, 3, NOW() - INTERVAL '7 months'),

-- Tempura
('66666666-6666-6666-6666-666666666821', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555523', 'Tempura de Camarón', '6 piezas de camarón rebozado', 32000, 14500, '🍤', 'TEM001', true, 12, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666822', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555523', 'Tempura de Vegetales', 'Variedad de vegetales rebozados', 26000, 11800, '🥕', 'TEM002', true, 10, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666823', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555523', 'Tempura Mixta', 'Camarón y vegetales rebozados', 35000, 16200, '🍤', 'TEM003', true, 15, 3, NOW() - INTERVAL '7 months'),

-- Bebidas
('66666666-6666-6666-6666-666666666831', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555524', 'Té Verde', 'Té verde japonés tradicional', 8000, 3200, '🍵', 'BEB101', true, 3, 1, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666832', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555524', 'Sake Premium', 'Sake japonés de calidad (120ml)', 25000, 11200, '🍶', 'BEB102', true, 2, 2, NOW() - INTERVAL '7 months'),
('66666666-6666-6666-6666-666666666833', '33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555524', 'Ramune', 'Refresco japonés de limón', 12000, 5200, '🥤', 'BEB103', true, 2, 3, NOW() - INTERVAL '7 months');

-- Café Central
INSERT INTO restaurant.products (id, client_id, category_id, name, description, price, cost, emoji, sku, is_available, preparation_time, sort_order, created_at) VALUES 
-- Cafés
('66666666-6666-6666-6666-666666666901', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555531', 'Espresso', 'Café solo tradicional', 4500, 1800, '☕', 'CAF001', true, 3, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666902', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555531', 'Americano', 'Café largo con agua caliente', 5500, 2200, '☕', 'CAF002', true, 4, 2, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666903', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555531', 'Cappuccino', 'Café con leche espumada', 7500, 3200, '☕', 'CAF003', true, 6, 3, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666904', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555531', 'Latte', 'Café con mucha leche vaporizada', 8000, 3500, '☕', 'CAF004', true, 6, 4, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666905', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555531', 'Mocaccino', 'Café con chocolate y leche espumada', 9000, 4200, '☕', 'CAF005', true, 7, 5, NOW() - INTERVAL '5 months'),

-- Desayunos
('66666666-6666-6666-6666-666666666911', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555532', 'Tostadas Francesas', 'Pan brioche con canela y miel', 12000, 5500, '🍞', 'DES001', true, 10, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666912', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555532', 'Huevos Benedict', 'Huevos pochados con salsa holandesa', 16000, 7800, '🥚', 'DES002', true, 12, 2, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666913', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555532', 'Pancakes', 'Tortitas americanas con miel y mantequilla', 14000, 6200, '🥞', 'DES003', true, 15, 3, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666914', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555532', 'Avocado Toast', 'Pan integral con aguacate y huevo', 15000, 6800, '🥑', 'DES004', true, 8, 4, NOW() - INTERVAL '5 months'),

-- Repostería
('66666666-6666-6666-6666-666666666921', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555533', 'Cheesecake', 'Tarta de queso con frutos rojos', 11000, 5200, '🍰', 'REP001', true, 5, 1, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666922', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555533', 'Croissant de Almendra', 'Croissant relleno de crema de almendras', 8000, 3800, '🥐', 'REP002', true, 5, 2, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666923', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555533', 'Muffin de Arándanos', 'Muffin casero con arándanos frescos', 6500, 3200, '🧁', 'REP003', true, 5, 3, NOW() - INTERVAL '5 months'),
('66666666-6666-6666-6666-666666666924', '33333333-3333-3333-3333-333333333334', '55555555-5555-5555-5555-555555555533', 'Galletas Artesanales', 'Mix de 4 galletas caseras', 7500, 3500, '🍪', 'REP004', true, 3, 4, NOW() - INTERVAL '5 months');

-- =====================================================
-- MESAS PARA LOS RESTAURANTES
-- =====================================================
-- La Pergola Italiana (20 mesas)
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, is_active, created_at) VALUES 
('77777777-7777-7777-7777-777777777701', '33333333-3333-3333-3333-333333333331', '1', 2, 'available', 1.2, 1.5, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777702', '33333333-3333-3333-3333-333333333331', '2', 2, 'available', 3.8, 1.5, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777703', '33333333-3333-3333-3333-333333333331', '3', 4, 'available', 6.5, 1.5, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777704', '33333333-3333-3333-3333-333333333331', '4', 4, 'occupied', 9.2, 1.5, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777705', '33333333-3333-3333-3333-333333333331', '5', 2, 'available', 11.8, 1.5, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777706', '33333333-3333-3333-3333-333333333331', '6', 6, 'available', 1.2, 4.2, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777707', '33333333-3333-3333-3333-333333333331', '7', 4, 'available', 4.5, 4.2, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777708', '33333333-3333-3333-3333-333333333331', '8', 4, 'available', 7.8, 4.2, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777709', '33333333-3333-3333-3333-333333333331', '9', 2, 'available', 11.1, 4.2, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777710', '33333333-3333-3333-3333-333333333331', '10', 8, 'available', 1.2, 7.0, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777711', '33333333-3333-3333-3333-333333333331', '11', 2, 'available', 5.5, 7.0, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777712', '33333333-3333-3333-3333-333333333331', '12', 2, 'available', 8.0, 7.0, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777713', '33333333-3333-3333-3333-333333333331', '13', 4, 'available', 10.5, 7.0, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777714', '33333333-3333-3333-3333-333333333331', '14', 2, 'occupied', 1.2, 9.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777715', '33333333-3333-3333-3333-333333333331', '15', 2, 'available', 3.8, 9.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777716', '33333333-3333-3333-3333-333333333331', '16', 4, 'available', 6.5, 9.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777717', '33333333-3333-3333-3333-333333333331', '17', 4, 'available', 9.2, 9.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777718', '33333333-3333-3333-3333-333333333331', '18', 2, 'available', 11.8, 9.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777719', '33333333-3333-3333-3333-333333333331', '19', 6, 'available', 2.5, 12.5, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777720', '33333333-3333-3333-3333-333333333331', '20', 6, 'available', 8.5, 12.5, true, NOW() - INTERVAL '7 months');

-- Burger Palace (12 mesas)
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, is_active, created_at) VALUES 
('77777777-7777-7777-7777-777777777801', '33333333-3333-3333-3333-333333333332', '1', 2, 'available', 2.0, 2.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777802', '33333333-3333-3333-3333-333333333332', '2', 2, 'occupied', 5.0, 2.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777803', '33333333-3333-3333-3333-333333333332', '3', 4, 'available', 8.0, 2.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777804', '33333333-3333-3333-3333-333333333332', '4', 4, 'available', 11.0, 2.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777805', '33333333-3333-3333-3333-333333333332', '5', 2, 'available', 2.0, 5.5, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777806', '33333333-3333-3333-3333-333333333332', '6', 2, 'available', 5.0, 5.5, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777807', '33333333-3333-3333-3333-333333333332', '7', 4, 'available', 8.0, 5.5, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777808', '33333333-3333-3333-3333-333333333332', '8', 4, 'available', 11.0, 5.5, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777809', '33333333-3333-3333-3333-333333333332', '9', 6, 'available', 2.0, 9.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777810', '33333333-3333-3333-3333-333333333332', '10', 6, 'available', 6.5, 9.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777811', '33333333-3333-3333-3333-333333333332', '11', 2, 'available', 11.0, 9.0, true, NOW() - INTERVAL '6 months'),
('77777777-7777-7777-7777-777777777812', '33333333-3333-3333-3333-333333333332', '12', 8, 'available', 6.5, 12.0, true, NOW() - INTERVAL '6 months');

-- Sushi Zen (15 mesas)
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, is_active, created_at) VALUES 
('77777777-7777-7777-7777-777777777901', '33333333-3333-3333-3333-333333333333', '1', 2, 'available', 1.5, 1.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777902', '33333333-3333-3333-3333-333333333333', '2', 2, 'available', 4.2, 1.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777903', '33333333-3333-3333-3333-333333333333', '3', 2, 'occupied', 6.9, 1.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777904', '33333333-3333-3333-3333-333333333333', '4', 4, 'available', 9.6, 1.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777905', '33333333-3333-3333-3333-333333333333', '5', 4, 'available', 12.3, 1.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777906', '33333333-3333-3333-3333-333333333333', '6', 2, 'available', 1.5, 4.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777907', '33333333-3333-3333-3333-333333333333', '7', 2, 'available', 4.2, 4.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777908', '33333333-3333-3333-3333-333333333333', '8', 6, 'available', 7.5, 4.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777909', '33333333-3333-3333-3333-333333333333', '9', 4, 'available', 11.1, 4.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777910', '33333333-3333-3333-3333-333333333333', '10', 2, 'available', 1.5, 7.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777911', '33333333-3333-3333-3333-333333333333', '11', 2, 'available', 4.2, 7.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777912', '33333333-3333-3333-3333-333333333333', '12', 4, 'available', 6.9, 7.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777913', '33333333-3333-3333-3333-333333333333', '13', 4, 'available', 9.6, 7.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777914', '33333333-3333-3333-3333-333333333333', '14', 6, 'available', 12.3, 7.8, true, NOW() - INTERVAL '7 months'),
('77777777-7777-7777-7777-777777777915', '33333333-3333-3333-3333-333333333333', '15', 8, 'available', 6.9, 11.0, true, NOW() - INTERVAL '7 months');

-- Café Central (8 mesas)
INSERT INTO restaurant.tables (id, client_id, table_number, capacity, status, position_x, position_y, is_active, created_at) VALUES 
('77777777-7777-7777-7777-777777778001', '33333333-3333-3333-3333-333333333334', '1', 2, 'available', 3.0, 3.0, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778002', '33333333-3333-3333-3333-333333333334', '2', 2, 'occupied', 6.0, 3.0, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778003', '33333333-3333-3333-3333-333333333334', '3', 4, 'available', 9.0, 3.0, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778004', '33333333-3333-3333-3333-333333333334', '4', 4, 'available', 3.0, 6.5, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778005', '33333333-3333-3333-3333-333333333334', '5', 2, 'available', 6.0, 6.5, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778006', '33333333-3333-3333-3333-333333333334', '6', 2, 'available', 9.0, 6.5, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778007', '33333333-3333-3333-3333-333333333334', '7', 6, 'available', 3.0, 10.0, true, NOW() - INTERVAL '5 months'),
('77777777-7777-7777-7777-777777778008', '33333333-3333-3333-3333-333333333334', '8', 6, 'available', 7.5, 10.0, true, NOW() - INTERVAL '5 months');

-- =====================================================
-- ÓRDENES Y DATOS TRANSACCIONALES (ALGUNOS EJEMPLOS)
-- =====================================================
-- Crear algunas órdenes de ejemplo para La Pergola Italiana
INSERT INTO restaurant.orders (id, client_id, order_number, table_id, status, order_type, subtotal, tax_amount, total_amount, payment_method, payment_status, created_at, updated_at) VALUES 
('88888888-8888-8888-8888-888888888801', '33333333-3333-3333-3333-333333333331', '0001', '77777777-7777-7777-7777-777777777704', 'paid', 'dine_in', 95000, 18050, 113050, 'card', 'paid', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour'),
('88888888-8888-8888-8888-888888888802', '33333333-3333-3333-3333-333333333331', '0002', '77777777-7777-7777-7777-777777777714', 'preparing', 'dine_in', 62000, 11780, 73780, null, 'pending', NOW() - INTERVAL '45 minutes', NOW() - INTERVAL '40 minutes'),
('88888888-8888-8888-8888-888888888803', '33333333-3333-3333-3333-333333333331', '0003', null, 'paid', 'takeaway', 28000, 5320, 33320, 'cash', 'paid', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '2 hours'),
('88888888-8888-8888-8888-888888888804', '33333333-3333-3333-3333-333333333331', '0004', '77777777-7777-7777-7777-777777777708', 'ready', 'dine_in', 145000, 27550, 172550, null, 'pending', NOW() - INTERVAL '30 minutes', NOW() - INTERVAL '15 minutes');

-- Items para la orden 0001 (pagada)
INSERT INTO restaurant.order_items (id, client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, created_at) VALUES 
('99999999-9999-9999-9999-999999999901', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888801', '66666666-6666-6666-6666-666666666611', 1, 35000, 16200, 35000, NOW() - INTERVAL '2 hours'),
('99999999-9999-9999-9999-999999999902', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888801', '66666666-6666-6666-6666-666666666622', 1, 32000, 14200, 32000, NOW() - INTERVAL '2 hours'),
('99999999-9999-9999-9999-999999999903', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888801', '66666666-6666-6666-6666-666666666651', 2, 22000, 9800, 44000, NOW() - INTERVAL '2 hours');

-- Items para la orden 0002 (preparando)  
INSERT INTO restaurant.order_items (id, client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, created_at) VALUES 
('99999999-9999-9999-9999-999999999911', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888802', '66666666-6666-6666-6666-666666666601', 2, 18500, 8200, 37000, NOW() - INTERVAL '45 minutes'),
('99999999-9999-9999-9999-999999999912', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888802', '66666666-6666-6666-6666-666666666621', 1, 25000, 11250, 25000, NOW() - INTERVAL '45 minutes');

-- Items para la orden 0003 (para llevar, pagada)
INSERT INTO restaurant.order_items (id, client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, created_at) VALUES 
('99999999-9999-9999-9999-999999999921', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888803', '66666666-6666-6666-6666-666666666621', 1, 28000, 12500, 28000, NOW() - INTERVAL '3 hours');

-- Items para la orden 0004 (lista para servir)
INSERT INTO restaurant.order_items (id, client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, created_at) VALUES 
('99999999-9999-9999-9999-999999999931', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888804', '66666666-6666-6666-6666-666666666631', 1, 58000, 26500, 58000, NOW() - INTERVAL '30 minutes'),
('99666666-6666-6666-6666-666666666932', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888804', '66666666-6666-6666-6666-666666666633', 1, 42000, 19200, 42000, NOW() - INTERVAL '30 minutes'),
('99999999-9999-9999-9999-999999999933', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888804', '66666666-6666-6666-6666-666666666641', 1, 16000, 7200, 16000, NOW() - INTERVAL '30 minutes'),
('99999999-9999-9999-9999-999999999934', '33333333-3333-3333-3333-333333333331', '88888888-8888-8888-8888-888888888804', '66666666-6666-6666-6666-666666666652', 2, 18000, 8200, 36000, NOW() - INTERVAL '30 minutes');

-- Algunas órdenes para Burger Palace
INSERT INTO restaurant.orders (id, client_id, order_number, table_id, status, order_type, subtotal, tax_amount, total_amount, payment_method, payment_status, created_at, updated_at) VALUES 
('88888888-8888-8888-8888-888888888901', '33333333-3333-3333-3333-333333333332', '0001', '77777777-7777-7777-7777-777777777802', 'paid', 'dine_in', 52000, 9880, 61880, 'cash', 'paid', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '30 minutes'),
('88888888-8888-8888-8888-888888888902', '33333333-3333-3333-3333-333333333332', '0002', null, 'paid', 'takeaway', 28000, 5320, 33320, 'card', 'paid', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '3.5 hours');

-- Items para Burger Palace
INSERT INTO restaurant.order_items (id, client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, created_at) VALUES 
('99999999-9999-9999-9999-999999990001', '33333333-3333-3333-3333-333333333332', '88888888-8888-8888-8888-888888888901', '66666666-6666-6666-6666-666666666703', 1, 28000, 12800, 28000, NOW() - INTERVAL '1 hour'),
('99999999-9999-9999-9999-999999990002', '33333333-3333-3333-3333-333333333332', '88888888-8888-8888-8888-888888888901', '66666666-6666-6666-6666-666666666711', 1, 12000, 5200, 12000, NOW() - INTERVAL '1 hour'),
('99999999-9999-9999-9999-999999990003', '33333333-3333-3333-3333-333333333332', '88888888-8888-8888-8888-888888888901', '66666666-6666-6666-6666-666666666721', 1, 8000, 3200, 8000, NOW() - INTERVAL '1 hour'),
('99999999-9999-9999-9999-999999990004', '33333333-3333-3333-3333-333333333332', '88888888-8888-8888-8888-888888888901', '66666666-6666-6666-6666-666666666731', 1, 12000, 5500, 12000, NOW() - INTERVAL '1 hour');

-- =====================================================
-- INGREDIENTES Y COSTOS (ALGUNOS EJEMPLOS)
-- =====================================================
-- Ingredientes para La Pergola Italiana
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier, is_active, created_at) VALUES 
('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Tomate San Marzano', 'kg', 25.5, 10.0, 8500, 'Importadora Italia SAS', true, NOW() - INTERVAL '7 months'),
('aaaaaaa2-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Mozzarella de Búfala', 'kg', 8.2, 5.0, 18500, 'Lácteos del Valle', true, NOW() - INTERVAL '7 months'),
('aaaaaaa3-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Prosciutto di Parma', 'kg', 3.8, 2.0, 42000, 'Importadora Italia SAS', true, NOW() - INTERVAL '7 months'),
('aaaaaaa4-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Pasta Fresca (Spaghetti)', 'kg', 15.0, 8.0, 12000, 'Pastas Artesanales', true, NOW() - INTERVAL '7 months'),
('aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Parmigiano Reggiano', 'kg', 6.5, 3.0, 28000, 'Importadora Italia SAS', true, NOW() - INTERVAL '7 months'),
('aaaaaaa6-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Aceite de Oliva Extra Virgen', 'litro', 12.0, 5.0, 25000, 'Aceites Premium', true, NOW() - INTERVAL '7 months'),
('aaaaaaa7-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333331', 'Albahaca Fresca', 'kg', 2.3, 1.0, 15000, 'Hierbas del Campo', true, NOW() - INTERVAL '7 months');

-- Ingredientes para Burger Palace
INSERT INTO restaurant.ingredients (id, client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier, is_active, created_at) VALUES 
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Carne de Res Molida', 'kg', 18.5, 12.0, 16500, 'Frigorífico Central', true, NOW() - INTERVAL '6 months'),
('bbbbbbbc-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Pan para Hamburguesa', 'unidad', 85, 50, 2200, 'Panadería Moderna', true, NOW() - INTERVAL '6 months'),
('bbbbbbbd-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Queso Cheddar', 'kg', 4.2, 3.0, 22000, 'Lácteos del Valle', true, NOW() - INTERVAL '6 months'),
('bbbbbbbe-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Tocino', 'kg', 6.8, 3.0, 18500, 'Frigorífico Central', true, NOW() - INTERVAL '6 months'),
('bbbbbbef-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Papa para Fritar', 'kg', 28.5, 15.0, 3200, 'Distribuidora Campesina', true, NOW() - INTERVAL '6 months'),
('bbbbbbfg-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Lechuga Iceberg', 'unidad', 15, 8, 4500, 'Verduras Frescas', true, NOW() - INTERVAL '6 months'),
('bbbbbbgh-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333332', 'Tomate', 'kg', 12.3, 8.0, 5200, 'Verduras Frescas', true, NOW() - INTERVAL '6 months');

-- =====================================================
-- ACTUALIZAR ALGUNAS ESTADÍSTICAS
-- =====================================================
-- Actualizar el estado de algunas mesas como ocupadas por las órdenes activas
UPDATE restaurant.tables SET status = 'occupied' WHERE id IN (
    '77777777-7777-7777-7777-777777777714', 
    '77777777-7777-7777-7777-777777777802'
);

-- =====================================================
-- AUDITORÍA DE EJEMPLO
-- =====================================================
INSERT INTO system.audit_log (client_id, user_id, user_type, action, table_name, record_id, new_values, ip_address, created_at) VALUES 
('33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 'admin', 'CREATE_ORDER', 'restaurant.orders', '88888888-8888-8888-8888-888888888802', '{"order_number": "0002", "total_amount": 73780}', '192.168.1.100', NOW() - INTERVAL '45 minutes'),
('33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444451', 'admin', 'CREATE_ORDER', 'restaurant.orders', '88888888-8888-8888-8888-888888888901', '{"order_number": "0001", "total_amount": 61880}', '192.168.1.101', NOW() - INTERVAL '1 hour');