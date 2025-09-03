-- ==========================================
-- MIGRACIÓN 001: CREAR SCHEMA PLATFORM
-- Fecha: 2025-09-01
-- Descripción: Crear estructura base multi-tenant
-- ==========================================

-- Crear schema platform si no existe
CREATE SCHEMA IF NOT EXISTS platform;

-- ==========================================
-- TABLA: platform.clients
-- ==========================================
CREATE TABLE IF NOT EXISTS platform.clients (
    id SERIAL PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL,
    subdomain VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    address TEXT,
    logo_url VARCHAR(500),
    
    -- Configuración de tema
    theme_config JSONB DEFAULT '{
        "primary_color": "#4f46e5",
        "secondary_color": "#10b981",
        "accent_color": "#f59e0b",
        "logo_position": "left",
        "custom_css": ""
    }'::jsonb,
    
    -- Módulos activos
    active_modules JSONB NOT NULL DEFAULT '["dashboard"]'::jsonb,
    
    -- Plan y facturación
    plan_type VARCHAR(50) DEFAULT 'basic',
    monthly_price DECIMAL(10,2) DEFAULT 29.99,
    billing_cycle VARCHAR(20) DEFAULT 'monthly',
    
    -- Estado
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Metadatos
    metadata JSONB DEFAULT '{
        "industry": "restaurant",
        "employees_count": null,
        "tables_count": null,
        "setup_completed": false,
        "onboarding_step": 1
    }'::jsonb,
    
    CONSTRAINT valid_subdomain CHECK (subdomain ~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$'),
    CONSTRAINT valid_status CHECK (status IN ('active', 'suspended', 'cancelled', 'trial')),
    CONSTRAINT valid_plan CHECK (plan_type IN ('basic', 'pro', 'enterprise', 'custom'))
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_clients_subdomain ON platform.clients(subdomain);
CREATE INDEX IF NOT EXISTS idx_clients_status ON platform.clients(status);
CREATE INDEX IF NOT EXISTS idx_clients_created ON platform.clients(created_at);
CREATE INDEX IF NOT EXISTS idx_clients_active_modules ON platform.clients USING GIN (active_modules);

-- ==========================================
-- TABLA: platform.client_users
-- ==========================================
CREATE TABLE IF NOT EXISTS platform.client_users (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES platform.clients(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'admin',
    
    -- Permisos específicos por módulo
    permissions JSONB DEFAULT '{
        "pos": ["read", "write"],
        "caja": ["read", "write"],
        "inventario": ["read", "write"],
        "crm": ["read", "write"],
        "mesas": ["read", "write"],
        "usuarios": ["read"],
        "reportes": ["read"]
    }'::jsonb,
    
    -- Estado y metadatos
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(client_id, email),
    CONSTRAINT valid_role CHECK (role IN ('admin', 'manager', 'employee', 'viewer'))
);

CREATE INDEX IF NOT EXISTS idx_client_users_client ON platform.client_users(client_id);
CREATE INDEX IF NOT EXISTS idx_client_users_email ON platform.client_users(client_id, email);
CREATE INDEX IF NOT EXISTS idx_client_users_active ON platform.client_users(is_active);

-- ==========================================
-- TABLA: platform.subscriptions
-- ==========================================
CREATE TABLE IF NOT EXISTS platform.subscriptions (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES platform.clients(id) ON DELETE CASCADE,
    plan_name VARCHAR(100) NOT NULL,
    modules JSONB NOT NULL DEFAULT '[]'::jsonb,
    
    -- Precios
    base_price DECIMAL(10,2) NOT NULL DEFAULT 29.99,
    module_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_percent DECIMAL(5,2) DEFAULT 0.00,
    total_price DECIMAL(10,2) NOT NULL,
    
    -- Fechas
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    next_billing_date DATE NOT NULL,
    trial_ends_at DATE,
    
    -- Estado
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_subscription_status CHECK (status IN ('active', 'cancelled', 'suspended', 'expired', 'trial'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_client ON platform.subscriptions(client_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON platform.subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_billing_date ON platform.subscriptions(next_billing_date);

-- ==========================================
-- TABLA: platform.audit_logs  
-- ==========================================
CREATE TABLE IF NOT EXISTS platform.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES platform.clients(id) ON DELETE SET NULL,
    user_id INTEGER REFERENCES platform.client_users(id) ON DELETE SET NULL,
    
    -- Acción realizada
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    
    -- Detalles del cambio
    old_values JSONB,
    new_values JSONB,
    
    -- Metadatos de la sesión
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(255),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT valid_action CHECK (action IN (
        'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 
        'PASSWORD_RESET', 'PERMISSION_CHANGE', 'STATUS_CHANGE'
    ))
);

CREATE INDEX IF NOT EXISTS idx_audit_client_date ON platform.audit_logs(client_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_action ON platform.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_user ON platform.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON platform.audit_logs(entity_type, entity_id);

-- ==========================================
-- TABLA: platform.system_settings
-- ==========================================
CREATE TABLE IF NOT EXISTS platform.system_settings (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    is_public BOOLEAN DEFAULT false,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Configuraciones iniciales del sistema
INSERT INTO platform.system_settings (key, value, description, is_public) VALUES 
('available_modules', '["pos", "caja", "inventario", "crm", "mesas", "usuarios", "reportes"]', 'Módulos disponibles en el sistema', true),
('default_theme', '{"primary_color": "#4f46e5", "secondary_color": "#10b981"}', 'Tema por defecto para nuevos clientes', true),
('pricing_plans', '{
    "basic": {"price": 29.99, "modules": 3, "users": 5},
    "pro": {"price": 59.99, "modules": 6, "users": 15},
    "enterprise": {"price": 99.99, "modules": -1, "users": -1}
}', 'Planes de precios disponibles', true),
('maintenance_mode', 'false', 'Modo mantenimiento del sistema', false)
ON CONFLICT (key) DO NOTHING;

-- ==========================================
-- FUNCIONES DE UTILIDAD
-- ==========================================

-- Función para obtener cliente por subdominio
CREATE OR REPLACE FUNCTION get_client_by_subdomain(p_subdomain TEXT)
RETURNS TABLE (
    client_id INTEGER,
    business_name VARCHAR(255),
    active_modules JSONB,
    theme_config JSONB,
    status VARCHAR(20)
) AS $$
BEGIN
    RETURN QUERY
    SELECT c.id, c.business_name, c.active_modules, c.theme_config, c.status
    FROM platform.clients c
    WHERE c.subdomain = p_subdomain AND c.status = 'active';
END;
$$ LANGUAGE plpgsql;

-- Función para validar módulo activo
CREATE OR REPLACE FUNCTION client_has_module(p_client_id INTEGER, p_module TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    modules JSONB;
BEGIN
    SELECT active_modules INTO modules 
    FROM platform.clients 
    WHERE id = p_client_id AND status = 'active';
    
    IF modules IS NULL THEN
        RETURN false;
    END IF;
    
    RETURN modules ? p_module;
END;
$$ LANGUAGE plpgsql;

-- Función para registrar auditoría
CREATE OR REPLACE FUNCTION log_audit(
    p_client_id INTEGER,
    p_user_id INTEGER,
    p_action VARCHAR(100),
    p_entity_type VARCHAR(50) DEFAULT NULL,
    p_entity_id INTEGER DEFAULT NULL,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL,
    p_ip_address INET DEFAULT NULL
) RETURNS BIGINT AS $$
DECLARE
    log_id BIGINT;
BEGIN
    INSERT INTO platform.audit_logs (
        client_id, user_id, action, entity_type, entity_id,
        old_values, new_values, ip_address
    ) VALUES (
        p_client_id, p_user_id, p_action, p_entity_type, p_entity_id,
        p_old_values, p_new_values, p_ip_address
    ) RETURNING id INTO log_id;
    
    RETURN log_id;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- TRIGGERS
-- ==========================================

-- Trigger para updated_at automático
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger a tablas que lo necesiten
CREATE TRIGGER update_clients_updated_at 
    BEFORE UPDATE ON platform.clients 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_client_users_updated_at 
    BEFORE UPDATE ON platform.client_users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at 
    BEFORE UPDATE ON platform.subscriptions 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==========================================
-- DATOS DE PRUEBA (SOLO PARA DESARROLLO)
-- ==========================================

-- Cliente de prueba: Panadería (ya creado via SuperAdmin)
INSERT INTO platform.clients (
    business_name, subdomain, email, phone, address,
    active_modules, plan_type, monthly_price,
    theme_config, metadata, status
) VALUES (
    'Panadería Demo', 'panaderia', 'panaderia@gastropyme.com', '+34 123 456 789',
    'Calle Principal 123, Madrid',
    '["dashboard", "pos", "caja", "inventario"]'::jsonb,
    'pro', 59.99,
    '{"primary_color": "#d97706", "secondary_color": "#92400e", "logo_position": "left"}'::jsonb,
    '{"industry": "bakery", "employees_count": 8, "tables_count": 6, "setup_completed": true}'::jsonb,
    'active'
) ON CONFLICT (subdomain) DO NOTHING;

-- Usuario administrador para el cliente de prueba
INSERT INTO platform.client_users (
    client_id, email, password_hash, full_name, role, permissions
) VALUES (
    (SELECT id FROM platform.clients WHERE subdomain = 'panaderia'),
    'panaderia@gastropyme.com',
    '$2b$10$dummyhashfordev', -- En producción: hash real
    'Admin Panadería',
    'admin',
    '{"pos": ["read", "write", "admin"], "caja": ["read", "write", "admin"], "inventario": ["read", "write", "admin"], "dashboard": ["read", "write", "admin"]}'::jsonb
) ON CONFLICT (client_id, email) DO NOTHING;

-- ==========================================
-- VERIFICACIÓN DE MIGRACIÓN
-- ==========================================

-- Verificar que todas las tablas se crearon correctamente
DO $$
DECLARE
    table_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'platform';
    
    IF table_count >= 5 THEN
        RAISE NOTICE '✅ Migración 001 completada correctamente. Tablas creadas: %', table_count;
    ELSE
        RAISE EXCEPTION '❌ Error en migración 001. Solo % tablas creadas', table_count;
    END IF;
END $$;