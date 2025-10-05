-- =====================================================
-- GASTROPYME - ESQUEMA COMPLETO INTEGRADO
-- Sistema de gestión para restaurantes con 8 módulos
-- Versión: 2.0 - Esquema completo con inteligencia nocturna y activa
-- =====================================================

-- Crear extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- Crear esquemas
CREATE SCHEMA IF NOT EXISTS platform;    -- Datos del superadmin/plataforma
CREATE SCHEMA IF NOT EXISTS restaurant;  -- Datos específicos de cada restaurante
CREATE SCHEMA IF NOT EXISTS system;      -- Datos del sistema/auditoría
CREATE SCHEMA IF NOT EXISTS intelligence;-- Datos de inteligencia nocturna y activa

-- =====================================================
-- ESQUEMA PLATFORM (Superadmin/Plataforma)
-- =====================================================

-- Tabla de superadministradores
CREATE TABLE IF NOT EXISTS platform.super_admins (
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
CREATE TABLE IF NOT EXISTS platform.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255) NOT NULL,
    contact_email VARCHAR(255) NOT NULL UNIQUE,
    contact_phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100) DEFAULT 'Colombia',
    plan_type VARCHAR(50) NOT NULL DEFAULT 'basico',
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    implementation_date DATE,
    monthly_fee DECIMAL(10,2),
    setup_fee DECIMAL(10,2) DEFAULT 350000,
    subdomain VARCHAR(100) UNIQUE,
    logo_url VARCHAR(500),
    primary_color VARCHAR(7) DEFAULT '#4CAF50',
    timezone VARCHAR(50) DEFAULT 'America/Bogota',
    business_type VARCHAR(100),
    nit VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de módulos disponibles en la plataforma
CREATE TABLE IF NOT EXISTS platform.available_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(10),
    version VARCHAR(20) DEFAULT '1.0',
    has_night_intelligence BOOLEAN DEFAULT false,
    has_active_intelligence BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de módulos activos por cliente
CREATE TABLE IF NOT EXISTS platform.client_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    module_id UUID NOT NULL REFERENCES platform.available_modules(id) ON DELETE CASCADE,
    is_enabled BOOLEAN DEFAULT true,
    configuration JSONB DEFAULT '{}',
    enabled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    enabled_by UUID REFERENCES platform.super_admins(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, module_id)
);

-- Tabla de límites por plan
CREATE TABLE IF NOT EXISTS platform.plan_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_type VARCHAR(50) NOT NULL,
    limit_type VARCHAR(50) NOT NULL,
    limit_value INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(plan_type, limit_type)
);

-- =====================================================
-- ESQUEMA RESTAURANT (Datos específicos por restaurante)
-- =====================================================

-- MÓDULO 1: POS (PUNTO DE VENTA)
-- =====================================================

-- Usuarios del restaurante
CREATE TABLE IF NOT EXISTS restaurant.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'employee',
    hourly_rate DECIMAL(8,2),
    is_active BOOLEAN DEFAULT true,
    permissions JSONB DEFAULT '{}',
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, email)
);

-- Categorías de productos
CREATE TABLE IF NOT EXISTS restaurant.categories (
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

-- Productos/menú
CREATE TABLE IF NOT EXISTS restaurant.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    category_id UUID REFERENCES restaurant.categories(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2),
    image_url VARCHAR(500),
    emoji VARCHAR(10),
    sku VARCHAR(100),
    is_available BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    preparation_time INTEGER,
    sort_order INTEGER DEFAULT 0,
    allergens TEXT[],
    nutritional_info JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reglas de venta sugerida (Upsell)
CREATE TABLE IF NOT EXISTS restaurant.upsell_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    trigger_product_id UUID NOT NULL REFERENCES restaurant.products(id),
    suggested_product_id UUID NOT NULL REFERENCES restaurant.products(id),
    rule_type VARCHAR(50) DEFAULT 'complementary', -- complementary, upgrade, substitute
    priority INTEGER DEFAULT 0,
    frequency_score DECIMAL(5,3) DEFAULT 0, -- Calculado por IA nocturna
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, trigger_product_id, suggested_product_id)
);

