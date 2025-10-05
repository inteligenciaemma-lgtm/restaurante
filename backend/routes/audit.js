const express = require('express');
const router = express.Router();
const { query, getClient } = require('../config/database');

// =====================================================
// AUDIT LOGS ENDPOINTS
// =====================================================

/**
 * @route   GET /api/audit/:clientId/logs
 * @desc    Obtener logs de auditoría
 * @access  Private (Admin)
 */
router.get('/:clientId/logs', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { 
            limit = 50, 
            offset = 0, 
            startDate, 
            endDate, 
            actionType, 
            userId,
            tableAffected 
        } = req.query;

        let whereClause = 'WHERE al.client_id = $1';
        let params = [clientId];

        // Add date filters
        if (startDate) {
            whereClause += ` AND al.created_at >= $${params.length + 1}`;
            params.push(startDate);
        }

        if (endDate) {
            whereClause += ` AND al.created_at <= $${params.length + 1}`;
            params.push(endDate);
        }

        // Add action type filter
        if (actionType) {
            whereClause += ` AND al.action_type = $${params.length + 1}`;
            params.push(actionType);
        }

        // Add user filter
        if (userId) {
            whereClause += ` AND al.user_id = $${params.length + 1}`;
            params.push(userId);
        }

        // Add table filter
        if (tableAffected) {
            whereClause += ` AND al.table_affected = $${params.length + 1}`;
            params.push(tableAffected);
        }

        const result = await query(`
            SELECT 
                al.*,
                u.name as user_name
            FROM restaurant.audit_logs al
            LEFT JOIN restaurant.users u ON al.user_id::uuid = u.id
            ${whereClause}
            ORDER BY al.created_at DESC
            LIMIT $${params.length + 1} OFFSET $${params.length + 2}
        `, [...params, parseInt(limit), parseInt(offset)]);

        // Get total count for pagination
        const countResult = await query(`
            SELECT COUNT(*) as total
            FROM restaurant.audit_logs al
            ${whereClause}
        `, params);

        res.json({
            success: true,
            data: {
                logs: result.rows,
                total: parseInt(countResult.rows[0].total),
                limit: parseInt(limit),
                offset: parseInt(offset)
            }
        });

    } catch (error) {
        console.error('Error fetching audit logs:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener logs de auditoría',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/audit/:clientId/logs
 * @desc    Crear nuevo log de auditoría
 * @access  Internal (middleware usage)
 */
router.post('/:clientId/logs', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { 
            userId, 
            actionType, 
            tableAffected, 
            recordId, 
            oldValues, 
            newValues, 
            ipAddress, 
            userAgent 
        } = req.body;

        const result = await query(`
            INSERT INTO restaurant.audit_logs (
                client_id, user_id, action_type, table_affected, 
                record_id, old_values, new_values, ip_address, user_agent
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `, [
            clientId, userId, actionType, tableAffected, 
            recordId, oldValues ? JSON.stringify(oldValues) : null, 
            newValues ? JSON.stringify(newValues) : null, 
            ipAddress, userAgent
        ]);

        res.status(201).json({
            success: true,
            message: 'Log de auditoría creado exitosamente',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error creating audit log:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear log de auditoría',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/audit/:clientId/logs/summary
 * @desc    Obtener resumen de actividad por período
 * @access  Private (Admin)
 */
router.get('/:clientId/logs/summary', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { period = '7' } = req.query; // days

        // Get activity summary
        const summaryResult = await query(`
            SELECT 
                action_type,
                COUNT(*) as count,
                COUNT(DISTINCT user_id) as unique_users,
                COUNT(DISTINCT table_affected) as unique_tables
            FROM restaurant.audit_logs
            WHERE client_id = $1 
                AND created_at >= NOW() - INTERVAL '${period} days'
            GROUP BY action_type
            ORDER BY count DESC
        `, [clientId]);

        // Get daily activity
        const dailyResult = await query(`
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as count
            FROM restaurant.audit_logs
            WHERE client_id = $1 
                AND created_at >= NOW() - INTERVAL '${period} days'
            GROUP BY DATE(created_at)
            ORDER BY date
        `, [clientId]);

        // Get top users
        const usersResult = await query(`
            SELECT 
                al.user_id,
                u.name as user_name,
                COUNT(*) as activity_count
            FROM restaurant.audit_logs al
            LEFT JOIN restaurant.users u ON al.user_id::uuid = u.id
            WHERE al.client_id = $1 
                AND al.created_at >= NOW() - INTERVAL '${period} days'
            GROUP BY al.user_id, u.name
            ORDER BY activity_count DESC
            LIMIT 10
        `, [clientId]);

        // Get table activity
        const tablesResult = await query(`
            SELECT 
                table_affected,
                COUNT(*) as activity_count,
                COUNT(DISTINCT user_id) as unique_users
            FROM restaurant.audit_logs
            WHERE client_id = $1 
                AND created_at >= NOW() - INTERVAL '${period} days'
                AND table_affected IS NOT NULL
            GROUP BY table_affected
            ORDER BY activity_count DESC
        `, [clientId]);

        res.json({
            success: true,
            data: {
                period: parseInt(period),
                actionSummary: summaryResult.rows,
                dailyActivity: dailyResult.rows,
                topUsers: usersResult.rows,
                tableActivity: tablesResult.rows
            }
        });

    } catch (error) {
        console.error('Error fetching audit summary:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener resumen de auditoría',
            error: error.message
        });
    }
});

// =====================================================
// FRAUD ALERTS ENDPOINTS
// =====================================================

/**
 * @route   GET /api/audit/:clientId/fraud-alerts
 * @desc    Obtener alertas de fraude
 * @access  Private (Admin)
 */
router.get('/:clientId/fraud-alerts', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { severity, status = 'active', limit = 50, offset = 0 } = req.query;

        let whereClause = 'WHERE fa.client_id = $1';
        let params = [clientId];

        // Filter by severity
        if (severity) {
            whereClause += ` AND fa.severity = $${params.length + 1}`;
            params.push(severity);
        }

        // Filter by status
        if (status === 'resolved') {
            whereClause += ' AND fa.is_resolved = true';
        } else if (status === 'active') {
            whereClause += ' AND fa.is_resolved = false';
        }

        const result = await query(`
            SELECT 
                fa.*,
                u.name as user_name,
                ru.name as resolved_by_name
            FROM restaurant.fraud_alerts fa
            LEFT JOIN restaurant.users u ON fa.user_id = u.id
            LEFT JOIN restaurant.users ru ON fa.resolved_by = ru.id
            ${whereClause}
            ORDER BY fa.created_at DESC
            LIMIT $${params.length + 1} OFFSET $${params.length + 2}
        `, [...params, parseInt(limit), parseInt(offset)]);

        // Get total count
        const countResult = await query(`
            SELECT COUNT(*) as total
            FROM restaurant.fraud_alerts fa
            ${whereClause}
        `, params);

        res.json({
            success: true,
            data: {
                alerts: result.rows,
                total: parseInt(countResult.rows[0].total),
                limit: parseInt(limit),
                offset: parseInt(offset)
            }
        });

    } catch (error) {
        console.error('Error fetching fraud alerts:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener alertas de fraude',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/audit/:clientId/fraud-alerts
 * @desc    Crear nueva alerta de fraude
 * @access  Internal (system generated)
 */
router.post('/:clientId/fraud-alerts', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { userId, alertType, description, severity, evidence } = req.body;

        if (!alertType || !description || !severity) {
            return res.status(400).json({
                success: false,
                message: 'Tipo de alerta, descripción y severidad son requeridos'
            });
        }

        const result = await query(`
            INSERT INTO restaurant.fraud_alerts (
                client_id, user_id, alert_type, description, severity, evidence
            ) VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [clientId, userId, alertType, description, severity, evidence ? JSON.stringify(evidence) : null]);

        res.status(201).json({
            success: true,
            message: 'Alerta de fraude creada exitosamente',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error creating fraud alert:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear alerta de fraude',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/audit/:clientId/fraud-alerts/:alertId/resolve
 * @desc    Marcar alerta de fraude como resuelta
 * @access  Private (Admin)
 */
router.put('/:clientId/fraud-alerts/:alertId/resolve', async (req, res) => {
    try {
        const { clientId, alertId } = req.params;
        const { resolvedBy, resolutionNotes } = req.body;

        if (!resolvedBy) {
            return res.status(400).json({
                success: false,
                message: 'El usuario que resuelve es requerido'
            });
        }

        const result = await query(`
            UPDATE restaurant.fraud_alerts 
            SET is_resolved = true, 
                resolved_by = $1, 
                resolved_at = NOW(), 
                resolution_notes = $2
            WHERE id = $3 AND client_id = $4 AND is_resolved = false
            RETURNING *
        `, [resolvedBy, resolutionNotes, alertId, clientId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Alerta no encontrada o ya resuelta'
            });
        }

        res.json({
            success: true,
            message: 'Alerta marcada como resuelta',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error resolving fraud alert:', error);
        res.status(500).json({
            success: false,
            message: 'Error al resolver alerta de fraude',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/audit/:clientId/fraud-alerts/stats
 * @desc    Obtener estadísticas de alertas de fraude
 * @access  Private (Admin)
 */
router.get('/:clientId/fraud-alerts/stats', async (req, res) => {
    try {
        const { clientId } = req.params;

        // Get fraud alert statistics
        const statsResult = await query(`
            SELECT 
                COUNT(*) as total_alerts,
                COUNT(CASE WHEN is_resolved = false THEN 1 END) as active_alerts,
                COUNT(CASE WHEN is_resolved = true THEN 1 END) as resolved_alerts,
                COUNT(CASE WHEN severity = 'critical' AND is_resolved = false THEN 1 END) as critical_active,
                COUNT(CASE WHEN severity = 'high' AND is_resolved = false THEN 1 END) as high_active,
                COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as alerts_24h,
                COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as alerts_7d
            FROM restaurant.fraud_alerts
            WHERE client_id = $1
        `, [clientId]);

        // Get alerts by type
        const typeResult = await query(`
            SELECT 
                alert_type,
                COUNT(*) as count,
                COUNT(CASE WHEN is_resolved = false THEN 1 END) as active_count
            FROM restaurant.fraud_alerts
            WHERE client_id = $1
            GROUP BY alert_type
            ORDER BY count DESC
        `, [clientId]);

        // Get recent critical alerts
        const criticalResult = await query(`
            SELECT 
                fa.*,
                u.name as user_name
            FROM restaurant.fraud_alerts fa
            LEFT JOIN restaurant.users u ON fa.user_id = u.id
            WHERE fa.client_id = $1 
                AND fa.severity IN ('critical', 'high') 
                AND fa.is_resolved = false
            ORDER BY fa.created_at DESC
            LIMIT 5
        `, [clientId]);

        res.json({
            success: true,
            data: {
                stats: statsResult.rows[0],
                alertsByType: typeResult.rows,
                recentCritical: criticalResult.rows
            }
        });

    } catch (error) {
        console.error('Error fetching fraud alert stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas de alertas',
            error: error.message
        });
    }
});

// =====================================================
// SYSTEM MONITORING ENDPOINTS
// =====================================================

/**
 * @route   POST /api/audit/:clientId/detect-fraud
 * @desc    Ejecutar detección automática de fraude
 * @access  Internal (system cron)
 */
router.post('/:clientId/detect-fraud', async (req, res) => {
    try {
        const { clientId } = req.params;
        const client = await getClient();
        
        let alertsCreated = 0;

        try {
            await client.query('BEGIN');

            // Detect multiple voids by same user in short time
            const voidAlertsResult = await client.query(`
                SELECT 
                    user_id,
                    COUNT(*) as void_count,
                    array_agg(record_id) as affected_orders
                FROM restaurant.audit_logs
                WHERE client_id = $1 
                    AND action_type = 'ORDER_CANCELLED'
                    AND created_at >= NOW() - INTERVAL '2 hours'
                GROUP BY user_id
                HAVING COUNT(*) >= 3
            `, [clientId]);

            for (const alert of voidAlertsResult.rows) {
                await client.query(`
                    INSERT INTO restaurant.fraud_alerts (
                        client_id, user_id, alert_type, description, severity, evidence
                    ) VALUES ($1, $2, $3, $4, $5, $6)
                `, [
                    clientId,
                    alert.user_id,
                    'MULTIPLE_VOIDS',
                    `Usuario canceló ${alert.void_count} órdenes en las últimas 2 horas`,
                    'high',
                    JSON.stringify({ 
                        void_count: alert.void_count, 
                        affected_orders: alert.affected_orders,
                        timeframe: '2 hours'
                    })
                ]);
                alertsCreated++;
            }

            // Detect high discounts by same user
            const discountAlertsResult = await client.query(`
                SELECT 
                    o.user_id,
                    COUNT(*) as high_discount_count,
                    AVG(o.discount_amount) as avg_discount,
                    SUM(o.discount_amount) as total_discounts
                FROM restaurant.orders o
                WHERE o.client_id = $1 
                    AND o.discount_amount > 20  -- More than 20% discount
                    AND o.created_at >= NOW() - INTERVAL '24 hours'
                GROUP BY o.user_id
                HAVING COUNT(*) >= 5 OR SUM(o.discount_amount) > 100
            `, [clientId]);

            for (const alert of discountAlertsResult.rows) {
                await client.query(`
                    INSERT INTO restaurant.fraud_alerts (
                        client_id, user_id, alert_type, description, severity, evidence
                    ) VALUES ($1, $2, $3, $4, $5, $6)
                `, [
                    clientId,
                    alert.user_id,
                    'HIGH_DISCOUNTS',
                    `Usuario aplicó ${alert.high_discount_count} descuentos altos en 24 horas (promedio: ${Math.round(alert.avg_discount)}%)`,
                    alert.total_discounts > 200 ? 'critical' : 'high',
                    JSON.stringify({ 
                        high_discount_count: alert.high_discount_count,
                        avg_discount: alert.avg_discount,
                        total_discounts: alert.total_discounts,
                        timeframe: '24 hours'
                    })
                ]);
                alertsCreated++;
            }

            // Detect unusual login patterns (if user has login activity)
            const loginAlertsResult = await client.query(`
                SELECT 
                    user_id,
                    COUNT(DISTINCT ip_address) as unique_ips,
                    array_agg(DISTINCT ip_address) as ip_addresses
                FROM restaurant.audit_logs
                WHERE client_id = $1 
                    AND action_type = 'USER_LOGIN'
                    AND created_at >= NOW() - INTERVAL '1 hour'
                    AND ip_address IS NOT NULL
                GROUP BY user_id
                HAVING COUNT(DISTINCT ip_address) >= 3
            `, [clientId]);

            for (const alert of loginAlertsResult.rows) {
                await client.query(`
                    INSERT INTO restaurant.fraud_alerts (
                        client_id, user_id, alert_type, description, severity, evidence
                    ) VALUES ($1, $2, $3, $4, $5, $6)
                `, [
                    clientId,
                    alert.user_id,
                    'UNUSUAL_LOGIN_PATTERN',
                    `Usuario se conectó desde ${alert.unique_ips} IPs diferentes en 1 hora`,
                    'medium',
                    JSON.stringify({ 
                        unique_ips: alert.unique_ips,
                        ip_addresses: alert.ip_addresses,
                        timeframe: '1 hour'
                    })
                ]);
                alertsCreated++;
            }

            await client.query('COMMIT');

            res.json({
                success: true,
                message: `Detección de fraude completada. ${alertsCreated} alertas creadas`,
                data: { alertsCreated }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error in fraud detection:', error);
        res.status(500).json({
            success: false,
            message: 'Error en detección de fraude',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/audit/:clientId/dashboard
 * @desc    Dashboard de auditoría
 * @access  Private (Admin)
 */
router.get('/:clientId/dashboard', async (req, res) => {
    try {
        const { clientId } = req.params;

        // Get audit overview stats
        const statsResult = await query(`
            SELECT 
                COUNT(*) as total_logs,
                COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as logs_24h,
                COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as logs_7d,
                COUNT(DISTINCT user_id) as unique_users_active,
                COUNT(DISTINCT table_affected) as unique_tables_affected
            FROM restaurant.audit_logs
            WHERE client_id = $1
        `, [clientId]);

        // Get fraud alert stats
        const fraudStatsResult = await query(`
            SELECT 
                COUNT(*) as total_alerts,
                COUNT(CASE WHEN is_resolved = false THEN 1 END) as active_alerts,
                COUNT(CASE WHEN severity = 'critical' AND is_resolved = false THEN 1 END) as critical_alerts,
                COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as alerts_24h
            FROM restaurant.fraud_alerts
            WHERE client_id = $1
        `, [clientId]);

        // Get recent activity summary
        const recentActivityResult = await query(`
            SELECT 
                action_type,
                COUNT(*) as count
            FROM restaurant.audit_logs
            WHERE client_id = $1 
                AND created_at >= NOW() - INTERVAL '24 hours'
            GROUP BY action_type
            ORDER BY count DESC
            LIMIT 10
        `, [clientId]);

        // Get most active users
        const activeUsersResult = await query(`
            SELECT 
                al.user_id,
                u.name as user_name,
                COUNT(*) as activity_count
            FROM restaurant.audit_logs al
            LEFT JOIN restaurant.users u ON al.user_id::uuid = u.id
            WHERE al.client_id = $1 
                AND al.created_at >= NOW() - INTERVAL '7 days'
            GROUP BY al.user_id, u.name
            ORDER BY activity_count DESC
            LIMIT 5
        `, [clientId]);

        // Get recent critical alerts
        const recentAlertsResult = await query(`
            SELECT 
                fa.*,
                u.name as user_name
            FROM restaurant.fraud_alerts fa
            LEFT JOIN restaurant.users u ON fa.user_id = u.id
            WHERE fa.client_id = $1 
                AND fa.is_resolved = false
            ORDER BY 
                CASE fa.severity 
                    WHEN 'critical' THEN 1 
                    WHEN 'high' THEN 2 
                    WHEN 'medium' THEN 3 
                    ELSE 4 
                END,
                fa.created_at DESC
            LIMIT 5
        `, [clientId]);

        res.json({
            success: true,
            data: {
                auditStats: statsResult.rows[0],
                fraudStats: fraudStatsResult.rows[0],
                recentActivity: recentActivityResult.rows,
                activeUsers: activeUsersResult.rows,
                recentAlerts: recentAlertsResult.rows
            }
        });

    } catch (error) {
        console.error('Error fetching audit dashboard:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener dashboard de auditoría',
            error: error.message
        });
    }
});

module.exports = router;