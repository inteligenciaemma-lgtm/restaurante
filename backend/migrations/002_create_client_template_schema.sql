-- ==========================================
-- MIGRACIÓN 002: CREAR TEMPLATE SCHEMA PARA CLIENTES
-- Fecha: 2025-09-01
-- Descripción: Crear esquema template para datos de clientes
-- ==========================================

-- Crear schema template para clientes
CREATE SCHEMA IF NOT EXISTS client_template;

-- ==========================================
-- TABLA TEMPLATE: categories
-- ==========================================
CREATE TABLE client_template.categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#6366f1',
    icon VARCHAR(50) DEFAULT 'folder',
    parent_id INTEGER REFERENCES client_template.categories(id),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_template_categories_parent ON client_template.categories(parent_id);
CREATE INDEX idx_template_categories_active ON client_template.categories(is_active, sort_order);

-- ==========================================
-- TABLA TEMPLATE: products
-- ==========================================
CREATE TABLE client_template.products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    sku VARCHAR(100) UNIQUE,
    barcode VARCHAR(100),
    
    -- Precios
    cost_price DECIMAL(10,2) DEFAULT 0.00,
    sale_price DECIMAL(10,2) NOT NULL,
    
    -- Inventario
    stock_quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 0,
    max_stock_level INTEGER DEFAULT 1000,
    unit_type VARCHAR(50) DEFAULT 'unit', -- unit, kg, liter, etc.
    
    -- Categorización
    category_id INTEGER REFERENCES client_template.categories(id),
    tags JSONB DEFAULT '[]'::jsonb,
    
    -- Configuración
    is_active BOOLEAN DEFAULT true,
    track_stock BOOLEAN DEFAULT true,
    allow_negative_stock BOOLEAN DEFAULT false,
    
    -- Metadatos
    image_url VARCHAR(500),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_template_products_active ON client_template.products(is_active, name);
CREATE INDEX idx_template_products_category ON client_template.products(category_id);
CREATE INDEX idx_template_products_sku ON client_template.products(sku);
CREATE INDEX idx_template_products_stock ON client_template.products(stock_quantity, min_stock_level);

-- ==========================================
-- TABLA TEMPLATE: customers
-- ==========================================
CREATE TABLE client_template.customers (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    
    -- Información adicional
    birth_date DATE,
    gender VARCHAR(10),
    
    -- CRM
    customer_type VARCHAR(50) DEFAULT 'regular',
    loyalty_points INTEGER DEFAULT 0,
    total_spent DECIMAL(10,2) DEFAULT 0.00,
    total_orders INTEGER DEFAULT 0,
    average_order_value DECIMAL(10,2) DEFAULT 0.00,
    
    -- Preferencias
    notes TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    preferences JSONB DEFAULT '{}'::jsonb,
    
    -- Estado
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_customer_type CHECK (customer_type IN ('regular', 'vip', 'wholesale', 'employee'))
);

CREATE INDEX idx_template_customers_email ON client_template.customers(email);
CREATE INDEX idx_template_customers_phone ON client_template.customers(phone);
CREATE INDEX idx_template_customers_type ON client_template.customers(customer_type);
CREATE INDEX idx_template_customers_active ON client_template.customers(is_active);

-- ==========================================
-- TABLA TEMPLATE: tables
-- ==========================================
CREATE TABLE client_template.tables (
    id SERIAL PRIMARY KEY,
    table_number VARCHAR(20) NOT NULL,
    table_name VARCHAR(100),
    capacity INTEGER DEFAULT 4,
    area VARCHAR(100) DEFAULT 'main',
    
    -- Posición (para layouts visuales)
    position_x INTEGER DEFAULT 0,
    position_y INTEGER DEFAULT 0,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'available',
    current_order_id INTEGER,
    
    -- Configuración
    qr_code TEXT,
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_table_status CHECK (status IN ('available', 'occupied', 'reserved', 'maintenance', 'inactive'))
);

CREATE INDEX idx_template_tables_status ON client_template.tables(status);
CREATE INDEX idx_template_tables_area ON client_template.tables(area);
CREATE INDEX idx_template_tables_active ON client_template.tables(is_active);

