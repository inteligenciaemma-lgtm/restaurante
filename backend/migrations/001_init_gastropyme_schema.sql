-- =====================================================
-- GASTROPYME DATABASE SCHEMA
-- =====================================================
-- Este archivo crea toda la estructura de base de datos para GastroPyme
-- Usa esquemas separados para organizar las tablas por funcionalidad

-- Crear esquemas
CREATE SCHEMA IF NOT EXISTS platform;  -- Para datos del superadmin/plataforma
CREATE SCHEMA IF NOT EXISTS restaurant; -- Para datos específicos de cada restaurante
CREATE SCHEMA IF NOT EXISTS system;     -- Para datos del sistema/auditoría

-- =====================================================
-- ESQUEMA PLATFORM (Superadmin)
-- =====================================================

-- Tabla de superadministradores
CREATE TABLE platform.super_admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de clientes/restaurantes
CREATE TABLE platform.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255) NOT NULL,
    contact_email VARCHAR(255) NOT NULL UNIQUE,
    contact_phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100) DEFAULT 'Colombia',
    plan_type VARCHAR(50) NOT NULL DEFAULT 'basico', -- basico, emprendedor, profesional
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- active, inactive, suspended
    implementation_date DATE,
    monthly_fee DECIMAL(10,2),
    setup_fee DECIMAL(10,2) DEFAULT 350000,
    subdomain VARCHAR(100) UNIQUE, -- para URLs como cliente.gastropyme.com
    logo_url VARCHAR(500),
    primary_color VARCHAR(7) DEFAULT '#4CAF50',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de módulos disponibles en la plataforma
CREATE TABLE platform.available_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de módulos activos por cliente
CREATE TABLE platform.client_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    module_id UUID NOT NULL REFERENCES platform.available_modules(id) ON DELETE CASCADE,
    is_enabled BOOLEAN DEFAULT true,
    enabled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    enabled_by UUID REFERENCES platform.super_admins(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, module_id)
);

-- Tabla de límites por plan
CREATE TABLE platform.plan_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_type VARCHAR(50) NOT NULL,
    limit_type VARCHAR(50) NOT NULL, -- products, customers, users, etc
    limit_value INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(plan_type, limit_type)
);

-- =====================================================
-- ESQUEMA RESTAURANT (Datos específicos por restaurante)
-- =====================================================

-- Tabla de usuarios por restaurante
CREATE TABLE restaurant.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'employee', -- admin, employee
    is_active BOOLEAN DEFAULT true,
    permissions JSONB DEFAULT '{}', -- Para permisos específicos
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, email)
);

-- Tabla de categorías de productos
CREATE TABLE restaurant.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de productos/menú
CREATE TABLE restaurant.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    category_id UUID REFERENCES restaurant.categories(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2), -- Costo de producción
    image_url VARCHAR(500),
    emoji VARCHAR(10),
    sku VARCHAR(100),
    is_available BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    preparation_time INTEGER, -- en minutos
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de ingredientes/insumos
CREATE TABLE restaurant.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    unit VARCHAR(50) NOT NULL, -- kg, gr, unidad, litro, etc
    current_stock DECIMAL(10,3) DEFAULT 0,
    minimum_stock DECIMAL(10,3) DEFAULT 0,
    cost_per_unit DECIMAL(10,4),
    supplier VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de recetas (ingredientes por producto)
CREATE TABLE restaurant.recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES restaurant.products(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id) ON DELETE CASCADE,
    quantity_needed DECIMAL(10,3) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, ingredient_id)
);

-- Tabla de mesas
CREATE TABLE restaurant.tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    table_number VARCHAR(10) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 2,
    status VARCHAR(50) DEFAULT 'available', -- available, occupied, reserved, maintenance
    position_x DECIMAL(5,2), -- Para el mapa visual
    position_y DECIMAL(5,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, table_number)
);

-- Tabla de clientes del restaurante
CREATE TABLE restaurant.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    birth_date DATE,
    loyalty_points INTEGER DEFAULT 0,
    total_visits INTEGER DEFAULT 0,
    total_spent DECIMAL(10,2) DEFAULT 0,
    last_visit_at TIMESTAMP WITH TIME ZONE,
    preferences JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de órdenes/ventas
