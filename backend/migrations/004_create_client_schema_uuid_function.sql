-- ==========================================
-- MIGRACIÓN 004: FUNCIÓN UUID PARA CREAR ESQUEMAS POR CLIENTE  
-- Versión UUID para compatibilidad con SuperAdmin
-- ==========================================

-- Función UUID para crear esquema completo de cliente (compatibilidad)
CREATE OR REPLACE FUNCTION create_client_schema_uuid(
    p_client_uuid UUID,
    p_selected_modules TEXT[] DEFAULT ARRAY['pos', 'caja', 'inventario']
) RETURNS JSONB AS $$
DECLARE
    schema_name TEXT;
    module_name TEXT;
    result JSONB := '{}';
    tables_created INTEGER := 0;
    clean_uuid TEXT;
BEGIN
    -- Limpiar UUID para usar como nombre de esquema
    clean_uuid := REPLACE(p_client_uuid::TEXT, '-', '');
    schema_name := 'client_' || SUBSTRING(clean_uuid, 1, 8);
    
    -- Log inicial
    RAISE NOTICE '🛠️ Creando esquema UUID: % para cliente %', schema_name, p_client_uuid;
    
    -- Crear el esquema
    EXECUTE 'CREATE SCHEMA IF NOT EXISTS ' || quote_ident(schema_name);
    
    -- Log inicial
    result := result || jsonb_build_object(
        'schema_name', schema_name, 
        'client_uuid', p_client_uuid,
        'clean_uuid', clean_uuid
    );
    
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
        IF module_name IN ('pos', '1') THEN
            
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
        IF module_name IN ('inventario', 'inventory', '2') THEN
            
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
        
        -- MÓDULO CAJA/USUARIOS
        IF module_name IN ('caja', 'users_cash', '3') THEN
            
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
        
        -- MÓDULO REPORTES
        IF module_name IN ('reportes', 'reports', '4') THEN
            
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
        
        -- MÓDULO CRM/LOYALTY  
        IF module_name IN ('crm', 'crm_loyalty', '5') THEN
            
            -- Clientes/CRM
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
        
        -- MÓDULO MESAS
        IF module_name IN ('tables', '7') THEN
            -- Las mesas ya se crean en el módulo POS
            -- Agregar tabla de reservas si no existe
            EXECUTE format('
                CREATE TABLE IF NOT EXISTS %I.reservations (
                    id SERIAL PRIMARY KEY,
                    table_id INTEGER REFERENCES %I.tables(id),
                    customer_name VARCHAR(255) NOT NULL,
                    customer_phone VARCHAR(50),
                    customer_email VARCHAR(255),
                    party_size INTEGER NOT NULL,
                    reservation_date DATE NOT NULL,
                    reservation_time TIME NOT NULL,
                    status VARCHAR(20) DEFAULT ''pending'',
                    notes TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    
                    CONSTRAINT valid_reservation_status CHECK (status IN (''pending'', ''confirmed'', ''arrived'', ''cancelled'', ''no_show''))
                )
            ', schema_name, schema_name);
            tables_created := tables_created + 1;
        END IF;
        
    END LOOP;
    
    -- ==========================================
    -- ÍNDICES PARA PERFORMANCE
    -- ==========================================
    
    -- Índices básicos
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_users_email ON %I.users(email)', SUBSTRING(clean_uuid, 1, 8), schema_name);
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_users_active ON %I.users(is_active)', SUBSTRING(clean_uuid, 1, 8), schema_name);
    
    -- Índices para POS si existe
    IF 'pos' = ANY(p_selected_modules) OR '1' = ANY(p_selected_modules) THEN
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_orders_status ON %I.orders(status)', SUBSTRING(clean_uuid, 1, 8), schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_orders_date ON %I.orders(created_at)', SUBSTRING(clean_uuid, 1, 8), schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_products_category ON %I.products(category_id)', SUBSTRING(clean_uuid, 1, 8), schema_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_products_active ON %I.products(is_active)', SUBSTRING(clean_uuid, 1, 8), schema_name);
    END IF;
    
    -- ==========================================
    -- DATOS INICIALES
    -- ==========================================
    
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
    IF 'pos' = ANY(p_selected_modules) OR '1' = ANY(p_selected_modules) THEN
        -- Categoría por defecto
        EXECUTE format('
            INSERT INTO %I.categories (name, description, color, icon, is_active)
            VALUES (''General'', ''Categoría general'', ''#4ECDC4'', ''🍽️'', true)
            ON CONFLICT DO NOTHING
        ', schema_name);
        
        -- Productos de ejemplo
        EXECUTE format('
            INSERT INTO %I.products (category_id, name, description, price, cost, is_active)
            SELECT 
                c.id,
                ''Producto de Ejemplo'',
                ''Producto inicial para empezar'',
                15000.00,
                8000.00,
                true
            FROM %I.categories c 
            WHERE c.name = ''General''
            ON CONFLICT DO NOTHING
        ', schema_name, schema_name);
        
        -- Mesas de ejemplo
        EXECUTE format('
            INSERT INTO %I.tables (table_number, table_name, capacity, location, status)
            VALUES 
            (''1'', ''Mesa 1'', 4, ''Salón Principal'', ''available''),
            (''2'', ''Mesa 2'', 2, ''Salón Principal'', ''available''),
            (''3'', ''Mesa 3'', 6, ''Salón Principal'', ''available''),
            (''4'', ''Mesa 4'', 4, ''Terraza'', ''available''),
            (''5'', ''Mesa 5'', 2, ''Terraza'', ''available'')
            ON CONFLICT DO NOTHING
        ', schema_name);
    END IF;
    
    -- Datos para módulo caja
    IF 'caja' = ANY(p_selected_modules) OR 'users_cash' = ANY(p_selected_modules) OR '3' = ANY(p_selected_modules) THEN
        -- Caja registradora por defecto
        EXECUTE format('
            INSERT INTO %I.cash_registers (name, location, initial_amount, current_amount, is_active)
            VALUES (''Caja Principal'', ''Mostrador Principal'', 50000.00, 50000.00, true)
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
    
    RAISE NOTICE '✅ Esquema UUID % creado con % tablas para módulos: %', schema_name, tables_created, array_to_string(p_selected_modules, ', ');
    
    RETURN result;
    
EXCEPTION
    WHEN OTHERS THEN
        -- En caso de error, devolver información del error
        RAISE NOTICE '❌ Error creando esquema UUID %: % - %', schema_name, SQLSTATE, SQLERRM;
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
-- VERIFICACIÓN DE FUNCIÓN UUID
-- ==========================================

DO $$
BEGIN
    -- Verificar que la función existe
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'create_client_schema_uuid') THEN
        RAISE NOTICE '✅ Función create_client_schema_uuid creada exitosamente';
    ELSE
        RAISE EXCEPTION '❌ Error: Función create_client_schema_uuid no fue creada';
    END IF;
END $$;