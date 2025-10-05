-- ==========================================
-- MIGRACIÓN 003: FUNCIÓN CREAR ESQUEMAS POR CLIENTE  
-- Fecha: 2025-09-01
-- Descripción: Sistema automático de esquemas multi-tenant estilo Siigo
-- ==========================================

-- Función principal para crear esquema completo de cliente
CREATE OR REPLACE FUNCTION create_client_schema(
    p_client_id INTEGER,
    p_selected_modules TEXT[] DEFAULT ARRAY['pos', 'caja', 'inventario']
) RETURNS JSONB AS $$
DECLARE
    schema_name TEXT;
    module_name TEXT;
    result JSONB := '{}';
    tables_created INTEGER := 0;
BEGIN
    -- Generar nombre del esquema
    schema_name := 'client_' || p_client_id;
    
    -- Crear el esquema
    EXECUTE 'CREATE SCHEMA IF NOT EXISTS ' || quote_ident(schema_name);
    
    -- Log inicial
    result := result || jsonb_build_object('schema_name', schema_name, 'client_id', p_client_id);
    
    -- ==========================================
    -- TABLAS CORE (SIEMPRE SE CREAN)
    -- ==========================================
    
    -- Usuarios del cliente
    EXECUTE format('
        CREATE TABLE IF NOT EXISTS %I.users (
            id SERIAL PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            full_name VARCHAR(255) NOT NULL,
            role VARCHAR(50) DEFAULT ''employee'',
            permissions JSONB DEFAULT ''{}''::jsonb,
            is_active BOOLEAN DEFAULT true,
            last_login TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            
            CONSTRAINT valid_role CHECK (role IN (''admin'', ''manager'', ''cashier'', ''waiter'', ''cook'', ''employee''))
        )
    ', schema_name);
    tables_created := tables_created + 1;
    
    -- Configuración del cliente
    EXECUTE format('
        CREATE TABLE IF NOT EXISTS %I.client_settings (
            id SERIAL PRIMARY KEY,
            key VARCHAR(100) UNIQUE NOT NULL,
            value JSONB NOT NULL,
            description TEXT,
            updated_by INTEGER REFERENCES %I.users(id),
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ', schema_name, schema_name);
    tables_created := tables_created + 1;
    
    -- Logs de auditoría del cliente
    EXECUTE format('
        CREATE TABLE IF NOT EXISTS %I.audit_logs (
            id BIGSERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES %I.users(id),
            action VARCHAR(100) NOT NULL,
            entity_type VARCHAR(50),
            entity_id INTEGER,
            old_values JSONB,
            new_values JSONB,
            ip_address INET,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ', schema_name, schema_name);
    tables_created := tables_created + 1;
    
    -- ==========================================
    -- MÓDULOS ESPECÍFICOS
    -- ==========================================
    
    -- Recorrer módulos seleccionados
    FOREACH module_name IN ARRAY p_selected_modules
    LOOP
        -- MÓDULO POS (PUNTO DE VENTA)
        IF module_name = 'pos' THEN
            
            -- Categorías
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.categories (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    description TEXT,
                    color VARCHAR(7) DEFAULT ''#4ECDC4'',
                    icon VARCHAR(50),
                    is_active BOOLEAN DEFAULT true,
                    created_by INTEGER REFERENCES %I.users(id),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name, schema_name);
            tables_created := tables_created + 1;
            
            -- Productos
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.products (
                    id SERIAL PRIMARY KEY,
                    category_id INTEGER REFERENCES %I.categories(id),
                    name VARCHAR(255) NOT NULL,
                    description TEXT,
                    price DECIMAL(10,2) NOT NULL DEFAULT 0,
                    cost DECIMAL(10,2) DEFAULT 0,
                    sku VARCHAR(100) UNIQUE,
                    barcode VARCHAR(100),
                    image_url VARCHAR(500),
                    stock_quantity INTEGER DEFAULT 0,
                    min_stock INTEGER DEFAULT 0,
                    max_stock INTEGER DEFAULT 1000,
                    is_active BOOLEAN DEFAULT true,
                    track_inventory BOOLEAN DEFAULT true,
                    created_by INTEGER REFERENCES %I.users(id),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name, schema_name, schema_name);
            tables_created := tables_created + 1;
            
            -- Mesas
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.tables (
                    id SERIAL PRIMARY KEY,
                    table_number VARCHAR(10) NOT NULL,
                    table_name VARCHAR(100),
                    capacity INTEGER DEFAULT 4,
                    location VARCHAR(100),
                    status VARCHAR(20) DEFAULT ''available'',
                    qr_code VARCHAR(500),
                    is_active BOOLEAN DEFAULT true,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    
                    CONSTRAINT valid_table_status CHECK (status IN (''available'', ''occupied'', ''reserved'', ''cleaning'', ''maintenance''))
                )
            ', schema_name);
            tables_created := tables_created + 1;
            
            -- Órdenes
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.orders (
                    id SERIAL PRIMARY KEY,
                    order_number VARCHAR(20) UNIQUE NOT NULL,
                    table_id INTEGER REFERENCES %I.tables(id),
                    customer_name VARCHAR(255),
                    customer_phone VARCHAR(50),
                    order_type VARCHAR(20) DEFAULT ''dine_in'',
                    status VARCHAR(20) DEFAULT ''pending'',
                    subtotal DECIMAL(10,2) DEFAULT 0,
                    tax DECIMAL(10,2) DEFAULT 0,
                    discount DECIMAL(10,2) DEFAULT 0,
                    total DECIMAL(10,2) DEFAULT 0,
                    payment_status VARCHAR(20) DEFAULT ''pending'',
                    payment_method VARCHAR(50),
                    notes TEXT,
                    created_by INTEGER REFERENCES %I.users(id),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    
                    CONSTRAINT valid_order_type CHECK (order_type IN (''dine_in'', ''takeaway'', ''delivery'')),
                    CONSTRAINT valid_order_status CHECK (status IN (''pending'', ''preparing'', ''ready'', ''served'', ''cancelled'')),
                    CONSTRAINT valid_payment_status CHECK (payment_status IN (''pending'', ''paid'', ''partial'', ''refunded''))
                )
            ', schema_name, schema_name, schema_name);
            tables_created := tables_created + 1;
            
            -- Items de órdenes
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.order_items (
                    id SERIAL PRIMARY KEY,
                    order_id INTEGER REFERENCES %I.orders(id) ON DELETE CASCADE,
                    product_id INTEGER REFERENCES %I.products(id),
                    quantity INTEGER NOT NULL DEFAULT 1,
                    unit_price DECIMAL(10,2) NOT NULL,
                    subtotal DECIMAL(10,2) NOT NULL,
                    notes TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name, schema_name, schema_name);
            tables_created := tables_created + 1;
            
        END IF;
        
        -- MÓDULO INVENTARIO
        IF module_name = 'inventario' THEN
            
            -- Proveedores
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.suppliers (
                    id SERIAL PRIMARY KEY,
                    company_name VARCHAR(255) NOT NULL,
                    contact_name VARCHAR(255),
                    email VARCHAR(255),
                    phone VARCHAR(50),
                    address TEXT,
                    is_active BOOLEAN DEFAULT true,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name);
            tables_created := tables_created + 1;
            
            -- Movimientos de inventario
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.inventory_movements (
                    id SERIAL PRIMARY KEY,
                    product_id INTEGER REFERENCES %I.products(id),
                    movement_type VARCHAR(20) NOT NULL,
                    quantity INTEGER NOT NULL,
                    unit_cost DECIMAL(10,2),
                    total_cost DECIMAL(10,2),
                    reference_type VARCHAR(50),
                    reference_id INTEGER,
                    notes TEXT,
                    created_by INTEGER REFERENCES %I.users(id),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    
                    CONSTRAINT valid_movement_type CHECK (movement_type IN (''entry'', ''exit'', ''adjustment'', ''transfer'', ''waste''))
                )
            ', schema_name, schema_name, schema_name);
            tables_created := tables_created + 1;
            
        END IF;
        
        -- MÓDULO CAJA
        IF module_name = 'caja' THEN
            
            -- Cajas registradoras
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.cash_registers (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    location VARCHAR(255),
                    initial_amount DECIMAL(10,2) DEFAULT 0,
                    current_amount DECIMAL(10,2) DEFAULT 0,
                    is_active BOOLEAN DEFAULT true,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name);
            tables_created := tables_created + 1;
            
            -- Sesiones de caja
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.cash_sessions (
                    id SERIAL PRIMARY KEY,
                    cash_register_id INTEGER REFERENCES %I.cash_registers(id),
                    user_id INTEGER REFERENCES %I.users(id),
                    opening_amount DECIMAL(10,2) NOT NULL,
                    closing_amount DECIMAL(10,2),
                    expected_amount DECIMAL(10,2),
                    difference DECIMAL(10,2),
                    status VARCHAR(20) DEFAULT ''open'',
                    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    closed_at TIMESTAMP,
                    notes TEXT,
                    
                    CONSTRAINT valid_session_status CHECK (status IN (''open'', ''closed''))
                )
            ', schema_name, schema_name, schema_name);
            tables_created := tables_created + 1;
            
            -- Movimientos de caja
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.cash_movements (
                    id SERIAL PRIMARY KEY,
                    cash_session_id INTEGER REFERENCES %I.cash_sessions(id),
                    movement_type VARCHAR(20) NOT NULL,
                    amount DECIMAL(10,2) NOT NULL,
                    payment_method VARCHAR(50),
                    reference_type VARCHAR(50),
                    reference_id INTEGER,
                    description TEXT,
                    created_by INTEGER REFERENCES %I.users(id),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    
                    CONSTRAINT valid_cash_movement_type CHECK (movement_type IN (''income'', ''expense'', ''opening'', ''closing'', ''adjustment''))
                )
            ', schema_name, schema_name, schema_name);
            tables_created := tables_created + 1;
            
        END IF;
        
        -- MÓDULO CRM
        IF module_name = 'crm' THEN
            
            -- Clientes
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.customers (
                    id SERIAL PRIMARY KEY,
                    first_name VARCHAR(255) NOT NULL,
                    last_name VARCHAR(255),
                    email VARCHAR(255) UNIQUE,
                    phone VARCHAR(50),
                    date_of_birth DATE,
                    address TEXT,
                    city VARCHAR(100),
                    preferences JSONB DEFAULT ''{}''::jsonb,
                    loyalty_points INTEGER DEFAULT 0,
                    total_spent DECIMAL(10,2) DEFAULT 0,
                    visit_count INTEGER DEFAULT 0,
                    last_visit TIMESTAMP,
                    is_active BOOLEAN DEFAULT true,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name);
            tables_created := tables_created + 1;
            
        END IF;
        
        -- MÓDULO REPORTES
        IF module_name = 'reportes' THEN
            
            -- Reportes guardados
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.saved_reports (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    report_type VARCHAR(100) NOT NULL,
                    parameters JSONB DEFAULT ''{}''::jsonb,
                    schedule_config JSONB,
                    is_active BOOLEAN DEFAULT true,
                    created_by INTEGER REFERENCES %I.users(id),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ', schema_name, schema_name);
            tables_created := tables_created + 1;
            
        END IF;
        
    END LOOP;
    
    -- ==========================================
    -- ÍNDICES PARA PERFORMANCE
    -- ==========================================
    
    -- Índices básicos
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_users_email ON %I.users(email)', schema_name, schema_name);
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_users_active ON %I.users(is_active)', schema_name, schema_name);
    
    -- Índices para POS si existe
    IF 'pos' = ANY(p_selected_modules) THEN
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_orders_status ON %I.orders(status)', schema_name, schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_orders_date ON %I.orders(created_at)', schema_name, schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_products_category ON %I.products(category_id)', schema_name, schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_products_active ON %I.products(is_active)', schema_name, schema_name);
    END IF;
    
    -- Índices para inventario si existe
    IF 'inventario' = ANY(p_selected_modules) THEN
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_inventory_product ON %I.inventory_movements(product_id)', schema_name, schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_inventory_date ON %I.inventory_movements(created_at)', schema_name, schema_name);
    END IF;
    
    -- ==========================================
    -- DATOS INICIALES
    -- ==========================================
    
    -- Usuario administrador inicial
    EXECUTE format('
        INSERT INTO %I.users (email, password_hash, full_name, role, permissions, is_active)
        VALUES (
            ''admin@cliente.com'',
            ''$2b$10$placeholder.hash'',
            ''Administrador Cliente'',
            ''admin'',
            ''{"all": ["read", "write", "admin"]}''::jsonb,
            true
        ) ON CONFLICT (email) DO NOTHING
    ', schema_name);
    
    -- Configuraciones básicas
    EXECUTE format('
        INSERT INTO %I.client_settings (key, value, description) VALUES
        (''restaurant_name'', ''"Mi Restaurante"'', ''Nombre del restaurante''),
        (''currency'', ''"COP"'', ''Moneda principal''),
        (''timezone'', ''"America/Bogota"'', ''Zona horaria''),
        (''tax_rate'', ''0.19'', ''Tasa de impuestos''),
        (''receipt_footer'', ''"¡Gracias por visitarnos!"'', ''Pie de página de recibos'')
        ON CONFLICT (key) DO NOTHING
    ', schema_name);
    
    -- Datos de ejemplo si es POS
    IF 'pos' = ANY(p_selected_modules) THEN
        -- Categoría por defecto
        EXECUTE format('
            INSERT INTO %I.categories (name, description, color, icon, is_active)
            VALUES (''General'', ''Categoría general'', ''#4ECDC4'', ''🍽️'', true)
            ON CONFLICT DO NOTHING
        ', schema_name);
        
        -- Mesas de ejemplo
        EXECUTE format('
            INSERT INTO %I.tables (table_number, table_name, capacity, location, status)
            VALUES 
            (''1'', ''Mesa 1'', 4, ''Salón Principal'', ''available''),
            (''2'', ''Mesa 2'', 2, ''Salón Principal'', ''available''),
            (''3'', ''Mesa 3'', 6, ''Salón Principal'', ''available'')
            ON CONFLICT DO NOTHING
        ', schema_name);
    END IF;
    
    -- ==========================================
    -- RESULTADO FINAL
    -- ==========================================
    
    result := result || jsonb_build_object(
        'tables_created', tables_created,
        'modules_created', p_selected_modules,
        'status', 'success',
        'message', format('Esquema %s creado exitosamente con %s tablas', schema_name, tables_created)
    );
    
    RETURN result;
    
EXCEPTION
    WHEN OTHERS THEN
        -- En caso de error, devolver información del error
        RETURN jsonb_build_object(
            'status', 'error',
            'error_code', SQLSTATE,
            'error_message', SQLERRM,
            'schema_name', schema_name,
            'tables_created', tables_created
        );
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- FUNCIÓN AUXILIAR: ELIMINAR ESQUEMA DE CLIENTE
-- ==========================================

CREATE OR REPLACE FUNCTION drop_client_schema(p_client_id INTEGER)
RETURNS JSONB AS $$
DECLARE
    schema_name TEXT;
    result JSONB;
BEGIN
    schema_name := 'client_' || p_client_id;
    
    -- Verificar si el esquema existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = schema_name) THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', format('El esquema %s no existe', schema_name)
        );
    END IF;
    
    -- Eliminar el esquema y todas sus tablas
    EXECUTE format('DROP SCHEMA %I CASCADE', schema_name);
    
    RETURN jsonb_build_object(
        'status', 'success',
        'message', format('Esquema %s eliminado exitosamente', schema_name),
        'schema_name', schema_name
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'error_code', SQLSTATE,
            'error_message', SQLERRM
        );
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- FUNCIÓN AUXILIAR: LISTAR ESQUEMAS DE CLIENTES
-- ==========================================

CREATE OR REPLACE FUNCTION list_client_schemas()
RETURNS TABLE (
    schema_name TEXT,
    client_id INTEGER,
    table_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        s.schema_name::TEXT,
        CAST(SUBSTRING(s.schema_name FROM 8) AS INTEGER) as client_id,
        COUNT(t.table_name) as table_count
    FROM information_schema.schemata s
    LEFT JOIN information_schema.tables t 
        ON s.schema_name = t.table_schema 
        AND t.table_type = 'BASE TABLE'
    WHERE s.schema_name LIKE 'client_%'
        AND s.schema_name ~ '^client_[0-9]+$'
    GROUP BY s.schema_name
    ORDER BY client_id;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- TRIGGER: ACTUALIZAR updated_at AUTOMÁTICO
-- ==========================================

-- Función para trigger de updated_at (reutilizable)
CREATE OR REPLACE FUNCTION trigger_update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- FUNCIÓN: AGREGAR MÓDULO A CLIENTE EXISTENTE
-- ==========================================

CREATE OR REPLACE FUNCTION add_module_to_client(
    p_client_id INTEGER,
    p_module_name TEXT
) RETURNS JSONB AS $$
DECLARE
    schema_name TEXT;
    tables_created INTEGER := 0;
BEGIN
    schema_name := 'client_' || p_client_id;
    
    -- Verificar que el esquema existe
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = schema_name) THEN
        RETURN jsonb_build_object(
            'status', 'error',
            'message', format('El esquema del cliente %s no existe', p_client_id)
        );
    END IF;
    
    -- Llamar la función principal con solo el módulo nuevo
    RETURN create_client_schema(p_client_id, ARRAY[p_module_name]);
    
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- VERIFICACIÓN DE MIGRACIÓN
-- ==========================================

DO $$
DECLARE
    function_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO function_count 
    FROM pg_proc 
    WHERE proname IN ('create_client_schema', 'drop_client_schema', 'list_client_schemas', 'add_module_to_client');
    
    IF function_count >= 4 THEN
        RAISE NOTICE '✅ Migración 003 completada correctamente. Funciones creadas: %', function_count;
    ELSE
        RAISE EXCEPTION '❌ Error en migración 003. Solo % funciones creadas', function_count;
    END IF;
END $$;