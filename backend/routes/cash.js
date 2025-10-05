const express = require('express');
const router = express.Router();
const db = require('../config/database');

/**
 * @route   GET api/cash/:clientId/status
 * @desc    Obtener el estado actual de la caja
 * @access  Private
 */
router.get('/:clientId/status', async (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log('📊 Getting cash status for client:', clientId);
        
        // Verificar si hay un turno activo (caja abierta)
        const openShiftQuery = `
            SELECT 
                id,
                start_time,
                total_sales,
                user_id,
                shift_type
            FROM restaurant.shifts
            WHERE client_id = $1 AND end_time IS NULL AND is_active = true
            ORDER BY start_time DESC
            LIMIT 1
        `;
        
        const openShift = await db.query(openShiftQuery, [clientId]);
        const isOpen = openShift.rows.length > 0;
        
        // Obtener estadísticas del día
        const today = new Date().toISOString().split('T')[0];
        
        const dailyStatsQuery = `
            SELECT 
                COUNT(*) as daily_transactions,
                COALESCE(SUM(total_amount), 0) as daily_sales
            FROM restaurant.orders 
            WHERE client_id = $1 
            AND DATE(created_at) = $2
            AND status = 'completed'
        `;
        
        const dailyStats = await db.query(dailyStatsQuery, [clientId, today]);
        
        // Obtener último cierre de caja para balance inicial estimado
        const lastCloseoutQuery = `
            SELECT actual_cash
            FROM restaurant.shift_closeouts
            WHERE client_id = $1
            ORDER BY closed_at DESC
            LIMIT 1
        `;
        
        const lastCloseout = await db.query(lastCloseoutQuery, [clientId]);
        const estimatedOpeningBalance = lastCloseout.rows[0]?.actual_cash || 0;
        
        const response = {
            success: true,
            data: {
                isOpen,
                openingBalance: estimatedOpeningBalance,
                currentBalance: isOpen ? parseFloat(openShift.rows[0].total_sales) + parseFloat(estimatedOpeningBalance) : parseFloat(estimatedOpeningBalance),
                dailyTransactions: parseInt(dailyStats.rows[0].daily_transactions),
                dailySales: parseFloat(dailyStats.rows[0].daily_sales),
                openedAt: isOpen ? openShift.rows[0].start_time : null,
                openedBy: isOpen ? openShift.rows[0].user_id : null,
                movements: [], // Los movimientos se manejan a través de orders
                lastOperation: isOpen ? openShift.rows[0].start_time : null,
                currentShiftId: isOpen ? openShift.rows[0].id : null
            }
        };
        
        console.log('✅ Cash status retrieved successfully');
        res.json(response);
        
    } catch (error) {
        console.error('❌ Error getting cash status:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el estado de caja'
        });
    }
});

/**
 * @route   POST api/cash/:clientId/open
 * @desc    Abrir la caja para un turno
 * @access  Private
 */
router.post('/:clientId/open', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { openingBalance, userId = 'admin', notes = '' } = req.body;
        
        console.log('💰 Opening cash for client:', clientId, 'with balance:', openingBalance);
        
        // Verificar si ya hay un turno activo
        const existingShiftQuery = `
            SELECT id FROM restaurant.shifts
            WHERE client_id = $1 AND end_time IS NULL AND is_active = true
        `;
        
        const existingShift = await db.query(existingShiftQuery, [clientId]);
        
        if (existingShift.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Ya existe un turno activo'
            });
        }
        
        // Crear nuevo turno
        const openShiftQuery = `
            INSERT INTO restaurant.shifts (
                client_id, 
                user_id,
                start_time,
                shift_type,
                total_sales,
                is_active
            )
            VALUES ($1, $2, NOW(), $3, 0, true)
            RETURNING id, start_time
        `;
        
        // Determinar tipo de turno basado en la hora
        const hour = new Date().getHours();
        let shiftType = 'morning';
        if (hour >= 12 && hour < 18) shiftType = 'afternoon';
        else if (hour >= 18) shiftType = 'night';
        
        const result = await db.query(openShiftQuery, [
            clientId, 
            userId,
            shiftType
        ]);
        
        console.log('✅ Cash opened successfully with ID:', result.rows[0].id);
        
        res.status(201).json({
            success: true,
            message: 'Caja abierta exitosamente',
            data: {
                sessionId: result.rows[0].id,
                openedAt: result.rows[0].opened_at,
                openingBalance: parseFloat(openingBalance)
            }
        });
        
    } catch (error) {
        console.error('❌ Error opening cash:', error);
        res.status(500).json({
            success: false,
            message: 'Error al abrir la caja'
        });
    }
});

/**
 * @route   POST api/cash/:clientId/close
 * @desc    Cerrar la caja al final de un turno
 * @access  Private
 */
