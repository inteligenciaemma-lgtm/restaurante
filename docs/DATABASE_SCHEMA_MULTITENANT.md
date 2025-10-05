# 🗄️ ESQUEMA BASE DE DATOS MULTI-TENANT - GASTROPYME

## 🎯 ESTRATEGIA: SCHEMA POR CLIENTE + PLATFORM GLOBAL

### 📊 ESTRUCTURA GLOBAL
```
Database: gastropyme_main
├── Schema: platform (Global - SuperAdmin, Billing, Clients)
├── Schema: client_1 (Panadería - Datos aislados)  
├── Schema: client_2 (Asador - Datos aislados)
└── Schema: client_N (Cliente N - Datos aislados)
```

---

## 🏗️ SCHEMA PLATFORM (GLOBAL)

### 🔧 TABLA: platform.clients
```sql
CREATE SCHEMA IF NOT EXISTS platform;

CREATE TABLE platform.clients (
    id SERIAL PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL,
    subdomain VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    address TEXT,
    logo_url VARCHAR(500),
    
    -- Configuración de tema
    theme_config JSONB DEFAULT '{}',
    /*
    {
      "primary_color": "#4f46e5",
      "secondary_color": "#10b981", 
      "logo_position": "left",
      "custom_css": ""
    }
    */
    
    -- Módulos activos
    active_modules JSONB NOT NULL DEFAULT '[]',
    /*
    ["pos", "caja", "inventario", "crm", "mesas", "usuarios", "reportes"]
    */
    
    -- Plan y facturación
    plan_type VARCHAR(50) DEFAULT 'basic',
    monthly_price DECIMAL(10,2) DEFAULT 0.00,
    billing_cycle VARCHAR(20) DEFAULT 'monthly',
    
    -- Estado
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Metadatos
    metadata JSONB DEFAULT '{}',
    /*
    {
      "industry": "restaurant",
      "employees_count": 5,
      "tables_count": 10,
      "setup_completed": false
    }
    */
    
    CONSTRAINT valid_subdomain CHECK (subdomain ~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$'),
    CONSTRAINT valid_status CHECK (status IN ('active', 'suspended', 'cancelled'))
);

-- Índices para performance
CREATE INDEX idx_clients_subdomain ON platform.clients(subdomain);
CREATE INDEX idx_clients_status ON platform.clients(status);
CREATE INDEX idx_clients_created ON platform.clients(created_at);
```

### 👥 TABLA: platform.client_users
```sql
CREATE TABLE platform.client_users (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES platform.clients(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'admin',
    
    -- Permisos específicos
    permissions JSONB DEFAULT '{}',
    /*
    {
      "pos": ["read", "write"],
      "caja": ["read", "write", "admin"],
      "inventario": ["read"],
      "reportes": ["read"]
    }
    */
    
    -- Estado y metadatos
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(client_id, email),
    CONSTRAINT valid_role CHECK (role IN ('admin', 'manager', 'employee'))
);

CREATE INDEX idx_client_users_client ON platform.client_users(client_id);
CREATE INDEX idx_client_users_email ON platform.client_users(client_id, email);
```

### 💳 TABLA: platform.subscriptions  
```sql
CREATE TABLE platform.subscriptions (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES platform.clients(id) ON DELETE CASCADE,
    plan_name VARCHAR(100) NOT NULL,
    modules JSONB NOT NULL,
    
    -- Precios
    base_price DECIMAL(10,2) NOT NULL,
    module_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_price DECIMAL(10,2) NOT NULL,
    
    -- Fechas
    start_date DATE NOT NULL,
    end_date DATE,
    next_billing_date DATE NOT NULL,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_subscription_status CHECK (status IN ('active', 'cancelled', 'suspended', 'expired'))
);
```

### 📋 TABLA: platform.audit_logs
```sql
CREATE TABLE platform.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES platform.clients(id) ON DELETE SET NULL,
    user_id INTEGER,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    
    -- Detalles
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Índices para consultas rápidas
    CONSTRAINT valid_action CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'))
);

CREATE INDEX idx_audit_client_date ON platform.audit_logs(client_id, created_at);
CREATE INDEX idx_audit_action ON platform.audit_logs(action);
```

---

## 🏢 SCHEMA POR CLIENTE (TEMPLATE)