CREATE TABLE restaurant.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    order_number VARCHAR(20) NOT NULL,
    table_id UUID REFERENCES restaurant.tables(id),
    customer_id UUID REFERENCES restaurant.customers(id),
    user_id UUID REFERENCES restaurant.users(id),
    status VARCHAR(50) DEFAULT 'pending', -- pending, preparing, ready, served, paid, cancelled
    order_type VARCHAR(50) DEFAULT 'dine_in', -- dine_in, takeaway, delivery
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50), -- cash, card, transfer, etc
    payment_status VARCHAR(50) DEFAULT 'pending', -- pending, paid, refunded
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, order_number)
);

-- Tabla de items de órdenes
CREATE TABLE restaurant.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES restaurant.orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES restaurant.products(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    unit_cost DECIMAL(10,2),
    total_price DECIMAL(10,2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de cierres de caja
CREATE TABLE restaurant.cash_registers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES restaurant.users(id),
    opening_amount DECIMAL(10,2) DEFAULT 0,
    closing_amount DECIMAL(10,2),
    expected_amount DECIMAL(10,2),
    difference DECIMAL(10,2),
    opened_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    closed_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'open', -- open, closed
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de movimientos de inventario
CREATE TABLE restaurant.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id),
    movement_type VARCHAR(50) NOT NULL, -- purchase, usage, adjustment, waste
    quantity DECIMAL(10,3) NOT NULL,
    cost_per_unit DECIMAL(10,4),
    total_cost DECIMAL(10,2),
    reference_id UUID, -- Puede ser order_id u otro ID de referencia
    reference_type VARCHAR(50), -- order, purchase, adjustment
    notes TEXT,
    user_id UUID REFERENCES restaurant.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ESQUEMA SYSTEM (Auditoría y sistema)
-- =====================================================

-- Tabla de auditoría
CREATE TABLE system.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES platform.clients(id),
    user_id UUID, -- Puede ser super_admin o restaurant user
    user_type VARCHAR(50) NOT NULL, -- super_admin, admin, employee
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de configuraciones del sistema
CREATE TABLE system.configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES platform.clients(id), -- NULL para configuraciones globales
    config_key VARCHAR(100) NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    is_global BOOLEAN DEFAULT false, -- true para configuraciones de plataforma
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, config_key)
);

-- Tabla de sesiones
CREATE TABLE system.user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    user_type VARCHAR(50) NOT NULL, -- super_admin, restaurant_user
    client_id UUID REFERENCES platform.clients(id), -- NULL para super_admins
    session_token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ip_address INET,
    user_agent TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ÍNDICES PARA OPTIMIZACIÓN
-- =====================================================

-- Índices para platform
CREATE INDEX idx_clients_status ON platform.clients(status);
CREATE INDEX idx_clients_plan_type ON platform.clients(plan_type);
CREATE INDEX idx_client_modules_client_id ON platform.client_modules(client_id);

-- Índices para restaurant
CREATE INDEX idx_users_client_id ON restaurant.users(client_id);
CREATE INDEX idx_users_email ON restaurant.users(email);
CREATE INDEX idx_products_client_id ON restaurant.products(client_id);
CREATE INDEX idx_products_category_id ON restaurant.products(category_id);
CREATE INDEX idx_orders_client_id ON restaurant.orders(client_id);
CREATE INDEX idx_orders_created_at ON restaurant.orders(created_at);
CREATE INDEX idx_orders_status ON restaurant.orders(status);
CREATE INDEX idx_order_items_order_id ON restaurant.order_items(order_id);
CREATE INDEX idx_inventory_movements_ingredient_id ON restaurant.inventory_movements(ingredient_id);
CREATE INDEX idx_inventory_movements_created_at ON restaurant.inventory_movements(created_at);

-- Índices para system
CREATE INDEX idx_audit_log_client_id ON system.audit_log(client_id);
CREATE INDEX idx_audit_log_created_at ON system.audit_log(created_at);
CREATE INDEX idx_user_sessions_user_id ON system.user_sessions(user_id);
CREATE INDEX idx_user_sessions_session_token ON system.user_sessions(session_token);

-- =====================================================
-- TRIGGERS PARA AUDITORÍA Y TIMESTAMPS
-- =====================================================

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar trigger de updated_at a las tablas necesarias
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON platform.clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON restaurant.users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON restaurant.products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON restaurant.categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ingredients_updated_at BEFORE UPDATE ON restaurant.ingredients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tables_updated_at BEFORE UPDATE ON restaurant.tables FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON restaurant.customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON restaurant.orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_configurations_updated_at BEFORE UPDATE ON system.configurations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();