router.post('/:clientId/close', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { closingBalance, userId = 'admin', notes = '' } = req.body;
        
        console.log('🔒 Closing cash for client:', clientId, 'with balance:', closingBalance);
        
        // Encontrar el turno activo
        const openShiftQuery = `
            SELECT 
                id, 
                total_sales,
                start_time,
                user_id
            FROM restaurant.shifts
            WHERE client_id = $1 AND end_time IS NULL AND is_active = true
        `;
        
        const openShift = await db.query(openShiftQuery, [clientId]);
        
        if (openShift.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay un turno activo'
            });
        }
        
        const shift = openShift.rows[0];
        
        // Obtener balance inicial estimado del último cierre
        const lastCloseoutQuery = `
            SELECT actual_cash
            FROM restaurant.shift_closeouts
            WHERE client_id = $1
            ORDER BY closed_at DESC
            LIMIT 1
        `;
        
        const lastCloseout = await db.query(lastCloseoutQuery, [clientId]);
        const openingBalance = lastCloseout.rows[0]?.actual_cash || 0;
        
        const expectedBalance = parseFloat(openingBalance) + parseFloat(shift.total_sales);
        const actualBalance = parseFloat(closingBalance);
        
        // Cerrar el turno
        const closeShiftQuery = `
            UPDATE restaurant.shifts 
            SET 
                end_time = NOW(),
                is_active = false
            WHERE id = $1
            RETURNING end_time
        `;
        
        const shiftResult = await db.query(closeShiftQuery, [shift.id]);
        
        // Crear el registro de cierre de caja
        const closeoutQuery = `
            INSERT INTO restaurant.shift_closeouts (
                client_id,
                shift_id,
                expected_cash,
                actual_cash,
                notes,
                closed_by,
                closed_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            RETURNING id
        `;
        
        const result = await db.query(closeoutQuery, [
            clientId,
            shift.id,
            expectedBalance,
            actualBalance,
            notes,
            userId
        ]);
        
        const difference = actualBalance - expectedBalance;
        
        console.log('✅ Cash closed successfully with difference:', difference);
        
        res.json({
            success: true,
            message: 'Caja cerrada exitosamente',
            data: {
                shiftId: shift.id,
                closeoutId: result.rows[0].id,
                closedAt: shiftResult.rows[0].end_time,
                closingBalance: actualBalance,
                expectedBalance,
                difference,
                openingBalance: parseFloat(openingBalance)
            }
        });
        
    } catch (error) {
        console.error('❌ Error closing cash:', error);
        res.status(500).json({
            success: false,
            message: 'Error al cerrar la caja'
        });
    }
});

/**
 * @route   POST api/cash/:clientId/movement
 * @desc    Registrar un movimiento de caja (ajuste manual)
 * @access  Private
 */
router.post('/:clientId/movement', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { 
            movementType, 
            amount, 
            reason, 
            notes = '',
            userId = 'admin' 
        } = req.body;
        
        console.log('📊 Processing cash movement:', { movementType, amount, reason });
        
        // Verificar que hay un turno activo
        const activeShiftQuery = `
            SELECT id, total_sales 
            FROM restaurant.shifts
            WHERE client_id = $1 AND end_time IS NULL AND is_active = true
        `;
        
        const activeShift = await db.query(activeShiftQuery, [clientId]);
        
        if (activeShift.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay un turno activo'
            });
        }
        
        const shift = activeShift.rows[0];
        
        // Calcular el impacto del movimiento en las ventas del turno
        let adjustment = parseFloat(amount);
        if (movementType === 'expense') {
            adjustment = -Math.abs(adjustment);
        } else if (movementType === 'income') {
            adjustment = Math.abs(adjustment);
        }
        
        // Actualizar las ventas totales del turno (esto afecta el balance esperado)
        const newTotalSales = parseFloat(shift.total_sales) + adjustment;
        
        const updateShiftQuery = `
            UPDATE restaurant.shifts 
            SET total_sales = $1
            WHERE id = $2
        `;
        
        await db.query(updateShiftQuery, [newTotalSales, shift.id]);
        
        // Registrar en audit log
        const auditQuery = `
            INSERT INTO restaurant.audit_logs (
                client_id,
                user_id,
                action_type,
                table_affected,
                record_id,
                new_values,
                created_at
            )
            VALUES ($1, $2, 'MANUAL_CASH_ADJUSTMENT', 'shifts', $3, $4, NOW())
        `;
        
        await db.query(auditQuery, [
            clientId,
            userId,
            shift.id,
            JSON.stringify({
                movement_type: movementType,
                amount: adjustment,
                reason,
                notes,
                previous_total_sales: shift.total_sales,
                new_total_sales: newTotalSales
            })
        ]);
        
        console.log('✅ Movement processed successfully, new shift total:', newTotalSales);
        
        res.status(201).json({
            success: true,
            message: 'Movimiento registrado exitosamente',
            data: {
                shiftId: shift.id,
                adjustment,
                newTotalSales,
                reason
            }
        });
        
    } catch (error) {
        console.error('❌ Error processing movement:', error);
        res.status(500).json({
            success: false,
            message: 'Error al procesar el movimiento'
        });
    }
});

/**
 * @route   GET api/cash/:clientId/history
 * @desc    Obtener el historial de cierres de caja
 * @access  Private
 */