-- MÓDULO 2: GESTIÓN DE USUARIOS Y CAJA
-- =====================================================

-- Turnos de trabajo
CREATE TABLE IF NOT EXISTS restaurant.shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES restaurant.users(id),
    shift_date DATE NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    expected_sales DECIMAL(10,2),
    actual_sales DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'active', -- active, completed, cancelled
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cierres de caja
CREATE TABLE IF NOT EXISTS restaurant.cash_registers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES restaurant.users(id),
    shift_id UUID REFERENCES restaurant.shifts(id),
    opening_amount DECIMAL(10,2) DEFAULT 0,
    closing_amount DECIMAL(10,2),
    expected_amount DECIMAL(10,2),
    difference DECIMAL(10,2),
    cash_sales DECIMAL(10,2) DEFAULT 0,
    card_sales DECIMAL(10,2) DEFAULT 0,
    digital_sales DECIMAL(10,2) DEFAULT 0,
    opened_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    closed_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'open',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MÓDULO 3: GESTIÓN DE INVENTARIO Y COSTOS
-- =====================================================

-- Ingredientes/insumos
CREATE TABLE IF NOT EXISTS restaurant.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    current_stock DECIMAL(10,3) DEFAULT 0,
    minimum_stock DECIMAL(10,3) DEFAULT 0,
    maximum_stock DECIMAL(10,3),
    cost_per_unit DECIMAL(10,4),
    last_purchase_price DECIMAL(10,4),
    supplier VARCHAR(255),
    category VARCHAR(100),
    expiration_days INTEGER,
    storage_location VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Recetas (ingredientes por producto)
CREATE TABLE IF NOT EXISTS restaurant.recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES restaurant.products(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id) ON DELETE CASCADE,
    quantity_needed DECIMAL(10,3) NOT NULL,
    waste_percentage DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(product_id, ingredient_id)
);

-- Movimientos de inventario
CREATE TABLE IF NOT EXISTS restaurant.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id),
    movement_type VARCHAR(50) NOT NULL,
    quantity DECIMAL(10,3) NOT NULL,
    cost_per_unit DECIMAL(10,4),
    total_cost DECIMAL(10,2),
    reference_id UUID,
    reference_type VARCHAR(50),
    supplier VARCHAR(255),
    invoice_number VARCHAR(100),
    expiration_date DATE,
    notes TEXT,
    user_id UUID REFERENCES restaurant.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MÓDULO 6: GESTIÓN DE MESAS
-- =====================================================

-- Mesas
CREATE TABLE IF NOT EXISTS restaurant.tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    table_number VARCHAR(10) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 2,
    area VARCHAR(50), -- terraza, interior, vip
    status VARCHAR(50) DEFAULT 'available',
    position_x DECIMAL(5,2),
    position_y DECIMAL(5,2),
    qr_code VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, table_number)
);

-- Reservaciones
CREATE TABLE IF NOT EXISTS restaurant.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES restaurant.customers(id),
    table_id UUID REFERENCES restaurant.tables(id),
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50),
    party_size INTEGER NOT NULL,
    reservation_date TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes INTEGER DEFAULT 90,
    status VARCHAR(50) DEFAULT 'confirmed', -- confirmed, seated, completed, cancelled, no_show
    special_requests TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MÓDULO 7: CRM Y LEALTAD
-- =====================================================

-- Clientes del restaurante
CREATE TABLE IF NOT EXISTS restaurant.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    birth_date DATE,
    loyalty_points INTEGER DEFAULT 0,
    total_visits INTEGER DEFAULT 0,
    total_spent DECIMAL(10,2) DEFAULT 0,
    average_ticket DECIMAL(10,2) DEFAULT 0,
    last_visit_at TIMESTAMP WITH TIME ZONE,
    first_visit_at TIMESTAMP WITH TIME ZONE,
    preferred_table_type VARCHAR(50),
    dietary_restrictions TEXT[],
    preferences JSONB DEFAULT '{}',
    customer_segment VARCHAR(50), -- vip, regular, occasional, new
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Programas de lealtad
CREATE TABLE IF NOT EXISTS restaurant.loyalty_programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    points_per_peso DECIMAL(8,6) DEFAULT 0.01, -- 1 punto por cada 100 pesos
    points_expiration_days INTEGER DEFAULT 365,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transacciones de puntos de lealtad