-- ==========================================
-- TABLA TEMPLATE: orders
-- ==========================================
CREATE TABLE client_template.orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    table_id INTEGER REFERENCES client_template.tables(id),
    customer_id INTEGER REFERENCES client_template.customers(id),
    
    -- Totales
    subtotal DECIMAL(10,2) DEFAULT 0.00,
    tax_percent DECIMAL(5,2) DEFAULT 0.00,
    tax_amount DECIMAL(10,2) DEFAULT 0.00,
    discount_percent DECIMAL(5,2) DEFAULT 0.00,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) NOT NULL,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'pending',
    payment_method VARCHAR(50),
    payment_status VARCHAR(20) DEFAULT 'pending',
    
    -- Tiempos
    ordered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    prepared_at TIMESTAMP,
    served_at TIMESTAMP,
    completed_at TIMESTAMP,
    
    -- Metadatos
    notes TEXT,
    server_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_order_status CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled')),
    CONSTRAINT valid_payment_status CHECK (payment_status IN ('pending', 'paid', 'partial', 'refunded', 'failed'))
);

CREATE INDEX idx_template_orders_status ON client_template.orders(status, created_at);
CREATE INDEX idx_template_orders_table ON client_template.orders(table_id);
CREATE INDEX idx_template_orders_customer ON client_template.orders(customer_id);
CREATE INDEX idx_template_orders_date ON client_template.orders(created_at);
CREATE INDEX idx_template_orders_payment ON client_template.orders(payment_status);

-- ==========================================
-- TABLA TEMPLATE: order_items
-- ==========================================
CREATE TABLE client_template.order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES client_template.orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES client_template.products(id),
    
    -- Cantidades y precios
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    
    -- Personalización
    modifications JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    
    -- Estado del item
    status VARCHAR(20) DEFAULT 'pending',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_item_status CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 'served', 'cancelled'))
);

CREATE INDEX idx_template_order_items_order ON client_template.order_items(order_id);
CREATE INDEX idx_template_order_items_product ON client_template.order_items(product_id);
CREATE INDEX idx_template_order_items_status ON client_template.order_items(status);

-- ==========================================
-- TABLA TEMPLATE: inventory_movements
-- ==========================================
CREATE TABLE client_template.inventory_movements (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES client_template.products(id),
    
    -- Movimiento
    movement_type VARCHAR(20) NOT NULL,
    quantity INTEGER NOT NULL,
    previous_stock INTEGER NOT NULL DEFAULT 0,
    new_stock INTEGER NOT NULL DEFAULT 0,
    
    -- Contexto
    reference_type VARCHAR(50), -- 'order', 'adjustment', 'purchase', 'waste', 'return'
    reference_id INTEGER,
    
    -- Metadatos
    cost_per_unit DECIMAL(10,2) DEFAULT 0.00,
    total_cost DECIMAL(10,2) DEFAULT 0.00,
    notes TEXT,
    user_name VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_movement_type CHECK (movement_type IN ('in', 'out', 'adjustment')),
    CONSTRAINT valid_reference_type CHECK (reference_type IN ('order', 'adjustment', 'purchase', 'waste', 'return', 'transfer'))
);

CREATE INDEX idx_template_inventory_product ON client_template.inventory_movements(product_id, created_at);
CREATE INDEX idx_template_inventory_type ON client_template.inventory_movements(movement_type);
CREATE INDEX idx_template_inventory_reference ON client_template.inventory_movements(reference_type, reference_id);

-- ==========================================
-- TABLA TEMPLATE: cash_movements
-- ==========================================
CREATE TABLE client_template.cash_movements (
    id SERIAL PRIMARY KEY,
    
    -- Movimiento
    movement_type VARCHAR(20) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    
    -- Contexto
    reference_type VARCHAR(50), -- 'sale', 'expense', 'adjustment', 'opening', 'closing'
    reference_id INTEGER,
    payment_method VARCHAR(50) DEFAULT 'cash',
    
    -- Metadatos
    description TEXT,
    category VARCHAR(100),
    user_name VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_cash_movement CHECK (movement_type IN ('in', 'out')),
    CONSTRAINT valid_cash_reference CHECK (reference_type IN ('sale', 'expense', 'adjustment', 'opening', 'closing', 'tip')),
    CONSTRAINT valid_payment_method CHECK (payment_method IN ('cash', 'card', 'transfer', 'check', 'other'))
);