router.get('/:clientId/history', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { page = 1, limit = 10 } = req.query;
        
        console.log('📋 Getting cash history for client:', clientId);
        
        const offset = (page - 1) * limit;
        
        const historyQuery = `
            SELECT 
                sc.id,
                sc.expected_cash as expected_balance,
                sc.actual_cash as closing_balance,
                sc.difference,
                sc.closed_at,
                sc.closed_by,
                sc.notes,
                s.start_time as opened_at,
                s.user_id as opened_by,
                s.shift_type,
                s.total_sales
            FROM restaurant.shift_closeouts sc
            JOIN restaurant.shifts s ON sc.shift_id = s.id
            WHERE sc.client_id = $1
            ORDER BY sc.closed_at DESC
            LIMIT $2 OFFSET $3
        `;
        
        const history = await db.query(historyQuery, [clientId, limit, offset]);
        
        // Contar total de registros
        const countQuery = `
            SELECT COUNT(*) as total
            FROM restaurant.shift_closeouts
            WHERE client_id = $1
        `;
        
        const countResult = await db.query(countQuery, [clientId]);
        const total = parseInt(countResult.rows[0].total);
        
        console.log('✅ History retrieved:', history.rows.length, 'sessions');
        
        res.json({
            success: true,
            data: history.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
        
    } catch (error) {
        console.error('❌ Error getting history:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el historial'
        });
    }
});

/**
 * @route   GET api/cash/:clientId/movements
 * @desc    Obtener movimientos de caja
 * @access  Private
 */
router.get('/:clientId/movements', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { date, sessionId, page = 1, limit = 20 } = req.query;
        
        console.log('📊 Getting cash movements for client:', clientId);
        
        let whereConditions = ['client_id = $1'];
        const params = [clientId];
        let paramIndex = 2;
        
        if (date) {
            whereConditions.push(`DATE(created_at) = $${paramIndex}`);
            params.push(date);
            paramIndex++;
        }
        
        if (sessionId) {
            whereConditions.push(`session_id = $${paramIndex}`);
            params.push(sessionId);
            paramIndex++;
        }
        
        const offset = (page - 1) * limit;
        
        const movementsQuery = `
            SELECT 
                id,
                movement_type,
                amount,
                reason,
                notes,
                user_id,
                created_at
            FROM restaurant.cash_movements
            WHERE ${whereConditions.join(' AND ')}
            ORDER BY created_at DESC
            LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
        `;
        
        params.push(limit, offset);
        
        const movements = await db.query(movementsQuery, params);
        
        console.log('✅ Movements retrieved:', movements.rows.length);
        
        res.json({
            success: true,
            data: movements.rows
        });
        
    } catch (error) {
        console.error('❌ Error getting movements:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener los movimientos'
        });
    }
});

/**
 * @route   GET api/cash/:clientId/report/daily
 * @desc    Generar reporte diario de caja
 * @access  Private
 */
router.get('/:clientId/report/daily', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { date = new Date().toISOString().split('T')[0] } = req.query;
        
        console.log('📋 Generating daily report for:', date);
        
        // Obtener sesiones del día
        const sessionsQuery = `
            SELECT 
                opening_balance,
                closing_balance,
                expected_balance,
                difference,
                opened_at,
                closed_at,
                opened_by,
                closed_by
            FROM restaurant.cash_sessions
            WHERE client_id = $1 AND DATE(opened_at) = $2
            ORDER BY opened_at
        `;
        
        const sessions = await db.query(sessionsQuery, [clientId, date]);
        
        // Obtener ventas del día
        const salesQuery = `
            SELECT 
                COUNT(*) as total_orders,
                COALESCE(SUM(total_amount), 0) as total_sales,
                payment_method,
                COUNT(*) as count_by_method
            FROM restaurant.orders 
            WHERE client_id = $1 
            AND DATE(created_at) = $2
            AND status = 'completed'
            GROUP BY payment_method
        `;
        
        const sales = await db.query(salesQuery, [clientId, date]);
        
        // Obtener movimientos del día
        const movementsQuery = `
            SELECT 
                movement_type,
                SUM(amount) as total_amount,
                COUNT(*) as count
            FROM restaurant.cash_movements
            WHERE client_id = $1 AND DATE(created_at) = $2
            GROUP BY movement_type
        `;
        
        const movements = await db.query(movementsQuery, [clientId, date]);
        
        const report = {
            date,
            sessions: sessions.rows,
            sales: sales.rows,
            movements: movements.rows,
            summary: {
                totalSessions: sessions.rows.length,
                totalSales: sales.rows.reduce((sum, row) => sum + parseFloat(row.total_sales), 0),
                totalOrders: sales.rows.reduce((sum, row) => sum + parseInt(row.total_orders), 0)
            }
        };
        
        console.log('✅ Daily report generated');
        
        res.json({
            success: true,
            data: report
        });
        
    } catch (error) {
        console.error('❌ Error generating report:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar el reporte'
        });
    }
});

module.exports = router;