CREATE TABLE IF NOT EXISTS restaurant.loyalty_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES restaurant.customers(id),
    order_id UUID REFERENCES restaurant.orders(id),
    transaction_type VARCHAR(50) NOT NULL, -- earned, redeemed, expired, adjusted
    points INTEGER NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Campañas de marketing
CREATE TABLE IF NOT EXISTS restaurant.marketing_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    campaign_type VARCHAR(50), -- email, sms, whatsapp, push
    target_segment VARCHAR(50),
    start_date DATE,
    end_date DATE,
    discount_percentage DECIMAL(5,2),
    minimum_purchase DECIMAL(10,2),
    max_uses_per_customer INTEGER DEFAULT 1,
    total_budget DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'draft',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ÓRDENES Y VENTAS (CORE DEL SISTEMA)
-- =====================================================

-- Órdenes/ventas
CREATE TABLE IF NOT EXISTS restaurant.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    order_number VARCHAR(20) NOT NULL,
    table_id UUID REFERENCES restaurant.tables(id),
    customer_id UUID REFERENCES restaurant.customers(id),
    user_id UUID REFERENCES restaurant.users(id),
    status VARCHAR(50) DEFAULT 'pending',
    order_type VARCHAR(50) DEFAULT 'dine_in',
    order_source VARCHAR(50) DEFAULT 'pos', -- pos, online, phone, app
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    tips_amount DECIMAL(10,2) DEFAULT 0,
    delivery_fee DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50),
    payment_status VARCHAR(50) DEFAULT 'pending',
    estimated_preparation_time INTEGER,
    actual_preparation_time INTEGER,
    delivery_address TEXT,
    delivery_notes TEXT,
    customer_notes TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, order_number)
);

-- Items de órdenes
CREATE TABLE IF NOT EXISTS restaurant.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES restaurant.orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES restaurant.products(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    unit_cost DECIMAL(10,2),
    total_price DECIMAL(10,2) NOT NULL,
    modifications JSONB DEFAULT '[]', -- Para modificaciones del producto
    notes TEXT,
    preparation_status VARCHAR(50) DEFAULT 'pending', -- pending, preparing, ready, served
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ESQUEMA INTELLIGENCE (Inteligencia Nocturna y Activa)
-- =====================================================

-- MÓDULO 4: INFORMES Y ANALÍTICA
-- =====================================================

-- Insights diarios generados por IA nocturna
CREATE TABLE IF NOT EXISTS intelligence.daily_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    insight_date DATE NOT NULL,
    insight_type VARCHAR(50) NOT NULL, -- sales, products, customers, inventory
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority INTEGER DEFAULT 1, -- 1=high, 2=medium, 3=low
    metrics JSONB DEFAULT '{}',
    recommendations JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, insight_date, insight_type, title)
);

-- Métricas de ventas pre-calculadas
CREATE TABLE IF NOT EXISTS intelligence.sales_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    metric_date DATE NOT NULL,
    period_type VARCHAR(50) NOT NULL, -- daily, weekly, monthly
    total_sales DECIMAL(10,2) DEFAULT 0,
    total_orders INTEGER DEFAULT 0,
    average_ticket DECIMAL(10,2) DEFAULT 0,
    total_customers INTEGER DEFAULT 0,
    new_customers INTEGER DEFAULT 0,
    returning_customers INTEGER DEFAULT 0,
    peak_hour INTEGER,
    peak_hour_sales DECIMAL(10,2),
    top_selling_product_id UUID,
    top_selling_product_qty INTEGER,
    weather_condition VARCHAR(50),
    is_holiday BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, metric_date, period_type)
);

-- MÓDULO 5: ASESOR IA
-- =====================================================

