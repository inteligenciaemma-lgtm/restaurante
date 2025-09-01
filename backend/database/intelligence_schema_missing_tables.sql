-- ===================================================================
-- GASTROPYME - INTELLIGENCE SCHEMA - MISSING TABLES
-- Fase 3: Inteligencia Nocturna - Tablas Faltantes
-- Desarrollador B - Septiembre 2025
-- ===================================================================

-- Conectar a la base de datos
\c restaurante_db;

-- ===================================================================
-- 1. STAFFING SUGGESTIONS - Para predicciones de personal
-- ===================================================================
CREATE TABLE IF NOT EXISTS restaurant.staffing_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    prediction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    day_of_week INTEGER NOT NULL, -- 1=Monday, 7=Sunday
    hour_range VARCHAR(20) NOT NULL, -- e.g., "12:00-14:00"
    suggested_staff_count INTEGER NOT NULL,
    predicted_orders INTEGER NOT NULL,
    predicted_revenue DECIMAL(12,2) NOT NULL,
    confidence_score DECIMAL(3,2) NOT NULL DEFAULT 0.5, -- 0.0 to 1.0
    historical_avg_staff INTEGER,
    recommendation_reason TEXT,
    is_special_event BOOLEAN DEFAULT FALSE,
    special_event_description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes para performance
CREATE INDEX idx_staffing_suggestions_client_date ON restaurant.staffing_suggestions(client_id, prediction_date);
CREATE INDEX idx_staffing_suggestions_day_hour ON restaurant.staffing_suggestions(day_of_week, hour_range);

-- ===================================================================
-- 2. PURCHASE ORDER SUGGESTIONS - Para sugerencias de compra
-- ===================================================================
CREATE TABLE IF NOT EXISTS restaurant.purchase_order_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id),
    suggestion_date DATE NOT NULL DEFAULT CURRENT_DATE,
    current_stock DECIMAL(10,2) NOT NULL,
    minimum_stock DECIMAL(10,2) NOT NULL,
    suggested_quantity DECIMAL(10,2) NOT NULL,
    suggested_supplier VARCHAR(255),
    estimated_cost DECIMAL(10,2),
    urgency_level VARCHAR(20) NOT NULL DEFAULT 'normal', -- critical, high, normal, low
    days_until_stockout INTEGER,
    predicted_consumption_7days DECIMAL(10,2),
    predicted_consumption_30days DECIMAL(10,2),
    confidence_score DECIMAL(3,2) NOT NULL DEFAULT 0.5,
    seasonal_factor DECIMAL(3,2) DEFAULT 1.0,
    trend_factor VARCHAR(20) DEFAULT 'stable', -- increasing, stable, decreasing
    recommendation_reason TEXT,
    auto_order_eligible BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes para performance
CREATE INDEX idx_purchase_suggestions_client_date ON restaurant.purchase_order_suggestions(client_id, suggestion_date);
CREATE INDEX idx_purchase_suggestions_ingredient ON restaurant.purchase_order_suggestions(ingredient_id);
CREATE INDEX idx_purchase_suggestions_urgency ON restaurant.purchase_order_suggestions(urgency_level);

-- ===================================================================
-- 3. DAILY INSIGHTS - Para insights automáticos diarios
-- ===================================================================
CREATE TABLE IF NOT EXISTS restaurant.daily_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    insight_date DATE NOT NULL DEFAULT CURRENT_DATE,
    insight_type VARCHAR(50) NOT NULL, -- revenue, inventory, customers, operations
    insight_category VARCHAR(50) NOT NULL, -- trend, alert, opportunity, achievement
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    metric_value DECIMAL(15,2),
    metric_change DECIMAL(10,2), -- percentage change
    metric_comparison_period VARCHAR(50), -- vs_yesterday, vs_last_week, vs_last_month
    priority_score INTEGER DEFAULT 5, -- 1-10, 10 = highest priority
    is_actionable BOOLEAN DEFAULT TRUE,
    suggested_action TEXT,
    impact_level VARCHAR(20) DEFAULT 'medium', -- low, medium, high, critical
    
    -- Datos adicionales en formato JSON
    additional_data JSONB,
    
    -- Métricas específicas
    revenue_impact DECIMAL(10,2),
    cost_impact DECIMAL(10,2),
    efficiency_impact DECIMAL(5,2), -- percentage
    
    -- Estado del insight
    is_read BOOLEAN DEFAULT FALSE,
    is_acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMP,
    acknowledged_by UUID, -- user_id
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes para performance
CREATE INDEX idx_daily_insights_client_date ON restaurant.daily_insights(client_id, insight_date);
CREATE INDEX idx_daily_insights_type ON restaurant.daily_insights(insight_type);
CREATE INDEX idx_daily_insights_priority ON restaurant.daily_insights(priority_score DESC);
CREATE INDEX idx_daily_insights_unread ON restaurant.daily_insights(is_read) WHERE is_read = FALSE;

