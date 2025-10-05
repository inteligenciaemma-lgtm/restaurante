const express = require('express');
const router = express.Router();
const { query, getClient } = require('../config/database');

// =====================================================
// CUSTOMERS ENDPOINTS
// =====================================================

/**
 * @route   GET /api/crm/:clientId/customers
 * @desc    Obtener todos los clientes del restaurante
 * @access  Private
 */
router.get('/:clientId/customers', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { search, limit = 50, offset = 0, sortBy = 'created_at', sortOrder = 'DESC' } = req.query;

        let whereClause = 'WHERE c.client_id = $1 AND c.is_active = true';
        let params = [clientId];

        // Add search functionality
        if (search) {
            whereClause += ' AND (LOWER(c.name) LIKE $2 OR LOWER(c.email) LIKE $2 OR c.phone LIKE $2)';
            params.push(`%${search.toLowerCase()}%`);
        }

        const result = await query(`
            SELECT 
                c.*,
                COUNT(o.id) as total_orders,
                COALESCE(MAX(o.created_at), c.last_visit_at) as last_order_date,
                CASE 
                    WHEN c.last_visit_at >= NOW() - INTERVAL '30 days' THEN 'active'
                    WHEN c.last_visit_at >= NOW() - INTERVAL '90 days' THEN 'inactive'
                    ELSE 'lost'
                END as status
            FROM restaurant.customers c
            LEFT JOIN restaurant.orders o ON c.id = o.customer_id AND o.status = 'paid'
            ${whereClause}
            GROUP BY c.id
            ORDER BY c.${sortBy} ${sortOrder}
            LIMIT $${params.length + 1} OFFSET $${params.length + 2}
        `, [...params, parseInt(limit), parseInt(offset)]);

        // Get total count for pagination
        const countResult = await query(`
            SELECT COUNT(*) as total
            FROM restaurant.customers c
            ${whereClause}
        `, params);

        res.json({
            success: true,
            data: {
                customers: result.rows,
                total: parseInt(countResult.rows[0].total),
                limit: parseInt(limit),
                offset: parseInt(offset)
            }
        });

    } catch (error) {
        console.error('Error fetching customers:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener clientes',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/crm/:clientId/customers/:customerId
 * @desc    Obtener detalles de un cliente específico
 * @access  Private
 */
router.get('/:clientId/customers/:customerId', async (req, res) => {
    try {
        const { clientId, customerId } = req.params;

        // Get customer details
        const customerResult = await query(`
            SELECT c.*,
                COUNT(o.id) as total_orders,
                COALESCE(SUM(CASE WHEN o.status = 'paid' THEN o.total_amount ELSE 0 END), 0) as actual_total_spent,
                AVG(CASE WHEN o.status = 'paid' THEN o.total_amount ELSE NULL END) as avg_order_value,
                MAX(o.created_at) as last_order_date
            FROM restaurant.customers c
            LEFT JOIN restaurant.orders o ON c.id = o.customer_id
            WHERE c.id = $1 AND c.client_id = $2 AND c.is_active = true
            GROUP BY c.id
        `, [customerId, clientId]);

        if (customerResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cliente no encontrado'
            });
        }

        // Get recent orders
        const ordersResult = await query(`
            SELECT 
                o.id,
                o.order_number,
                o.total_amount,
                o.status,
                o.created_at,
                COUNT(oi.id) as items_count
            FROM restaurant.orders o
            LEFT JOIN restaurant.order_items oi ON o.id = oi.order_id
            WHERE o.customer_id = $1 AND o.client_id = $2
            GROUP BY o.id, o.order_number, o.total_amount, o.status, o.created_at
            ORDER BY o.created_at DESC
            LIMIT 10
        `, [customerId, clientId]);

        // Get favorite products
        const favoritesResult = await query(`
            SELECT 
                p.id,
                p.name,
                p.emoji,
                COUNT(oi.id) as times_ordered,
                SUM(oi.total_price) as total_spent_on_product
            FROM restaurant.order_items oi
            JOIN restaurant.orders o ON oi.order_id = o.id
            JOIN restaurant.products p ON oi.product_id = p.id
            WHERE o.customer_id = $1 AND o.client_id = $2 AND o.status = 'paid'
            GROUP BY p.id, p.name, p.emoji
            ORDER BY times_ordered DESC, total_spent_on_product DESC
            LIMIT 5
        `, [customerId, clientId]);

        const customer = customerResult.rows[0];
        customer.recent_orders = ordersResult.rows;
        customer.favorite_products = favoritesResult.rows;

        res.json({
            success: true,
            data: customer
        });

    } catch (error) {
        console.error('Error fetching customer details:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener detalles del cliente',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/crm/:clientId/customers
 * @desc    Crear nuevo cliente
 * @access  Private
 */
router.post('/:clientId/customers', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { name, email, phone, birth_date, preferences = {} } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'El nombre del cliente es requerido'
            });
        }

        // Check if customer already exists
        if (email) {
            const existingResult = await query(
                'SELECT id FROM restaurant.customers WHERE client_id = $1 AND email = $2 AND is_active = true',
                [clientId, email]
            );

            if (existingResult.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Ya existe un cliente con ese email'
                });
            }
        }

        const result = await query(`
            INSERT INTO restaurant.customers (
                client_id, name, email, phone, birth_date, preferences
            ) VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [clientId, name, email, phone, birth_date, JSON.stringify(preferences)]);

        res.status(201).json({
            success: true,
            message: 'Cliente creado exitosamente',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error creating customer:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear cliente',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/crm/:clientId/customers/:customerId
 * @desc    Actualizar información del cliente
 * @access  Private
 */
router.put('/:clientId/customers/:customerId', async (req, res) => {
    try {
        const { clientId, customerId } = req.params;
        const { name, email, phone, birth_date, preferences } = req.body;

        // Check if customer exists
        const existingResult = await query(
            'SELECT id FROM restaurant.customers WHERE id = $1 AND client_id = $2 AND is_active = true',
            [customerId, clientId]
        );

        if (existingResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cliente no encontrado'
            });
        }

        // Check for email conflicts (if email is being updated)
        if (email) {
            const emailConflictResult = await query(
                'SELECT id FROM restaurant.customers WHERE client_id = $1 AND email = $2 AND id != $3 AND is_active = true',
                [clientId, email, customerId]
            );

            if (emailConflictResult.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Ya existe otro cliente con ese email'
                });
            }
        }

        const result = await query(`
            UPDATE restaurant.customers 
            SET name = COALESCE($3, name),
                email = COALESCE($4, email),
                phone = COALESCE($5, phone),
                birth_date = COALESCE($6, birth_date),
                preferences = COALESCE($7, preferences),
                updated_at = NOW()
            WHERE id = $1 AND client_id = $2
            RETURNING *
        `, [customerId, clientId, name, email, phone, birth_date, preferences ? JSON.stringify(preferences) : null]);

        res.json({
            success: true,
            message: 'Cliente actualizado exitosamente',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error updating customer:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar cliente',
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/crm/:clientId/customers/:customerId
 * @desc    Eliminar cliente (soft delete)
 * @access  Private
 */
router.delete('/:clientId/customers/:customerId', async (req, res) => {
    try {
        const { clientId, customerId } = req.params;

        const result = await query(`
            UPDATE restaurant.customers 
            SET is_active = false, updated_at = NOW()
            WHERE id = $1 AND client_id = $2
            RETURNING name
        `, [customerId, clientId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cliente no encontrado'
            });
        }

        res.json({
            success: true,
            message: `Cliente ${result.rows[0].name} eliminado exitosamente`
        });

    } catch (error) {
        console.error('Error deleting customer:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar cliente',
            error: error.message
        });
    }
});

// =====================================================
// LOYALTY PROGRAM ENDPOINTS
// =====================================================

/**
 * @route   GET /api/crm/:clientId/loyalty/stats
 * @desc    Obtener estadísticas del programa de lealtad
 * @access  Private
 */
router.get('/:clientId/loyalty/stats', async (req, res) => {
    try {
        const { clientId } = req.params;

        const result = await query(`
            SELECT 
                COUNT(*) as total_customers,
                COUNT(CASE WHEN loyalty_points > 0 THEN 1 END) as customers_with_points,
                SUM(loyalty_points) as total_points_issued,
                AVG(loyalty_points) as avg_points_per_customer,
                COUNT(CASE WHEN last_visit_at >= NOW() - INTERVAL '30 days' THEN 1 END) as active_customers,
                COUNT(CASE WHEN last_visit_at < NOW() - INTERVAL '90 days' THEN 1 END) as inactive_customers
            FROM restaurant.customers
            WHERE client_id = $1 AND is_active = true
        `, [clientId]);

        const topCustomersResult = await query(`
            SELECT name, email, loyalty_points, total_spent, total_visits
            FROM restaurant.customers
            WHERE client_id = $1 AND is_active = true
            ORDER BY loyalty_points DESC
            LIMIT 10
        `, [clientId]);

        res.json({
            success: true,
            data: {
                stats: result.rows[0],
                topCustomers: topCustomersResult.rows
            }
        });

    } catch (error) {
        console.error('Error fetching loyalty stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas de lealtad',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/crm/:clientId/customers/:customerId/points
 * @desc    Agregar o quitar puntos de lealtad
 * @access  Private
 */
router.post('/:clientId/customers/:customerId/points', async (req, res) => {
    try {
        const { clientId, customerId } = req.params;
        const { points, reason } = req.body;

        if (!points || points === 0) {
            return res.status(400).json({
                success: false,
                message: 'El valor de puntos es requerido y debe ser diferente de 0'
            });
        }

        const client = await getClient();

        try {
            await client.query('BEGIN');

            // Get current customer data
            const customerResult = await client.query(
                'SELECT name, loyalty_points FROM restaurant.customers WHERE id = $1 AND client_id = $2 AND is_active = true',
                [customerId, clientId]
            );

            if (customerResult.rows.length === 0) {
                throw new Error('Cliente no encontrado');
            }

            const customer = customerResult.rows[0];
            const newPointsTotal = customer.loyalty_points + points;

            if (newPointsTotal < 0) {
                throw new Error('No se puede reducir los puntos por debajo de 0');
            }

            // Update customer points
            await client.query(`
                UPDATE restaurant.customers 
                SET loyalty_points = $1, updated_at = NOW()
                WHERE id = $2 AND client_id = $3
            `, [newPointsTotal, customerId, clientId]);

            await client.query('COMMIT');

            res.json({
                success: true,
                message: `${points > 0 ? 'Agregados' : 'Descontados'} ${Math.abs(points)} puntos ${points > 0 ? 'a' : 'de'} ${customer.name}`,
                data: {
                    previousPoints: customer.loyalty_points,
                    pointsAdded: points,
                    newPointsTotal: newPointsTotal
                }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error updating loyalty points:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error al actualizar puntos de lealtad'
        });
    }
});

// =====================================================
// REENGAGEMENT CAMPAIGNS ENDPOINTS
// =====================================================

/**
 * @route   GET /api/crm/:clientId/campaigns
 * @desc    Obtener campañas de reactivación
 * @access  Private
 */
router.get('/:clientId/campaigns', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { status = 'all' } = req.query;

        let whereClause = 'WHERE rc.client_id = $1';
        let params = [clientId];

        if (status !== 'all') {
            if (status === 'sent') {
                whereClause += ' AND rc.is_sent = true';
            } else if (status === 'pending') {
                whereClause += ' AND rc.is_sent = false';
            } else if (status === 'redeemed') {
                whereClause += ' AND rc.is_redeemed = true';
            }
        }

        const result = await query(`
            SELECT 
                rc.*,
                c.name as customer_name,
                c.email as customer_email,
                c.phone as customer_phone
            FROM restaurant.reengagement_campaigns rc
            JOIN restaurant.customers c ON rc.customer_id = c.id
            ${whereClause}
            ORDER BY rc.created_at DESC
        `, params);

        res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error('Error fetching campaigns:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener campañas',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/crm/:clientId/campaigns/generate
 * @desc    Generar campañas de reactivación automáticas
 * @access  Private
 */
router.post('/:clientId/campaigns/generate', async (req, res) => {
    try {
        const { clientId } = req.params;

        const client = await getClient();

        try {
            await client.query('BEGIN');

            // Clear existing unsent campaigns
            await client.query(
                'DELETE FROM restaurant.reengagement_campaigns WHERE client_id = $1 AND is_sent = false',
                [clientId]
            );

            // Find customers who haven't visited recently
            const inactiveCustomersResult = await client.query(`
                SELECT 
                    c.id,
                    c.name,
                    c.email,
                    c.total_visits,
                    c.total_spent,
                    COALESCE(EXTRACT(DAYS FROM (NOW() - c.last_visit_at)), 999) as days_since_last_visit
                FROM restaurant.customers c
                WHERE c.client_id = $1 
                    AND c.is_active = true 
                    AND c.email IS NOT NULL
                    AND (c.last_visit_at IS NULL OR c.last_visit_at < NOW() - INTERVAL '30 days')
                ORDER BY c.total_spent DESC, c.total_visits DESC
            `, [clientId]);

            let campaignsCreated = 0;

            for (const customer of inactiveCustomersResult.rows) {
                let campaignType = 'standard';
                let message = `¡Hola ${customer.name}! Te extrañamos. Ven y disfruta de nuestros deliciosos platos.`;
                let discountPercent = 10;

                // Customize campaign based on customer value
                if (customer.total_spent > 500000) { // High value customer
                    campaignType = 'vip';
                    message = `¡${customer.name}, te extrañamos! Como cliente VIP, tienes un descuento especial esperándote.`;
                    discountPercent = 20;
                } else if (customer.total_visits > 10) { // Frequent customer
                    campaignType = 'frequent';
                    message = `¡Hola ${customer.name}! Como uno de nuestros clientes frecuentes, tenemos una oferta especial para ti.`;
                    discountPercent = 15;
                }

                await client.query(`
                    INSERT INTO restaurant.reengagement_campaigns (
                        client_id, customer_id, campaign_type, message, discount_percent,
                        days_since_last_visit, customer_visit_count, customer_total_spent
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                `, [
                    clientId, customer.id, campaignType, message, discountPercent,
                    customer.days_since_last_visit, customer.total_visits, customer.total_spent
                ]);

                campaignsCreated++;
            }

            await client.query('COMMIT');

            res.json({
                success: true,
                message: `${campaignsCreated} campañas de reactivación generadas exitosamente`,
                data: { campaignsCreated }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error generating campaigns:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar campañas',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/crm/:clientId/campaigns/:campaignId/send
 * @desc    Marcar campaña como enviada
 * @access  Private
 */
router.put('/:clientId/campaigns/:campaignId/send', async (req, res) => {
    try {
        const { clientId, campaignId } = req.params;

        const result = await query(`
            UPDATE restaurant.reengagement_campaigns 
            SET is_sent = true, sent_at = NOW()
            WHERE id = $1 AND client_id = $2 AND is_sent = false
            RETURNING message
        `, [campaignId, clientId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Campaña no encontrada o ya enviada'
            });
        }

        res.json({
            success: true,
            message: 'Campaña marcada como enviada'
        });

    } catch (error) {
        console.error('Error marking campaign as sent:', error);
        res.status(500).json({
            success: false,
            message: 'Error al marcar campaña como enviada',
            error: error.message
        });
    }
});

// =====================================================
// DASHBOARD AND ANALYTICS ENDPOINTS
// =====================================================

/**
 * @route   GET /api/crm/:clientId/dashboard
 * @desc    Obtener dashboard de CRM
 * @access  Private
 */
router.get('/:clientId/dashboard', async (req, res) => {
    try {
        const { clientId } = req.params;

        // Get CRM overview stats
        const statsResult = await query(`
            SELECT 
                COUNT(*) as total_customers,
                COUNT(CASE WHEN last_visit_at >= NOW() - INTERVAL '30 days' THEN 1 END) as active_customers,
                COUNT(CASE WHEN last_visit_at < NOW() - INTERVAL '90 days' OR last_visit_at IS NULL THEN 1 END) as inactive_customers,
                AVG(total_spent) as avg_customer_value,
                SUM(loyalty_points) as total_points_issued
            FROM restaurant.customers
            WHERE client_id = $1 AND is_active = true
        `, [clientId]);

        // Get recent customer activity
        const recentActivity = await query(`
            SELECT 
                c.name as customer_name,
                o.order_number,
                o.total_amount,
                o.created_at
            FROM restaurant.orders o
            JOIN restaurant.customers c ON o.customer_id = c.id
            WHERE o.client_id = $1 AND o.status = 'paid'
            ORDER BY o.created_at DESC
            LIMIT 10
        `, [clientId]);

        // Get customer growth trend
        const growthTrend = await query(`
            SELECT 
                DATE_TRUNC('month', created_at) as month,
                COUNT(*) as new_customers
            FROM restaurant.customers
            WHERE client_id = $1 AND created_at >= NOW() - INTERVAL '6 months'
            GROUP BY DATE_TRUNC('month', created_at)
            ORDER BY month
        `, [clientId]);

        // Get campaign stats
        const campaignStats = await query(`
            SELECT 
                COUNT(*) as total_campaigns,
                COUNT(CASE WHEN is_sent THEN 1 END) as sent_campaigns,
                COUNT(CASE WHEN is_redeemed THEN 1 END) as redeemed_campaigns
            FROM restaurant.reengagement_campaigns
            WHERE client_id = $1
        `, [clientId]);

        res.json({
            success: true,
            data: {
                stats: statsResult.rows[0],
                recentActivity: recentActivity.rows,
                growthTrend: growthTrend.rows,
                campaignStats: campaignStats.rows[0] || { total_campaigns: 0, sent_campaigns: 0, redeemed_campaigns: 0 }
            }
        });

    } catch (error) {
        console.error('Error fetching CRM dashboard:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener dashboard de CRM',
            error: error.message
        });
    }
});

module.exports = router;