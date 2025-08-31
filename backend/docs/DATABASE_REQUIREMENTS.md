# Requerimientos de Base de Datos - Inteligencia Nocturna y Activa

## Resumen
Este documento especifica las nuevas tablas y estructuras de base de datos requeridas para implementar la arquitectura de **Inteligencia Nocturna** y **Inteligencia Activa** según el informe técnico del PDF.

## Nuevas Tablas Requeridas

### 1. Módulo de Gestión de Usuarios y Caja

#### `restaurant.staffing_suggestions`
Almacena las predicciones de personal generadas por el job nocturno.

```sql
CREATE TABLE restaurant.staffing_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    date DATE NOT NULL,
    shift_type VARCHAR(20) NOT NULL, -- 'morning', 'afternoon', 'full_day'
    waiters_needed INTEGER NOT NULL,
    kitchen_staff_needed INTEGER NOT NULL,
    predicted_orders INTEGER,
    confidence_score DECIMAL(3,2), -- 0.00 a 1.00
    factors_considered JSONB, -- Factores como clima, feriados, etc.
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(client_id, date, shift_type)
);
```

#### `restaurant.shifts`
Registra los turnos de trabajo del personal.

```sql
CREATE TABLE restaurant.shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    user_id UUID NOT NULL REFERENCES restaurant.users(id),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    shift_type VARCHAR(20), -- 'morning', 'afternoon', 'night'
    total_sales DECIMAL(12,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);
```

#### `restaurant.shift_closeouts`
Registra los cierres de caja por turno.

```sql
CREATE TABLE restaurant.shift_closeouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    shift_id UUID NOT NULL REFERENCES restaurant.shifts(id),
    expected_cash DECIMAL(12,2) NOT NULL,
    actual_cash DECIMAL(12,2) NOT NULL,
    difference DECIMAL(12,2) GENERATED ALWAYS AS (actual_cash - expected_cash) STORED,
    notes TEXT,
    closed_by UUID REFERENCES restaurant.users(id),
    closed_at TIMESTAMP DEFAULT NOW()
);
```

### 2. Módulo de Gestión de Inventario y Costos

#### `restaurant.ingredients`
Catálogo de ingredientes base.

```sql
CREATE TABLE restaurant.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    name VARCHAR(100) NOT NULL,
    unit VARCHAR(20) NOT NULL, -- 'kg', 'litros', 'unidades'
    current_stock DECIMAL(10,3) DEFAULT 0,
    minimum_stock DECIMAL(10,3) NOT NULL,
    cost_per_unit DECIMAL(10,2) NOT NULL,
    supplier_name VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);
```

#### `restaurant.recipe_components`
Define qué ingredientes componen cada producto.

```sql
CREATE TABLE restaurant.recipe_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    product_id UUID NOT NULL REFERENCES restaurant.products(id),
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id),
    quantity_needed DECIMAL(10,3) NOT NULL, -- Cantidad del ingrediente por unidad del producto
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(product_id, ingredient_id)
);
```

#### `restaurant.purchase_order_suggestions`
Sugerencias de compra generadas por la IA nocturna.

```sql
CREATE TABLE restaurant.purchase_order_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    ingredient_id UUID NOT NULL REFERENCES restaurant.ingredients(id),
    suggested_quantity DECIMAL(10,3) NOT NULL,
    estimated_cost DECIMAL(12,2) NOT NULL,
    urgency_level VARCHAR(20) NOT NULL, -- 'low', 'medium', 'high', 'critical'
    reason TEXT,
    consumption_rate DECIMAL(10,3), -- Cantidad consumida por día
    days_of_stock_remaining DECIMAL(5,2),
    is_approved BOOLEAN DEFAULT false,
    created_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### 3. Módulo de Informes

#### `restaurant.daily_insights`
Insights automáticos generados cada día.

```sql
CREATE TABLE restaurant.daily_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    report_date DATE NOT NULL,
    insight_type VARCHAR(50) NOT NULL, -- 'sales_summary', 'product_performance', 'peak_hours'
    insight_text TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal', -- 'low', 'normal', 'high'
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### 4. Módulo de Asesor IA

#### `restaurant.strategic_suggestions`
Recomendaciones estratégicas de alto nivel.

```sql
CREATE TABLE restaurant.strategic_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    category VARCHAR(50) NOT NULL, -- 'staffing', 'inventory', 'sales', 'marketing'
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL, -- 'low', 'medium', 'high', 'critical'
    action_required BOOLEAN DEFAULT false,
    is_completed BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    created_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

#### `restaurant.upsell_rules`
Reglas de venta sugerida para la IA activa.

```sql
CREATE TABLE restaurant.upsell_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    trigger_product_id UUID NOT NULL REFERENCES restaurant.products(id),
    suggested_product_id UUID NOT NULL REFERENCES restaurant.products(id),
    rule_type VARCHAR(20) NOT NULL, -- 'complement', 'upgrade', 'combo'
    confidence_score DECIMAL(3,2) DEFAULT 0.75,
    message TEXT, -- Mensaje personalizado para mostrar
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(client_id, trigger_product_id, suggested_product_id)
);
```

### 5. Módulo de Gestión de Mesas

#### `restaurant.wait_time_estimates`
Estimaciones de tiempo de espera por mesa.

```sql
CREATE TABLE restaurant.wait_time_estimates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    table_capacity INTEGER NOT NULL, -- 2, 4, 6, 8+ personas
    avg_occupation_time INTEGER NOT NULL, -- En minutos
    day_of_week INTEGER NOT NULL, -- 0=domingo, 6=sábado  
    hour_of_day INTEGER NOT NULL, -- 0-23
    last_updated TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(client_id, table_capacity, day_of_week, hour_of_day)
);
```

### 6. Módulo de CRM y Lealtad

#### `restaurant.customers`
Base de clientes del restaurante.

```sql
CREATE TABLE restaurant.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    visit_count INTEGER DEFAULT 0,
    total_spent DECIMAL(12,2) DEFAULT 0,
    loyalty_points INTEGER DEFAULT 0,
    last_visit_date DATE,
    preferred_table_type VARCHAR(20), -- 'small', 'medium', 'large'
    dietary_preferences JSONB, -- Alergias, preferencias
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(client_id, email),
    UNIQUE(client_id, phone)
);
```

#### `restaurant.reengagement_campaigns`
Campañas de reactivación de clientes.

```sql
CREATE TABLE restaurant.reengagement_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    customer_id UUID NOT NULL REFERENCES restaurant.customers(id),
    campaign_type VARCHAR(20) NOT NULL, -- 'standard', 'vip', 'frequent'
    message TEXT NOT NULL,
    discount_percent INTEGER DEFAULT 0,
    days_since_last_visit INTEGER,
    customer_visit_count INTEGER,
    customer_total_spent DECIMAL(12,2),
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP,
    is_redeemed BOOLEAN DEFAULT false,
    redeemed_at TIMESTAMP,
    created_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### 7. Módulo de Auditoría