-- Sugerencias estratégicas generadas por IA nocturna
CREATE TABLE IF NOT EXISTS intelligence.strategic_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    suggestion_date DATE NOT NULL,
    category VARCHAR(50) NOT NULL, -- pricing, staffing, inventory, marketing, operations
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    expected_impact VARCHAR(50), -- high, medium, low
    estimated_revenue_increase DECIMAL(10,2),
    implementation_difficulty VARCHAR(50), -- easy, medium, hard
    priority_score INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending', -- pending, implemented, dismissed
    implementation_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sugerencias de personal (staffing)
CREATE TABLE IF NOT EXISTS intelligence.staffing_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    suggestion_date DATE NOT NULL,
    day_of_week INTEGER NOT NULL, -- 1=Monday, 7=Sunday
    hour_range VARCHAR(20) NOT NULL, -- "14:00-16:00"
    suggested_servers INTEGER NOT NULL,
    suggested_kitchen_staff INTEGER NOT NULL,
    expected_orders INTEGER,
    expected_sales DECIMAL(10,2),
    confidence_level DECIMAL(5,2), -- 0-100%
    weather_factor BOOLEAN DEFAULT false,
    holiday_factor BOOLEAN DEFAULT false,
    event_factor BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, suggestion_date, day_of_week, hour_range)
);

-- Sugerencias de órdenes de compra
CREATE TABLE IF NOT EXISTS intelligence.purchase_order_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id) ON DELETE CASCADE,
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id),
    suggestion_date DATE NOT NULL,
    current_stock DECIMAL(10,3),
    suggested_quantity DECIMAL(10,3),
    consumption_velocity DECIMAL(10,3), -- unidades por día
    days_until_stockout INTEGER,
    suggested_supplier VARCHAR(255),
    estimated_cost DECIMAL(10,2),
    urgency_level VARCHAR(50), -- critical, high, medium, low
    status VARCHAR(50) DEFAULT 'pending', -- pending, ordered, dismissed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MÓDULO 8: AUDITORÍA Y SEGURIDAD
-- =====================================================

-- Registro de auditoría detallado
CREATE TABLE IF NOT EXISTS system.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES platform.clients(id),
    user_id UUID,
    user_type VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    risk_level VARCHAR(50) DEFAULT 'low', -- low, medium, high, critical
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alertas de seguridad
CREATE TABLE IF NOT EXISTS system.security_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES platform.clients(id),
    user_id UUID,
    alert_type VARCHAR(50) NOT NULL, -- fraud_detection, unusual_activity, security_breach
    severity VARCHAR(50) NOT NULL, -- low, medium, high, critical
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    status VARCHAR(50) DEFAULT 'open', -- open, investigating, resolved, false_positive
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID,
    resolution_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Configuraciones del sistema
CREATE TABLE IF NOT EXISTS system.configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES platform.clients(id),
    config_key VARCHAR(100) NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    is_global BOOLEAN DEFAULT false,
    is_encrypted BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, config_key)
);

-- Sesiones de usuario
CREATE TABLE IF NOT EXISTS system.user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    user_type VARCHAR(50) NOT NULL,
    client_id UUID REFERENCES platform.clients(id),
    session_token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ip_address INET,
    user_agent TEXT,
    device_fingerprint VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Jobs de inteligencia nocturna
CREATE TABLE IF NOT EXISTS intelligence.nightly_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES platform.clients(id),
    job_name VARCHAR(100) NOT NULL,
    job_type VARCHAR(50) NOT NULL, -- staffing_prediction, inventory_analysis, sales_insights, strategic_advisor
    execution_date DATE NOT NULL,
    execution_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'pending', -- pending, running, completed, failed
    duration_seconds INTEGER,
    records_processed INTEGER DEFAULT 0,
    error_message TEXT,
    output_summary JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ÍNDICES PARA OPTIMIZACIÓN DE RENDIMIENTO
-- =====================================================

-- Índices para platform
CREATE INDEX IF NOT EXISTS idx_clients_status ON platform.clients(status);
CREATE INDEX IF NOT EXISTS idx_clients_plan_type ON platform.clients(plan_type);
CREATE INDEX IF NOT EXISTS idx_client_modules_client_id ON platform.client_modules(client_id);

