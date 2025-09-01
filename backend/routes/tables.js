const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { WaitTimeService } = require('../services/activeIntelligenceService');

/**
 * @route   GET api/tables/:clientId/list
 * @desc    Obtener todas las mesas de un cliente
 * @access  Private
 */
router.get('/:clientId/list', async (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log('📋 Getting tables for client:', clientId);
        
        const tablesQuery = `
            SELECT 
                id,
                table_number,
                capacity,
                status,
                position_x,
                position_y,
                is_active,
                created_at,
                updated_at
            FROM restaurant.tables
            WHERE client_id = $1 AND is_active = true
            ORDER BY CAST(table_number AS INTEGER)
        `;
        
        const tables = await db.query(tablesQuery, [clientId]);
        
        console.log('✅ Tables retrieved:', tables.rows.length);
        
        res.json({
            success: true,
            data: tables.rows
        });
        
    } catch (error) {
        console.error('❌ Error getting tables:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener las mesas'
        });
    }
});

/**
 * @route   GET api/tables/:clientId/status
 * @desc    Obtener estadísticas del estado de las mesas
 * @access  Private
 */
router.get('/:clientId/status', async (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log('📊 Getting table status for client:', clientId);
        
        const statusQuery = `
            SELECT 
                status,
                COUNT(*) as count
            FROM restaurant.tables
            WHERE client_id = $1 AND is_active = true
            GROUP BY status
        `;
        
        const statusResult = await db.query(statusQuery, [clientId]);
        
        // Procesar resultados en formato útil
        const stats = {
            available: 0,
            occupied: 0,
            reserved: 0,
            cleaning: 0,
            maintenance: 0,
            total: 0
        };
        
        statusResult.rows.forEach(row => {
            stats[row.status] = parseInt(row.count);
            stats.total += parseInt(row.count);
        });
        
        // Calcular tiempo promedio de espera (simulado por ahora)
        const avgWaitTime = Math.floor(Math.random() * 30) + 5;
        
        console.log('✅ Table status retrieved');
        
        res.json({
            success: true,
            data: {
                ...stats,
                avgWaitTime
            }
        });
        
    } catch (error) {
        console.error('❌ Error getting table status:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el estado de las mesas'
        });
    }
});

/**
 * @route   GET api/tables/map
 * @desc    Obtener la configuración actual del mapa de mesas
 * @access  Private
 */
router.get('/map', (req, res) => {
    // Lógica para obtener la posición y estado de todas las mesas
    res.json({ msg: 'Obtener mapa de mesas' });
});

/**
 * @route   POST api/tables/map
 * @desc    Guardar/actualizar la configuración del mapa de mesas
 * @access  Private (Admin)
 */
router.post('/map', (req, res) => {
    const { tables } = req.body; // tables es un array de objetos { id, x, y, shape }
    // Lógica para guardar la nueva disposición de las mesas
    res.json({ msg: 'Mapa de mesas guardado con éxito' });
});

/**
 * @route   GET api/tables/:clientId/wait-time
 * @desc    Calcular tiempo de espera para un grupo (INTELIGENCIA ACTIVA)
 * @access  Private
 */
router.get('/:clientId/wait-time', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { partySize } = req.query;
        
        if (!partySize || parseInt(partySize) <= 0) {
            return res.status(400).json({
                success: false,
                error: 'Se requiere el tamaño del grupo (partySize)'
            });
        }
        
        // INTELIGENCIA ACTIVA: Calcular tiempo de espera en tiempo real
        const waitTimeEstimate = await WaitTimeService.calculateWaitTime(
            clientId,
            parseInt(partySize)
        );
        
        res.json({
            success: true,
            data: waitTimeEstimate
        });
        
    } catch (error) {
        console.error('Error calculando tiempo de espera:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno al calcular tiempo de espera'
        });
    }
});

/**
 * @route   PUT api/tables/:clientId/:tableId/status
 * @desc    Actualizar el estado de una mesa (CON ANÁLISIS DE OCUPACIÓN)
 * @access  Private
 */
router.put('/:clientId/:tableId/status', async (req, res) => {
    try {
        const { clientId, tableId } = req.params;
        const { status, occupationStartTime } = req.body;
        
        console.log(`🔄 Updating table ${tableId} status to: ${status}`);
        
        // Validar estados válidos
        const validStatuses = ['available', 'occupied', 'reserved', 'cleaning', 'maintenance'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid status',
                validStatuses
            });
        }
        
        // Actualizar estado de la mesa en la base de datos
        const updateQuery = `
            UPDATE restaurant.tables 
            SET status = $1, updated_at = CURRENT_TIMESTAMP
            WHERE id = $2 AND client_id = $3
            RETURNING *
        `;
        
        const result = await db.query(updateQuery, [status, tableId, clientId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Table not found'
            });
        }
        
        const table = result.rows[0];
        
        // INTELIGENCIA ACTIVA: Si la mesa se libera, actualizar tiempos de ocupación
        if (status === 'available' && occupationStartTime) {
            try {
                const occupationEnd = new Date();
                const occupationStart = new Date(occupationStartTime);
                const occupationMinutes = Math.round((occupationEnd - occupationStart) / (1000 * 60));
                
                await WaitTimeService.updateOccupationTime(clientId, tableId, occupationMinutes);
                console.log(`⏱️ Occupation time recorded: ${occupationMinutes} minutes`);
            } catch (waitTimeError) {
                console.warn('⚠️ Error updating occupation time:', waitTimeError);
            }
        }
        
        console.log(`✅ Table ${table.table_number} status updated to: ${status}`);
        
        res.json({ 
            success: true,
            message: `Estado de la mesa ${table.table_number} actualizado a ${status}`,
            data: table
        });
        
    } catch (error) {
        console.error('❌ Error actualizando estado de mesa:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno al actualizar estado de mesa',
            details: error.message
        });
    }
});

