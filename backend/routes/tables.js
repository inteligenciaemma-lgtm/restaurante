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
        
        // Lógica para actualizar el estado de la mesa en la base de datos
        // (Aquí iría la actualización real en la BD)
        
        // INTELIGENCIA ACTIVA: Si la mesa se libera, actualizar tiempos de ocupación
        if (status === 'available' && occupationStartTime) {
            const occupationEnd = new Date();
            const occupationStart = new Date(occupationStartTime);
            const occupationMinutes = Math.round((occupationEnd - occupationStart) / (1000 * 60));
            
            await WaitTimeService.updateOccupationTime(clientId, tableId, occupationMinutes);
        }
        
        res.json({ 
            success: true,
            message: `Estado de la mesa ${tableId} actualizado a ${status}`,
            data: { tableId, status }
        });
        
    } catch (error) {
        console.error('Error actualizando estado de mesa:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno al actualizar estado de mesa'
        });
    }
});

module.exports = router;
