-- ==========================================
-- MIGRACIÓN 005: SISTEMA DE SOCIOS Y COMISIONES MULTINIVEL
-- Fecha: 2025-09-04
-- Descripción: Sistema completo de socios con comisiones multinivel
-- ==========================================

-- ==========================================
-- 1. TABLA DE SOCIOS
-- ==========================================

CREATE TABLE IF NOT EXISTS platform.partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_code VARCHAR(20) UNIQUE NOT NULL, -- Código único del socio
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    document_type VARCHAR(20), -- CC, NIT, CE, etc.
    document_number VARCHAR(50),
    
    -- Información de contacto
    address TEXT,
    city VARCHAR(100),
    department VARCHAR(100),
    country VARCHAR(100) DEFAULT 'Colombia',
    
    -- Estructura jerárquica
    parent_partner_id UUID REFERENCES platform.partners(id), -- Socio que lo refirió
    level INTEGER DEFAULT 1, -- Nivel en la estructura (1=directo, 2=segundo nivel, etc.)
    referral_chain TEXT[], -- Array de IDs de la cadena completa de referidos
    
    -- Configuración de comisiones
    commission_rate_direct DECIMAL(5,2) DEFAULT 15.00, -- % comisión clientes directos
    commission_rate_level2 DECIMAL(5,2) DEFAULT 5.00,  -- % comisión segundo nivel
    commission_rate_level3 DECIMAL(5,2) DEFAULT 2.00,  -- % comisión tercer nivel
    max_commission_levels INTEGER DEFAULT 3,
    
    -- Estado del socio
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'pending')),
    verification_status VARCHAR(20) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    
    -- Información bancaria para pagos
    bank_name VARCHAR(100),
    bank_account_type VARCHAR(20), -- savings, checking
    bank_account_number VARCHAR(50),
    bank_account_holder VARCHAR(255),
    
    -- Métricas del socio
    total_clients_referred INTEGER DEFAULT 0,
    total_commission_earned DECIMAL(12,2) DEFAULT 0,
    current_month_commission DECIMAL(10,2) DEFAULT 0,
    
    -- Fechas
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP,
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 2. TABLA DE CLIENTES CON REFERIDO
-- ==========================================

-- Agregar columnas de referido a la tabla de clientes existente
ALTER TABLE platform.clients 
ADD COLUMN IF NOT EXISTS referred_by_partner_id UUID REFERENCES platform.partners(id),
ADD COLUMN IF NOT EXISTS referral_code VARCHAR(20),
ADD COLUMN IF NOT EXISTS referral_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS commission_eligible BOOLEAN DEFAULT true;

-- ==========================================
-- 3. TABLA DE COMISIONES
-- ==========================================

CREATE TABLE IF NOT EXISTS platform.commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Relaciones
    partner_id UUID NOT NULL REFERENCES platform.partners(id),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    referred_by_partner_id UUID REFERENCES platform.partners(id), -- Socio que trajo el cliente
    
    -- Detalles de la comisión
    commission_type VARCHAR(20) NOT NULL CHECK (commission_type IN ('direct', 'level2', 'level3', 'bonus')),
    level INTEGER NOT NULL DEFAULT 1, -- Nivel de la comisión
    
    -- Cálculos financieros
    base_amount DECIMAL(10,2) NOT NULL, -- Monto base sobre el cual se calcula
    commission_rate DECIMAL(5,2) NOT NULL, -- Porcentaje aplicado
    commission_amount DECIMAL(10,2) NOT NULL, -- Monto de la comisión
    
    -- Período de la comisión
    period_type VARCHAR(20) DEFAULT 'monthly' CHECK (period_type IN ('monthly', 'annual', 'one_time')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Estado de la comisión
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'cancelled')),
    
    -- Información de pago
    paid_at TIMESTAMP,
    payment_reference VARCHAR(100),
    payment_method VARCHAR(50),
    
    -- Auditoría
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_by UUID, -- ID del admin que aprobó
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 4. TABLA DE CÓDIGOS DE DESCUENTO
-- ==========================================

CREATE TABLE IF NOT EXISTS platform.partner_discount_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID NOT NULL REFERENCES platform.partners(id),
    
    -- Código de descuento
    code VARCHAR(20) UNIQUE NOT NULL,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
    discount_value DECIMAL(10,2) NOT NULL,
    
    -- Validez del código
    valid_from DATE NOT NULL,
    valid_until DATE NOT NULL,
    max_uses INTEGER DEFAULT NULL, -- NULL = ilimitado
    current_uses INTEGER DEFAULT 0,
    
    -- Restricciones
    min_plan_value DECIMAL(10,2) DEFAULT 0,
    applicable_modules TEXT[], -- Array de módulos aplicables
    
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 5. TABLA DE PAGOS DE COMISIONES
-- ==========================================