/**
 * @route   GET api/tables/reservations/:clientId/today
 * @desc    Obtener reservas de hoy para un cliente
 * @access  Private
 */
router.get('/reservations/:clientId/today', async (req, res) => {
    try {
        const { clientId } = req.params;
        
        const today = new Date().toISOString().split('T')[0];
        
        console.log(`📅 Loading today's reservations for client: ${clientId}, date: ${today}`);
        
        const reservationsQuery = `
            SELECT 
                r.*,
                t.table_number
            FROM restaurant.reservations r
            LEFT JOIN restaurant.tables t ON r.table_id = t.id
            WHERE r.client_id = $1 AND DATE(r.reservation_date) = $2
            ORDER BY r.reservation_time
        `;
        
        const result = await db.query(reservationsQuery, [clientId, today]);
        
        console.log(`✅ Found ${result.rows.length} reservations for today`);
        
        res.json({
            success: true,
            data: result.rows
        });
        
    } catch (error) {
        console.error('❌ Error loading reservations:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to load reservations',
            details: error.message
        });
    }
});

/**
 * @route   POST api/tables/reservations/:clientId/create
 * @desc    Crear nueva reserva
 * @access  Private
 */
router.post('/reservations/:clientId/create', async (req, res) => {
    try {
        const { clientId } = req.params;
        const {
            customerName,
            customerPhone,
            customerEmail,
            partySize,
            reservationDate,
            reservationTime,
            tablePreference,
            specialRequests
        } = req.body;
        
        console.log('📝 Creating new reservation:', {
            customer: customerName,
            phone: customerPhone,
            date: reservationDate,
            time: reservationTime
        });
        
        // Validar campos requeridos
        if (!customerName || !customerPhone || !partySize || !reservationDate || !reservationTime) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                required: ['customerName', 'customerPhone', 'partySize', 'reservationDate', 'reservationTime']
            });
        }
        
        // Crear reserva
        const crypto = require('crypto');
        const reservationId = crypto.randomUUID();
        const reservationDateTime = new Date(`${reservationDate}T${reservationTime}`);
        
        const insertQuery = `
            INSERT INTO restaurant.reservations (
                id, client_id, customer_name, customer_phone, customer_email,
                party_size, reservation_date, reservation_time, table_preference,
                special_requests, status, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)
            RETURNING *
        `;
        
        const result = await db.query(insertQuery, [
            reservationId,
            clientId,
            customerName,
            customerPhone,
            customerEmail || null,
            parseInt(partySize),
            reservationDate,
            reservationDateTime.toISOString(),
            tablePreference || null,
            specialRequests || null,
            'confirmed'
        ]);
        
        const reservation = result.rows[0];
        
        console.log(`✅ Reservation created with ID: ${reservationId}`);
        
        res.json({
            success: true,
            data: reservation,
            message: 'Reservation created successfully'
        });
        
    } catch (error) {
        console.error('❌ Error creating reservation:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create reservation',
            details: error.message
        });
    }
});

/**
 * @route   GET api/tables/:clientId/stats
 * @desc    Obtener estadísticas detalladas de mesas (nuevo endpoint)
 * @access  Private
 */
router.get('/:clientId/stats', async (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log(`📈 Loading detailed table stats for client: ${clientId}`);
        
        const statsQuery = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
                SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied,
                SUM(CASE WHEN status = 'reserved' THEN 1 ELSE 0 END) as reserved,
                SUM(CASE WHEN status = 'cleaning' THEN 1 ELSE 0 END) as cleaning,
                SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
            FROM restaurant.tables 
            WHERE client_id = $1 AND is_active = true
        `;
        
        const result = await db.query(statsQuery, [clientId]);
        const stats = result.rows[0];
        
        // Calcular tiempo promedio de espera usando el servicio de inteligencia
        let avgWaitTime = '12m';
        try {
            const waitTimeEstimate = await WaitTimeService.calculateWaitTime(clientId, 4); // Para grupo de 4
            avgWaitTime = `${waitTimeEstimate.estimatedWaitMinutes}m`;
        } catch (waitError) {
            console.warn('⚠️ Error calculating wait time, using default:', waitError);
        }
        
        const finalStats = {
            total: parseInt(stats.total),
            available: parseInt(stats.available),
            occupied: parseInt(stats.occupied),
            reserved: parseInt(stats.reserved),
            cleaning: parseInt(stats.cleaning),
            maintenance: parseInt(stats.maintenance),
            avgWaitTime
        };
        
        console.log('✅ Detailed table stats calculated:', finalStats);
        
        res.json({
            success: true,
            data: finalStats
        });
        
    } catch (error) {
        console.error('❌ Error loading detailed table stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to load table stats',
            details: error.message
        });
    }
});

module.exports = router;