### 📊 ESTRUCTURA ESTÁNDAR POR CLIENTE
```sql
-- Para cada cliente: CREATE SCHEMA client_X;

-- Tabla base para todos los esquemas de cliente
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
    
    -- Categorización
    category VARCHAR(100),
    tags JSONB DEFAULT '[]',
    
    -- Estado
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE client_template.categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#6366f1',
    icon VARCHAR(50) DEFAULT 'folder',
    parent_id INTEGER REFERENCES client_template.categories(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE client_template.customers (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(50),
    address TEXT,
    
    -- CRM
    customer_type VARCHAR(50) DEFAULT 'regular',
    loyalty_points INTEGER DEFAULT 0,
    total_spent DECIMAL(10,2) DEFAULT 0.00,
    
    -- Metadatos
    notes TEXT,
    tags JSONB DEFAULT '[]',
    preferences JSONB DEFAULT '{}',
    
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE client_template.tables (
    id SERIAL PRIMARY KEY,
    table_number VARCHAR(20) NOT NULL,
    table_name VARCHAR(100),
    capacity INTEGER DEFAULT 4,
    area VARCHAR(100) DEFAULT 'main',
    
    -- Estado
    status VARCHAR(20) DEFAULT 'available',
    current_order_id INTEGER,
    
    -- Configuración
    qr_code TEXT,
    notes TEXT,
    
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_table_status CHECK (status IN ('available', 'occupied', 'reserved', 'maintenance'))
);

CREATE TABLE client_template.orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    table_id INTEGER REFERENCES client_template.tables(id),
    customer_id INTEGER REFERENCES client_template.customers(id),
    
    -- Totales
    subtotal DECIMAL(10,2) DEFAULT 0.00,
    tax_amount DECIMAL(10,2) DEFAULT 0.00,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) NOT NULL,
    
    -- Estado y metadatos
    status VARCHAR(20) DEFAULT 'pending',
    payment_method VARCHAR(50),
    payment_status VARCHAR(20) DEFAULT 'pending',
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_order_status CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled')),
    CONSTRAINT valid_payment_status CHECK (payment_status IN ('pending', 'paid', 'partial', 'refunded'))
);

CREATE TABLE client_template.order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES client_template.orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES client_template.products(id),
    
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    
    -- Personalización
    modifications JSONB DEFAULT '[]',
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE client_template.inventory_movements (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES client_template.products(id),
    movement_type VARCHAR(20) NOT NULL,
    quantity INTEGER NOT NULL,
    
    -- Contexto
    reference_type VARCHAR(50), -- 'order', 'adjustment', 'purchase', 'waste'
    reference_id INTEGER,
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_movement_type CHECK (movement_type IN ('in', 'out', 'adjustment'))
);

CREATE TABLE client_template.cash_movements (
    id SERIAL PRIMARY KEY,
    movement_type VARCHAR(20) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    
    -- Contexto
    reference_type VARCHAR(50), -- 'sale', 'expense', 'adjustment'  
    reference_id INTEGER,
    payment_method VARCHAR(50),
    
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_cash_movement CHECK (movement_type IN ('in', 'out'))
);

-- Índices para performance por cliente
CREATE INDEX idx_products_active ON client_template.products(is_active, name);
CREATE INDEX idx_orders_status_date ON client_template.orders(status, created_at);
CREATE INDEX idx_customers_email ON client_template.customers(email);
CREATE INDEX idx_tables_status ON client_template.tables(status);
```

---

## 🔧 FUNCIONES DE UTILIDAD

### 🏭 FUNCIÓN: Crear Cliente Completo
```sql
CREATE OR REPLACE FUNCTION create_client_schema(
    p_client_id INTEGER,
    p_modules TEXT[] DEFAULT ARRAY['pos', 'caja', 'inventario']
) RETURNS BOOLEAN AS $$
DECLARE
    schema_name TEXT := 'client_' || p_client_id;
    module TEXT;
BEGIN
    -- Crear schema
    EXECUTE format('CREATE SCHEMA IF NOT EXISTS %I', schema_name);
    
    -- Crear tablas base siempre
    EXECUTE format('CREATE TABLE %I.products (LIKE client_template.products INCLUDING ALL)', schema_name);
    EXECUTE format('CREATE TABLE %I.categories (LIKE client_template.categories INCLUDING ALL)', schema_name);
    
    -- Crear tablas según módulos activos
    FOREACH module IN ARRAY p_modules LOOP
        CASE module
            WHEN 'pos' THEN
                EXECUTE format('CREATE TABLE %I.orders (LIKE client_template.orders INCLUDING ALL)', schema_name);
                EXECUTE format('CREATE TABLE %I.order_items (LIKE client_template.order_items INCLUDING ALL)', schema_name);
                
            WHEN 'caja' THEN  
                EXECUTE format('CREATE TABLE %I.cash_movements (LIKE client_template.cash_movements INCLUDING ALL)', schema_name);
                
            WHEN 'inventario' THEN
                EXECUTE format('CREATE TABLE %I.inventory_movements (LIKE client_template.inventory_movements INCLUDING ALL)', schema_name);
                
            WHEN 'crm' THEN
                EXECUTE format('CREATE TABLE %I.customers (LIKE client_template.customers INCLUDING ALL)', schema_name);
                
            WHEN 'mesas' THEN
                EXECUTE format('CREATE TABLE %I.tables (LIKE client_template.tables INCLUDING ALL)', schema_name);
        END CASE;
    END LOOP;
    
    -- Log de auditoría
    INSERT INTO platform.audit_logs (client_id, action, entity_type, new_values)
    VALUES (p_client_id, 'CREATE', 'client_schema', jsonb_build_object('modules', p_modules));
    
    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error creando schema para cliente %: %', p_client_id, SQLERRM;
        RETURN false;
END;
$$ LANGUAGE plpgsql;
```

### 🗑️ FUNCIÓN: Eliminar Cliente (Soft Delete)
```sql
CREATE OR REPLACE FUNCTION archive_client_schema(p_client_id INTEGER) RETURNS BOOLEAN AS $$
DECLARE
    schema_name TEXT := 'client_' || p_client_id;
    archive_schema TEXT := 'archived_client_' || p_client_id || '_' || extract(epoch from now())::bigint;
BEGIN
    -- Renombrar schema en lugar de eliminar (por seguridad)
    EXECUTE format('ALTER SCHEMA %I RENAME TO %I', schema_name, archive_schema);
    
    -- Marcar cliente como cancelado
    UPDATE platform.clients SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP 
    WHERE id = p_client_id;
    
    -- Log de auditoría
    INSERT INTO platform.audit_logs (client_id, action, entity_type, old_values)
    VALUES (p_client_id, 'DELETE', 'client_schema', jsonb_build_object('archived_as', archive_schema));
    
    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error archivando cliente %: %', p_client_id, SQLERRM;
        RETURN false;
END;
$$ LANGUAGE plpgsql;
```

---

**Estado:** Esquema completo definido
**Próximo paso:** Implementar scripts de migración