CREATE INDEX idx_template_cash_type ON client_template.cash_movements(movement_type, created_at);
CREATE INDEX idx_template_cash_method ON client_template.cash_movements(payment_method);
CREATE INDEX idx_template_cash_reference ON client_template.cash_movements(reference_type, reference_id);

-- ==========================================
-- TABLA TEMPLATE: reports_cache
-- ==========================================
CREATE TABLE client_template.reports_cache (
    id SERIAL PRIMARY KEY,
    report_type VARCHAR(100) NOT NULL,
    report_key VARCHAR(255) NOT NULL,
    data JSONB NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(report_type, report_key)
);

CREATE INDEX idx_template_reports_cache_type ON client_template.reports_cache(report_type);
CREATE INDEX idx_template_reports_cache_expires ON client_template.reports_cache(expires_at);

-- ==========================================
-- FUNCIONES PARA CREAR SCHEMAS DE CLIENTE
-- ==========================================

-- Función para crear schema completo de cliente
CREATE OR REPLACE FUNCTION create_client_schema(
    p_client_id INTEGER,
    p_modules TEXT[] DEFAULT ARRAY['dashboard', 'pos', 'caja', 'inventario']
) RETURNS BOOLEAN AS $$
DECLARE
    schema_name TEXT := 'client_' || p_client_id;
    module TEXT;
    table_sql TEXT;