-- ===================================================================
-- 4. STRATEGIC SUGGESTIONS - Para recomendaciones estratégicas
-- ===================================================================
CREATE TABLE IF NOT EXISTS restaurant.strategic_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    suggestion_date DATE NOT NULL DEFAULT CURRENT_DATE,
    strategy_type VARCHAR(50) NOT NULL, -- growth, efficiency, cost_reduction, revenue
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    expected_impact TEXT,
    implementation_effort VARCHAR(20) DEFAULT 'medium', -- low, medium, high
    expected_roi DECIMAL(5,2), -- percentage
    timeframe_days INTEGER,
    priority_level INTEGER DEFAULT 5, -- 1-10
    
    -- Métricas de soporte
    data_points_analyzed INTEGER,
    confidence_level DECIMAL(3,2) DEFAULT 0.5,
    risk_assessment VARCHAR(20) DEFAULT 'medium', -- low, medium, high
    
    -- Implementación
    is_implemented BOOLEAN DEFAULT FALSE,
    implemented_at TIMESTAMP,
    implementation_notes TEXT,
    actual_impact_measured DECIMAL(5,2), -- percentage
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes para performance
CREATE INDEX idx_strategic_suggestions_client ON restaurant.strategic_suggestions(client_id);
CREATE INDEX idx_strategic_suggestions_priority ON restaurant.strategic_suggestions(priority_level DESC);
CREATE INDEX idx_strategic_suggestions_type ON restaurant.strategic_suggestions(strategy_type);

-- ===================================================================
-- 5. CRM AUDIT SUGGESTIONS - Para auditoría de CRM
-- ===================================================================
CREATE TABLE IF NOT EXISTS restaurant.crm_audit_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    customer_id UUID REFERENCES restaurant.customers(id),
    audit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    audit_type VARCHAR(50) NOT NULL, -- retention, reactivation, loyalty, acquisition
    customer_segment VARCHAR(50), -- new, regular, vip, dormant, at_risk
    
    -- Métricas del cliente
    customer_value_score DECIMAL(5,2),
    days_since_last_visit INTEGER,
    total_visits INTEGER,
    total_spent DECIMAL(12,2),
    average_order_value DECIMAL(10,2),
    
    -- Sugerencias
    suggested_action VARCHAR(100) NOT NULL,
    action_description TEXT,
    expected_outcome TEXT,
    campaign_type VARCHAR(50), -- email, sms, discount, loyalty_points
    discount_percentage DECIMAL(5,2),
    loyalty_points_award INTEGER,
    
    -- Seguimiento
    action_taken BOOLEAN DEFAULT FALSE,
    action_taken_at TIMESTAMP,
    result_measured BOOLEAN DEFAULT FALSE,
    result_outcome VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes para performance
CREATE INDEX idx_crm_audit_suggestions_client ON restaurant.crm_audit_suggestions(client_id);
CREATE INDEX idx_crm_audit_suggestions_customer ON restaurant.crm_audit_suggestions(customer_id);
CREATE INDEX idx_crm_audit_suggestions_type ON restaurant.crm_audit_suggestions(audit_type);