-- Índices para restaurant (módulos principales)
CREATE INDEX IF NOT EXISTS idx_users_client_id ON restaurant.users(client_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON restaurant.users(email);
CREATE INDEX IF NOT EXISTS idx_products_client_id ON restaurant.products(client_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON restaurant.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_available ON restaurant.products(is_available);

-- Índices para órdenes (crítico para rendimiento)
CREATE INDEX IF NOT EXISTS idx_orders_client_id ON restaurant.orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON restaurant.orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON restaurant.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON restaurant.orders(DATE(created_at));
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON restaurant.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON restaurant.order_items(product_id);

-- Índices para inventario
CREATE INDEX IF NOT EXISTS idx_ingredients_client_id ON restaurant.ingredients(client_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_ingredient_id ON restaurant.inventory_movements(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at ON restaurant.inventory_movements(created_at);
CREATE INDEX IF NOT EXISTS idx_recipes_product_id ON restaurant.recipes(product_id);

-- Índices para mesas y reservaciones
CREATE INDEX IF NOT EXISTS idx_tables_client_id ON restaurant.tables(client_id);
CREATE INDEX IF NOT EXISTS idx_tables_status ON restaurant.tables(status);
CREATE INDEX IF NOT EXISTS idx_reservations_date ON restaurant.reservations(reservation_date);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON restaurant.reservations(status);

-- Índices para CRM
CREATE INDEX IF NOT EXISTS idx_customers_client_id ON restaurant.customers(client_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON restaurant.customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON restaurant.customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_last_visit ON restaurant.customers(last_visit_at);

-- Índices para inteligencia
CREATE INDEX IF NOT EXISTS idx_daily_insights_client_date ON intelligence.daily_insights(client_id, insight_date);
CREATE INDEX IF NOT EXISTS idx_sales_metrics_client_date ON intelligence.sales_metrics(client_id, metric_date);
CREATE INDEX IF NOT EXISTS idx_strategic_suggestions_client_date ON intelligence.strategic_suggestions(client_id, suggestion_date);
CREATE INDEX IF NOT EXISTS idx_staffing_suggestions_client_date ON intelligence.staffing_suggestions(client_id, suggestion_date);

-- Índices para system/auditoría
CREATE INDEX IF NOT EXISTS idx_audit_log_client_id ON system.audit_log(client_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON system.audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON system.audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_security_alerts_client_id ON system.security_alerts(client_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON system.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON system.user_sessions(session_token);

-- =====================================================
-- TRIGGERS Y FUNCIONES
-- =====================================================

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Aplicar triggers de updated_at
CREATE TRIGGER IF NOT EXISTS update_clients_updated_at 
    BEFORE UPDATE ON platform.clients FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_users_updated_at 
    BEFORE UPDATE ON restaurant.users FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_products_updated_at 
    BEFORE UPDATE ON restaurant.products FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_categories_updated_at 
    BEFORE UPDATE ON restaurant.categories FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_ingredients_updated_at 
    BEFORE UPDATE ON restaurant.ingredients FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_tables_updated_at 
    BEFORE UPDATE ON restaurant.tables FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_customers_updated_at 
    BEFORE UPDATE ON restaurant.customers FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_orders_updated_at 
    BEFORE UPDATE ON restaurant.orders FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_configurations_updated_at 
    BEFORE UPDATE ON system.configurations FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Función para deducir inventario automáticamente
CREATE OR REPLACE FUNCTION deduct_inventory_on_order()
RETURNS TRIGGER AS $$
DECLARE
    recipe_record RECORD;
BEGIN
    -- Solo ejecutar cuando la orden cambia de estado a 'preparing' o 'ready'
    IF NEW.status IN ('preparing', 'ready') AND OLD.status = 'pending' THEN
        -- Para cada item en la orden
        FOR recipe_record IN 
            SELECT r.ingredient_id, r.quantity_needed, oi.quantity
            FROM restaurant.order_items oi
            JOIN restaurant.recipes r ON oi.product_id = r.product_id
            WHERE oi.order_id = NEW.id
        LOOP
            -- Deducir del inventario
            UPDATE restaurant.ingredients 
            SET current_stock = current_stock - (recipe_record.quantity_needed * recipe_record.quantity)
            WHERE id = recipe_record.ingredient_id AND client_id = NEW.client_id;
            
            -- Registrar movimiento de inventario
            INSERT INTO restaurant.inventory_movements (
                client_id, ingredient_id, movement_type, quantity, 
                reference_id, reference_type, created_at
            ) VALUES (
                NEW.client_id, recipe_record.ingredient_id, 'usage', 
                -(recipe_record.quantity_needed * recipe_record.quantity),
                NEW.id, 'order', NOW()
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Aplicar trigger de deducción de inventario
CREATE TRIGGER IF NOT EXISTS deduct_inventory_on_order_status_change
    AFTER UPDATE ON restaurant.orders FOR EACH ROW
    EXECUTE FUNCTION deduct_inventory_on_order();

-- =====================================================
-- DATOS INICIALES (SEED DATA)
-- =====================================================

-- Insertar módulos disponibles
INSERT INTO platform.available_modules (name, code, description, icon, has_night_intelligence, has_active_intelligence) VALUES 
('Punto de Venta (POS)', 'pos', 'Interfaz rápida y confiable para toma de pedidos y facturación', '💳', false, true),
('Gestión de Usuarios y Caja', 'users_cash', 'Control de equipo y dinero con cierres de caja', '👥', true, false),
('Inventario y Costos', 'inventory', 'Control total de costos y inventario automatizado', '📦', true, false),
('Informes y Analítica', 'reports', 'Decisiones basadas en datos con gráficos claros', '📈', true, false),
('Asesor IA', 'ai_advisor', 'Consultor personal inteligente con consejos proactivos', '🤖', true, false),
('Gestión de Mesas', 'tables', 'Mapa digital del restaurante con estado en tiempo real', '🪑', false, true),
('CRM y Lealtad', 'crm', 'Convierte clientes en fanáticos con programa de puntos', '❤️', true, false),
('Auditoría y Seguridad', 'audit', 'Registro inborrable de acciones con prevención de fraudes', '🔒', false, true)
ON CONFLICT (code) DO NOTHING;

-- Insertar límites de planes
INSERT INTO platform.plan_limits (plan_type, limit_type, limit_value) VALUES 
('basico', 'products', 20),
('basico', 'customers', 50),
('basico', 'users', 2),
('basico', 'modules', 3),
('emprendedor', 'products', 40),
('emprendedor', 'customers', 100),
('emprendedor', 'users', 5),
('emprendedor', 'modules', 5),
('profesional', 'products', 60),
('profesional', 'customers', 200),
('profesional', 'users', 8),
('profesional', 'modules', 8)
ON CONFLICT (plan_type, limit_type) DO NOTHING;

-- =====================================================
-- COMENTARIOS FINALES
-- =====================================================

-- Este esquema incluye:
-- 1. Módulo POS con inteligencia activa para sugerencias de venta
-- 2. Módulo de Usuarios y Caja con inteligencia nocturna para predicción de personal
-- 3. Módulo de Inventario con inteligencia nocturna para órdenes de compra
-- 4. Módulo de Informes con generación automática de insights
-- 5. Módulo de Asesor IA con sugerencias estratégicas
-- 6. Módulo de Gestión de Mesas con cálculo de tiempos en tiempo real
-- 7. Módulo CRM con segmentación automática de clientes
-- 8. Módulo de Auditoría con detección automática de fraudes

-- La arquitectura separa claramente:
-- - platform: Datos del superadmin y configuración de clientes
-- - restaurant: Datos operativos específicos de cada restaurante
-- - intelligence: Datos generados por IA nocturna y activa
-- - system: Auditoría, configuración y seguridad

-- Optimizada para rendimiento con índices estratégicos
-- Incluye triggers para automatización de procesos críticos
-- Preparada para escalabilidad multi-tenant