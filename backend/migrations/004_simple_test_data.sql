-- Simple test data addition for DESARROLLADOR 2 tasks
DO $$
DECLARE
    client_uuid UUID := '33333333-3333-3333-3333-333333333331';
    customer_id UUID;
    order_id UUID;
    product_ids UUID[];
    user_ids UUID[];
    i INTEGER;
    j INTEGER;
    random_date DATE;
    order_total NUMERIC;
    item_price NUMERIC;
BEGIN
    -- Get some product IDs to use in orders
    SELECT ARRAY(SELECT id FROM restaurant.products WHERE client_id = client_uuid LIMIT 10) INTO product_ids;
    
    -- Get some user IDs to use in fraud alerts
    SELECT ARRAY(SELECT id FROM restaurant.users WHERE client_id = client_uuid LIMIT 5) INTO user_ids;

    -- Add more customers (total will be ~15)
    FOR i IN 1..13 LOOP
        INSERT INTO restaurant.customers (
            client_id, name, email, phone, birth_date, 
            loyalty_points, total_spent, total_visits, is_active
        ) VALUES (
            client_uuid,
            CASE 
                WHEN i = 1 THEN 'Ana Rodríguez'
                WHEN i = 2 THEN 'Luis García'
                WHEN i = 3 THEN 'Carmen Fernández'
                WHEN i = 4 THEN 'Diego Martín'
                WHEN i = 5 THEN 'Isabel López'
                WHEN i = 6 THEN 'Roberto Sánchez'
                WHEN i = 7 THEN 'Elena Ruiz'
                WHEN i = 8 THEN 'Francisco Jiménez'
                WHEN i = 9 THEN 'Pilar González'
                WHEN i = 10 THEN 'Javier Torres'
                WHEN i = 11 THEN 'Lucía Romero'
                WHEN i = 12 THEN 'Andrés Castro'
                ELSE 'Beatriz Moreno'
            END,
            CASE 
                WHEN i = 1 THEN 'ana.rodriguez@email.com'
                WHEN i = 2 THEN 'luis.garcia@email.com'
                WHEN i = 3 THEN 'carmen.fernandez@email.com'
                WHEN i = 4 THEN 'diego.martin@email.com'
                WHEN i = 5 THEN 'isabel.lopez@email.com'
                WHEN i = 6 THEN 'roberto.sanchez@email.com'
                WHEN i = 7 THEN 'elena.ruiz@email.com'
                WHEN i = 8 THEN 'francisco.jimenez@email.com'
                WHEN i = 9 THEN 'pilar.gonzalez@email.com'
                WHEN i = 10 THEN 'javier.torres@email.com'
                WHEN i = 11 THEN 'lucia.romero@email.com'
                WHEN i = 12 THEN 'andres.castro@email.com'
                ELSE 'beatriz.moreno@email.com'
            END,
            '+57300' || (123450 + i)::text,
            '1985-01-01'::date + (i * 365)::integer,
            (random() * 500)::integer,
            (random() * 500000 + 50000)::numeric(10,2),
            (random() * 20 + 1)::integer,
            true
        );
    END LOOP;

    -- Add more orders (create orders for the last 60 days)
    FOR i IN 1..40 LOOP
        -- Select a random customer
        SELECT id INTO customer_id FROM restaurant.customers 
        WHERE client_id = client_uuid 
        ORDER BY random() 
        LIMIT 1;

        -- Generate random date in last 60 days
        random_date := CURRENT_DATE - (random() * 60)::integer;
        
        -- Calculate order total
        order_total := (random() * 80000 + 20000)::numeric(10,2);

        -- Create order
        INSERT INTO restaurant.orders (
            client_id, customer_id, order_number, order_type,
            subtotal, tax_amount, total_amount, payment_method, status, payment_status,
            created_at
        ) VALUES (
            client_uuid,
            customer_id,
            'ORD-' || LPAD((1000 + i)::text, 6, '0'),
            CASE 
                WHEN random() < 0.6 THEN 'dine_in'
                WHEN random() < 0.8 THEN 'takeout'
                ELSE 'delivery'
            END,
            order_total,
            order_total * 0.19,
            order_total * 1.19,
            CASE 
                WHEN random() < 0.5 THEN 'cash'
                WHEN random() < 0.8 THEN 'card'
                ELSE 'digital'
            END,
            'paid',
            'completed',
            random_date::timestamp + (random() * interval '23 hours') + interval '8 hours'
        ) RETURNING id INTO order_id;

        -- Add 1-4 items to each order
        FOR j IN 1..(random() * 3 + 1)::integer LOOP
            item_price := (random() * 25000 + 15000)::numeric(10,2);
            INSERT INTO restaurant.order_items (
                client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price
            ) VALUES (
                client_uuid,
                order_id,
                product_ids[(random() * (array_length(product_ids, 1) - 1) + 1)::integer],
                (random() * 3 + 1)::integer,
                item_price,
                item_price * 0.6,
                item_price * (random() * 3 + 1)::integer
            );
        END LOOP;
    END LOOP;

    -- Add audit logs for recent activity (without user_id constraint issues)
    FOR i IN 1..100 LOOP
        INSERT INTO restaurant.audit_logs (
            client_id, action_type, table_affected, 
            record_id, ip_address, user_agent, created_at
        ) VALUES (
            client_uuid,
            CASE 
                WHEN random() < 0.3 THEN 'USER_LOGIN'
                WHEN random() < 0.4 THEN 'ORDER_CREATED'
                WHEN random() < 0.5 THEN 'PAYMENT_PROCESSED'
                WHEN random() < 0.6 THEN 'PRODUCT_UPDATED'
                WHEN random() < 0.7 THEN 'INVENTORY_UPDATED'
                WHEN random() < 0.8 THEN 'USER_CREATED'
                WHEN random() < 0.9 THEN 'ORDER_CANCELLED'
                ELSE 'USER_LOGOUT'
            END,
            CASE 
                WHEN random() < 0.3 THEN 'orders'
                WHEN random() < 0.5 THEN 'products'
                WHEN random() < 0.7 THEN 'users'
                ELSE 'inventory'
            END,
            gen_random_uuid(),
            ('192.168.1.' || (random() * 254 + 1)::integer::text)::inet,
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            CURRENT_TIMESTAMP - (random() * interval '30 days')
        );
    END LOOP;

    -- Add some fraud alerts using existing user IDs if available
    IF array_length(user_ids, 1) > 0 THEN
        INSERT INTO restaurant.fraud_alerts (
            client_id, user_id, alert_type, severity, description, 
            is_resolved, created_at
        ) VALUES 
        (client_uuid, user_ids[1], 'MULTIPLE_VOIDS', 'medium', 
         'Usuario ha cancelado 5 órdenes en las últimas 2 horas', false, CURRENT_TIMESTAMP - interval '3 hours'),
        (client_uuid, user_ids[1], 'HIGH_DISCOUNTS', 'high', 
         'Descuentos superiores al 50% aplicados múltiples veces', false, CURRENT_TIMESTAMP - interval '1 day'),
        (client_uuid, user_ids[1], 'UNUSUAL_LOGIN_PATTERN', 'low', 
         'Patrón de login inusual detectado desde nueva ubicación', true, CURRENT_TIMESTAMP - interval '2 days'),
        (client_uuid, user_ids[1], 'EXCESSIVE_REFUNDS', 'critical', 
         'Múltiples reembolsos procesados por el mismo usuario', false, CURRENT_TIMESTAMP - interval '6 hours');
    END IF;

    -- Add some reengagement campaigns
    FOR i IN 1..8 LOOP
        SELECT id INTO customer_id FROM restaurant.customers 
        WHERE client_id = client_uuid 
        ORDER BY random() 
        LIMIT 1;

        INSERT INTO restaurant.reengagement_campaigns (
            client_id, customer_id, campaign_type, message, discount_percent,
            days_since_last_visit, is_sent, is_redeemed, created_at
        ) VALUES (
            client_uuid,
            customer_id,
            CASE WHEN random() < 0.5 THEN 'winback' ELSE 'retention' END,
            '¡Te extrañamos! Regresa y obtén ' || (15 + (random() * 10)::integer)::text || '% de descuento.',
            (15 + (random() * 10)::integer),
            (7 + (random() * 30)::integer),
            random() < 0.6,
            random() < 0.2,
            CURRENT_TIMESTAMP - (random() * interval '7 days')
        );
    END LOOP;

    RAISE NOTICE 'Added test data successfully: ~13 customers, ~40 orders, ~100 audit logs, 4 fraud alerts, 8 campaigns';
END $$;