#### `restaurant.audit_logs`
Log inmutable de todas las acciones sensibles.

```sql
CREATE TABLE restaurant.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    user_id UUID REFERENCES restaurant.users(id),
    action_type VARCHAR(50) NOT NULL, -- 'SALE_CREATED', 'SALE_CANCELLED', 'PAYMENT_PROCESSED'
    table_affected VARCHAR(50), -- Tabla que se vio afectada
    record_id UUID, -- ID del registro afectado
    old_values JSONB, -- Valores anteriores
    new_values JSONB, -- Valores nuevos
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

#### `restaurant.fraud_alerts`
Alertas de posible fraude detectadas por la IA.

```sql
CREATE TABLE restaurant.fraud_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES platform.clients(id),
    user_id UUID REFERENCES restaurant.users(id),
    alert_type VARCHAR(50) NOT NULL, -- 'MULTIPLE_VOIDS', 'HIGH_DISCOUNTS', 'UNUSUAL_PATTERNS'
    description TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL, -- 'low', 'medium', 'high', 'critical'
    evidence JSONB, -- Datos que sustentan la alerta
    is_resolved BOOLEAN DEFAULT false,
    resolved_by UUID REFERENCES restaurant.users(id),
    resolved_at TIMESTAMP,
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

## Modificaciones a Tablas Existentes

### `restaurant.orders`
Agregar campos para mejorar el análisis:

```sql
ALTER TABLE restaurant.orders ADD COLUMN IF NOT EXISTS preparation_time INTEGER; -- Minutos
ALTER TABLE restaurant.orders ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES restaurant.customers(id);
ALTER TABLE restaurant.orders ADD COLUMN IF NOT EXISTS source VARCHAR(20) DEFAULT 'pos'; -- 'pos', 'online', 'phone'
```

### `restaurant.products`
Agregar campos para costos y análisis:

```sql
ALTER TABLE restaurant.products ADD COLUMN IF NOT EXISTS cost DECIMAL(10,2) DEFAULT 0;
ALTER TABLE restaurant.products ADD COLUMN IF NOT EXISTS preparation_time INTEGER DEFAULT 15; -- Minutos
ALTER TABLE restaurant.products ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;
```

### `restaurant.tables`
Agregar campos para gestión de tiempo:

```sql
ALTER TABLE restaurant.tables ADD COLUMN IF NOT EXISTS last_occupied_at TIMESTAMP;
ALTER TABLE restaurant.tables ADD COLUMN IF NOT EXISTS avg_occupation_time INTEGER DEFAULT 60; -- Minutos
```

## Índices Recomendados

Para optimizar las consultas de los jobs nocturnos:

```sql
-- Para análisis de ventas por fecha y hora
CREATE INDEX idx_orders_client_date_hour ON restaurant.orders (client_id, DATE(created_at), EXTRACT(HOUR FROM created_at));

-- Para análisis de consumo de ingredientes
CREATE INDEX idx_recipe_components_ingredient ON restaurant.recipe_components (ingredient_id, product_id);

-- Para buscar clientes inactivos
CREATE INDEX idx_customers_last_visit ON restaurant.customers (client_id, last_visit_date, visit_count);

-- Para auditoría y detección de fraude
CREATE INDEX idx_audit_logs_user_action_time ON restaurant.audit_logs (user_id, action_type, created_at);

-- Para sugerencias activas
CREATE INDEX idx_staffing_suggestions_date ON restaurant.staffing_suggestions (client_id, date);
CREATE INDEX idx_purchase_suggestions_urgency ON restaurant.purchase_order_suggestions (client_id, urgency_level, created_date);
```

## Notas Importantes

1. **Todos los campos `client_id`** son obligatorios para multi-tenancy
2. **Los jobs nocturnos** asumen que estas tablas existen y están pobladas
3. **Las tablas de sugerencias** se limpian y regeneran diariamente
4. **Los logs de auditoría** son inmutables - nunca se debe permitir UPDATE o DELETE
5. **Las relaciones con `platform.clients`** deben existir previamente
6. **UUIDs** se usan para todas las claves primarias por seguridad
7. **JSONB** se usa para datos flexibles que pueden cambiar con el tiempo

## Datos de Prueba

Para testing, cada tabla debe tener al menos un registro de ejemplo con datos realistas que permitan probar los jobs nocturnos y la IA activa.