-- ===================================================================
-- 6. Actualizar tabla de customers para añadir visit_count
-- ===================================================================
ALTER TABLE restaurant.customers 
ADD COLUMN IF NOT EXISTS visit_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_spent DECIMAL(12,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_visit_date DATE,
ADD COLUMN IF NOT EXISTS average_order_value DECIMAL(10,2) DEFAULT 0;

-- ===================================================================
-- 7. TRIGGERS para mantener estadísticas de customers actualizadas
-- ===================================================================

-- Function para actualizar estadísticas de customers
CREATE OR REPLACE FUNCTION update_customer_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Actualizar estadísticas cuando se inserte o actualice una orden
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        UPDATE restaurant.customers SET
            visit_count = (
                SELECT COUNT(DISTINCT DATE(created_at))
                FROM restaurant.orders 
                WHERE customer_id = NEW.customer_id AND customer_id IS NOT NULL
            ),
            total_spent = (
                SELECT COALESCE(SUM(total_amount), 0)
                FROM restaurant.orders 
                WHERE customer_id = NEW.customer_id AND customer_id IS NOT NULL
            ),
            last_visit_date = (
                SELECT MAX(DATE(created_at))
                FROM restaurant.orders 
                WHERE customer_id = NEW.customer_id AND customer_id IS NOT NULL
            ),
            average_order_value = (
                SELECT COALESCE(AVG(total_amount), 0)
                FROM restaurant.orders 
                WHERE customer_id = NEW.customer_id AND customer_id IS NOT NULL
            )
        WHERE id = NEW.customer_id AND NEW.customer_id IS NOT NULL;
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Crear trigger
DROP TRIGGER IF EXISTS trigger_update_customer_stats ON restaurant.orders;
CREATE TRIGGER trigger_update_customer_stats
    AFTER INSERT OR UPDATE OR DELETE ON restaurant.orders
    FOR EACH ROW
    EXECUTE FUNCTION update_customer_stats();

-- ===================================================================
-- 8. INICIALIZAR estadísticas existentes de customers
-- ===================================================================
UPDATE restaurant.customers SET
    visit_count = (
        SELECT COUNT(DISTINCT DATE(o.created_at))
        FROM restaurant.orders o 
        WHERE o.customer_id = customers.id
    ),
    total_spent = (
        SELECT COALESCE(SUM(o.total_amount), 0)
        FROM restaurant.orders o 
        WHERE o.customer_id = customers.id
    ),
    last_visit_date = (
        SELECT MAX(DATE(o.created_at))
        FROM restaurant.orders o 
        WHERE o.customer_id = customers.id
    ),
    average_order_value = (
        SELECT COALESCE(AVG(o.total_amount), 0)
        FROM restaurant.orders o 
        WHERE o.customer_id = customers.id
    )
WHERE EXISTS (SELECT 1 FROM restaurant.orders WHERE customer_id = customers.id);

-- ===================================================================
-- 9. VIEWS para consultas rápidas de intelligence
-- ===================================================================

-- View para alertas de inventario urgentes
CREATE OR REPLACE VIEW restaurant.inventory_urgent_alerts AS
SELECT 
    pos.*,
    i.name as ingredient_name,
    i.current_stock,
    i.minimum_stock,
    CASE 
        WHEN pos.urgency_level = 'critical' THEN 1
        WHEN pos.urgency_level = 'high' THEN 2
        WHEN pos.urgency_level = 'normal' THEN 3
        ELSE 4
    END as priority_order
FROM restaurant.purchase_order_suggestions pos
JOIN restaurant.ingredients i ON pos.ingredient_id = i.id
WHERE pos.suggestion_date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY priority_order, pos.days_until_stockout;

-- View para insights prioritarios
CREATE OR REPLACE VIEW restaurant.priority_insights AS
SELECT 
    di.*,
    c.business_name
FROM restaurant.daily_insights di
JOIN platform.clients c ON di.client_id = c.id
WHERE di.insight_date >= CURRENT_DATE - INTERVAL '7 days'
    AND di.is_read = FALSE
ORDER BY di.priority_score DESC, di.created_at DESC;

-- View para sugerencias estratégicas activas
CREATE OR REPLACE VIEW restaurant.active_strategic_suggestions AS
SELECT 
    ss.*,
    c.business_name,
    CASE 
        WHEN ss.timeframe_days <= 7 THEN 'Esta semana'
        WHEN ss.timeframe_days <= 30 THEN 'Este mes'
        WHEN ss.timeframe_days <= 90 THEN 'Este trimestre'
        ELSE 'Largo plazo'
    END as timeframe_label
FROM restaurant.strategic_suggestions ss
JOIN platform.clients c ON ss.client_id = c.id
WHERE ss.is_implemented = FALSE
ORDER BY ss.priority_level DESC, ss.expected_roi DESC;

-- ===================================================================
-- COMENTARIOS FINALES
-- ===================================================================

-- Insertar comentario de documentación
COMMENT ON TABLE restaurant.staffing_suggestions IS 'Predicciones de personal necesario generadas por IA nocturna';
COMMENT ON TABLE restaurant.purchase_order_suggestions IS 'Sugerencias automáticas de compra de inventario';
COMMENT ON TABLE restaurant.daily_insights IS 'Insights diarios generados automáticamente por el sistema de IA';
COMMENT ON TABLE restaurant.strategic_suggestions IS 'Recomendaciones estratégicas de alto nivel para el negocio';
COMMENT ON TABLE restaurant.crm_audit_suggestions IS 'Sugerencias de acciones de CRM basadas en análisis de clientes';

-- Mostrar resumen de tablas creadas
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname = 'restaurant' 
    AND tablename IN (
        'staffing_suggestions', 
        'purchase_order_suggestions', 
        'daily_insights', 
        'strategic_suggestions',
        'crm_audit_suggestions'
    );

\echo '✅ Intelligence Schema completado - Tablas para Nightly Jobs creadas exitosamente'
\echo '🤖 Sistema de Inteligencia Nocturna listo para activación'