CREATE TABLE IF NOT EXISTS platform.commission_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID NOT NULL REFERENCES platform.partners(id),
    
    -- Período del pago
    payment_period_start DATE NOT NULL,
    payment_period_end DATE NOT NULL,
    
    -- Detalles del pago
    total_commission DECIMAL(12,2) NOT NULL,
    tax_withheld DECIMAL(10,2) DEFAULT 0,
    net_payment DECIMAL(12,2) NOT NULL,
    
    -- Información bancaria del pago
    payment_method VARCHAR(50) NOT NULL, -- transfer, check, paypal, etc.
    bank_reference VARCHAR(100),
    
    -- Estado
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'failed')),
    
    -- Metadatos
    processed_by UUID, -- Admin que procesó el pago
    processed_at TIMESTAMP,
    paid_at TIMESTAMP,
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 6. ÍNDICES PARA PERFORMANCE
-- ==========================================

-- Partners
CREATE INDEX IF NOT EXISTS idx_partners_parent ON platform.partners(parent_partner_id);
CREATE INDEX IF NOT EXISTS idx_partners_code ON platform.partners(partner_code);
CREATE INDEX IF NOT EXISTS idx_partners_email ON platform.partners(email);
CREATE INDEX IF NOT EXISTS idx_partners_status ON platform.partners(status);
CREATE INDEX IF NOT EXISTS idx_partners_level ON platform.partners(level);

-- Clients referral
CREATE INDEX IF NOT EXISTS idx_clients_referred_by ON platform.clients(referred_by_partner_id);
CREATE INDEX IF NOT EXISTS idx_clients_referral_code ON platform.clients(referral_code);

-- Commissions
CREATE INDEX IF NOT EXISTS idx_commissions_partner ON platform.commissions(partner_id);
CREATE INDEX IF NOT EXISTS idx_commissions_client ON platform.commissions(client_id);
CREATE INDEX IF NOT EXISTS idx_commissions_period ON platform.commissions(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_commissions_status ON platform.commissions(status);

-- Discount codes
CREATE INDEX IF NOT EXISTS idx_discount_codes_partner ON platform.partner_discount_codes(partner_id);
CREATE INDEX IF NOT EXISTS idx_discount_codes_code ON platform.partner_discount_codes(code);
CREATE INDEX IF NOT EXISTS idx_discount_codes_validity ON platform.partner_discount_codes(valid_from, valid_until);

-- Commission payments
CREATE INDEX IF NOT EXISTS idx_commission_payments_partner ON platform.commission_payments(partner_id);
CREATE INDEX IF NOT EXISTS idx_commission_payments_period ON platform.commission_payments(payment_period_start, payment_period_end);

-- ==========================================
-- 7. TRIGGERS PARA ACTUALIZACIÓN AUTOMÁTICA
-- ==========================================

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_partner_timestamp() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_partners_updated_at 
    BEFORE UPDATE ON platform.partners 
    FOR EACH ROW EXECUTE FUNCTION update_partner_timestamp();

CREATE TRIGGER trigger_commissions_updated_at 
    BEFORE UPDATE ON platform.commissions 
    FOR EACH ROW EXECUTE FUNCTION update_partner_timestamp();

CREATE TRIGGER trigger_discount_codes_updated_at 
    BEFORE UPDATE ON platform.partner_discount_codes 
    FOR EACH ROW EXECUTE FUNCTION update_partner_timestamp();

CREATE TRIGGER trigger_commission_payments_updated_at 
    BEFORE UPDATE ON platform.commission_payments 
    FOR EACH ROW EXECUTE FUNCTION update_partner_timestamp();

-- ==========================================
-- 8. FUNCIÓN PARA CALCULAR COMISIONES
-- ==========================================

CREATE OR REPLACE FUNCTION calculate_partner_commissions(
    p_client_id UUID,
    p_monthly_revenue DECIMAL(10,2)
) RETURNS JSONB AS $$
DECLARE
    client_record RECORD;
    partner_record RECORD;
    commission_record RECORD;
    partner_chain UUID[];
    current_partner UUID;
    commission_level INTEGER;
    commission_rate DECIMAL(5,2);
    commission_amount DECIMAL(10,2);
    total_commissions DECIMAL(10,2) := 0;
    result JSONB := '{"commissions": []}'::jsonb;
BEGIN
    -- Obtener el cliente
    SELECT * INTO client_record 
    FROM platform.clients 
    WHERE id = p_client_id;
    
    -- Verificar si el cliente tiene un socio referidor
    IF client_record.referred_by_partner_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', true,
            'message', 'Cliente sin referidor, no hay comisiones',
            'total_commissions', 0
        );
    END IF;
    
    -- Construir la cadena de socios
    current_partner := client_record.referred_by_partner_id;
    commission_level := 1;
    
    WHILE current_partner IS NOT NULL AND commission_level <= 3 LOOP
        -- Obtener datos del socio actual
        SELECT * INTO partner_record 
        FROM platform.partners 
        WHERE id = current_partner AND status = 'active';
        
        IF partner_record IS NOT NULL THEN
            -- Determinar la tasa de comisión según el nivel
            IF commission_level = 1 THEN
                commission_rate := partner_record.commission_rate_direct;
            ELSIF commission_level = 2 THEN
                commission_rate := partner_record.commission_rate_level2;
            ELSIF commission_level = 3 THEN
                commission_rate := partner_record.commission_rate_level3;
            END IF;
            
            -- Calcular monto de comisión
            commission_amount := p_monthly_revenue * (commission_rate / 100);
            
            -- Insertar/actualizar comisión
            INSERT INTO platform.commissions (
                partner_id,
                client_id,
                referred_by_partner_id,
                commission_type,
                level,
                base_amount,
                commission_rate,
                commission_amount,
                period_start,
                period_end,
                status
            ) VALUES (
                current_partner,
                p_client_id,
                client_record.referred_by_partner_id,
                CASE 
                    WHEN commission_level = 1 THEN 'direct'
                    WHEN commission_level = 2 THEN 'level2'
                    WHEN commission_level = 3 THEN 'level3'
                END,
                commission_level,
                p_monthly_revenue,
                commission_rate,
                commission_amount,
                DATE_TRUNC('month', CURRENT_DATE),
                DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day',
                'pending'
            ) ON CONFLICT (partner_id, client_id, period_start) 
            DO UPDATE SET
                commission_amount = EXCLUDED.commission_amount,
                updated_at = CURRENT_TIMESTAMP;
            
            total_commissions := total_commissions + commission_amount;
            
            -- Agregar a resultado
            result := jsonb_set(
                result,
                ARRAY['commissions', commission_level::text],
                jsonb_build_object(
                    'partner_id', current_partner,
                    'partner_name', partner_record.full_name,
                    'level', commission_level,
                    'rate', commission_rate,
                    'amount', commission_amount
                )
            );
            
            -- Subir al siguiente nivel
            current_partner := partner_record.parent_partner_id;
            commission_level := commission_level + 1;
        ELSE
            EXIT;
        END IF;
    END LOOP;
    
    result := jsonb_set(result, '{total_commissions}', to_jsonb(total_commissions));
    result := jsonb_set(result, '{success}', 'true'::jsonb);
    
    RETURN result;
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'total_commissions', 0
        );
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- 9. FUNCIÓN PARA GENERAR CÓDIGO DE SOCIO
-- ==========================================