BEGIN
    -- Verificar que el cliente existe
    IF NOT EXISTS (SELECT 1 FROM platform.clients WHERE id = p_client_id) THEN
        RAISE EXCEPTION 'Cliente % no existe', p_client_id;
    END IF;
    
    -- Crear schema
    EXECUTE format('CREATE SCHEMA IF NOT EXISTS %I', schema_name);
    
    -- Crear tablas base (siempre necesarias)
    EXECUTE format('CREATE TABLE %I.categories (LIKE client_template.categories INCLUDING ALL)', schema_name);
    EXECUTE format('CREATE TABLE %I.products (LIKE client_template.products INCLUDING ALL)', schema_name);
    
    -- Recrear referencias después de copiar
    EXECUTE format('ALTER TABLE %I.products ADD CONSTRAINT fk_products_category 
                    FOREIGN KEY (category_id) REFERENCES %I.categories(id)', schema_name, schema_name);
    
    -- Crear tablas según módulos activos
    FOREACH module IN ARRAY p_modules LOOP
        CASE module
            WHEN 'pos', 'mesas' THEN
                -- Crear tablas para POS y Mesas
                EXECUTE format('CREATE TABLE %I.tables (LIKE client_template.tables INCLUDING ALL)', schema_name);
                EXECUTE format('CREATE TABLE %I.orders (LIKE client_template.orders INCLUDING ALL)', schema_name);
                EXECUTE format('CREATE TABLE %I.order_items (LIKE client_template.order_items INCLUDING ALL)', schema_name);
                
                -- Recrear referencias
                EXECUTE format('ALTER TABLE %I.orders ADD CONSTRAINT fk_orders_table 
                                FOREIGN KEY (table_id) REFERENCES %I.tables(id)', schema_name, schema_name);
                EXECUTE format('ALTER TABLE %I.order_items ADD CONSTRAINT fk_order_items_order 
                                FOREIGN KEY (order_id) REFERENCES %I.orders(id) ON DELETE CASCADE', schema_name, schema_name);
                EXECUTE format('ALTER TABLE %I.order_items ADD CONSTRAINT fk_order_items_product 
                                FOREIGN KEY (product_id) REFERENCES %I.products(id)', schema_name, schema_name);
                
            WHEN 'caja' THEN  
                EXECUTE format('CREATE TABLE %I.cash_movements (LIKE client_template.cash_movements INCLUDING ALL)', schema_name);
                
            WHEN 'inventario' THEN
                EXECUTE format('CREATE TABLE %I.inventory_movements (LIKE client_template.inventory_movements INCLUDING ALL)', schema_name);
                
                -- Recrear referencias
                EXECUTE format('ALTER TABLE %I.inventory_movements ADD CONSTRAINT fk_inventory_product 
                                FOREIGN KEY (product_id) REFERENCES %I.products(id)', schema_name, schema_name);
                
            WHEN 'crm' THEN
                EXECUTE format('CREATE TABLE %I.customers (LIKE client_template.customers INCLUDING ALL)', schema_name);
                
                -- Si ya existen orders, agregar referencia a customers
                IF EXISTS (SELECT 1 FROM information_schema.tables 
                          WHERE table_schema = schema_name AND table_name = 'orders') THEN
                    EXECUTE format('ALTER TABLE %I.orders ADD CONSTRAINT fk_orders_customer 
                                    FOREIGN KEY (customer_id) REFERENCES %I.customers(id)', schema_name, schema_name);
                END IF;
                
            WHEN 'reportes' THEN
                EXECUTE format('CREATE TABLE %I.reports_cache (LIKE client_template.reports_cache INCLUDING ALL)', schema_name);
                
            ELSE
                -- Módulo no reconocido, continuar
                CONTINUE;
        END CASE;
    END LOOP;
    
    -- Insertar categorías por defecto
    EXECUTE format('INSERT INTO %I.categories (name, description, color, icon) VALUES 
                    (''General'', ''Categoría general'', ''#6366f1'', ''folder''),
                    (''Bebidas'', ''Bebidas y refrescos'', ''#3b82f6'', ''coffee''),
                    (''Comidas'', ''Platos principales'', ''#ef4444'', ''utensils''),
                    (''Postres'', ''Postres y dulces'', ''#f59e0b'', ''cake'')', schema_name);
    
    -- Log de auditoría
    PERFORM log_audit(
        p_client_id, 
        NULL, 
        'CREATE', 
        'client_schema', 
        p_client_id,
        NULL,
        jsonb_build_object('schema', schema_name, 'modules', p_modules)
    );
    
    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error creando schema para cliente %: %', p_client_id, SQLERRM;
        RETURN false;
END;
$$ LANGUAGE plpgsql;

-- Función para eliminar/archivar schema de cliente
CREATE OR REPLACE FUNCTION archive_client_schema(p_client_id INTEGER) RETURNS BOOLEAN AS $$
DECLARE
    schema_name TEXT := 'client_' || p_client_id;
    archive_schema TEXT := 'archived_client_' || p_client_id || '_' || extract(epoch from now())::bigint;
BEGIN
    -- Verificar que el schema existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'client_' || p_client_id) THEN
        RAISE WARNING 'Schema client_% no existe', p_client_id;
        RETURN false;
    END IF;
    
    -- Renombrar schema en lugar de eliminar (por seguridad)
    EXECUTE format('ALTER SCHEMA %I RENAME TO %I', schema_name, archive_schema);
    
    -- Marcar cliente como cancelado
    UPDATE platform.clients 
    SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP 
    WHERE id = p_client_id;
    
    -- Log de auditoría
    PERFORM log_audit(
        p_client_id,
        NULL,
        'DELETE',
        'client_schema',
        p_client_id,
        jsonb_build_object('schema', schema_name),
        jsonb_build_object('archived_as', archive_schema)
    );
    
    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error archivando cliente %: %', p_client_id, SQLERRM;
        RETURN false;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- TRIGGERS PARA TEMPLATE
-- ==========================================

-- Trigger para updated_at
CREATE TRIGGER update_template_categories_updated_at 
    BEFORE UPDATE ON client_template.categories 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_template_products_updated_at 
    BEFORE UPDATE ON client_template.products 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_template_customers_updated_at 
    BEFORE UPDATE ON client_template.customers 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_template_tables_updated_at 
    BEFORE UPDATE ON client_template.tables 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_template_orders_updated_at 
    BEFORE UPDATE ON client_template.orders 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==========================================
-- VERIFICACIÓN DE MIGRACIÓN
-- ==========================================

-- Verificar que todas las tablas template se crearon correctamente
DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'client_template';
    
    IF table_count >= 8 THEN
        RAISE NOTICE '✅ Migración 002 completada correctamente. Tablas template creadas: %', table_count;
    ELSE
        RAISE EXCEPTION '❌ Error en migración 002. Solo % tablas template creadas', table_count;
    END IF;
END $$;