CREATE OR REPLACE FUNCTION generate_partner_code() RETURNS TEXT AS $$
DECLARE
    new_code TEXT;
    code_exists BOOLEAN := TRUE;
BEGIN
    WHILE code_exists LOOP
        -- Generar código: GP + 6 dígitos aleatorios
        new_code := 'GP' || LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
        
        -- Verificar si existe
        SELECT EXISTS(SELECT 1 FROM platform.partners WHERE partner_code = new_code) INTO code_exists;
    END LOOP;
    
    RETURN new_code;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- 10. DATOS INICIALES
-- ==========================================

-- Socio principal (Emma - SuperAdmin)
INSERT INTO platform.partners (
    partner_code,
    full_name,
    email,
    phone,
    document_type,
    document_number,
    level,
    commission_rate_direct,
    commission_rate_level2,
    commission_rate_level3,
    status,
    verification_status,
    verified_at
) VALUES (
    'GP000001',
    'Emma Rodriguez - SuperAdmin',
    'emma@gastropyme.com',
    '+57 300 123 4567',
    'CC',
    '12345678',
    0, -- Nivel 0 = SuperAdmin
    0, -- No recibe comisiones
    0,
    0,
    'active',
    'verified',
    CURRENT_TIMESTAMP
) ON CONFLICT (email) DO NOTHING;

-- ==========================================
-- VERIFICACIÓN DE MIGRACIÓN
-- ==========================================

DO $$
DECLARE
    tables_created INTEGER;
    functions_created INTEGER;
BEGIN
    -- Contar tablas creadas
    SELECT COUNT(*) INTO tables_created 
    FROM information_schema.tables 
    WHERE table_schema = 'platform' 
    AND table_name IN ('partners', 'commissions', 'partner_discount_codes', 'commission_payments');
    
    -- Contar funciones creadas
    SELECT COUNT(*) INTO functions_created 
    FROM pg_proc 
    WHERE proname IN ('calculate_partner_commissions', 'generate_partner_code');
    
    IF tables_created >= 4 AND functions_created >= 2 THEN
        RAISE NOTICE '✅ Migración 005 completada correctamente. Tablas: %, Funciones: %', tables_created, functions_created;
    ELSE
        RAISE EXCEPTION '❌ Error en migración 005. Tablas: %, Funciones: %', tables_created, functions_created;
    END IF;
END $$;