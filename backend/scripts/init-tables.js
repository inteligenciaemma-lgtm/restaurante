const { query } = require('../config/database');

async function initializeTables() {
    try {
        console.log('🏗️ Inicializando mesas por defecto para cliente de prueba...');
        
        const clientId = '33333333-3333-3333-3333-333333333331';
        
        // Verificar si ya existen mesas para este cliente
        const existingTables = await query(`
            SELECT COUNT(*) FROM restaurant.tables WHERE client_id = $1
        `, [clientId]);
        
        if (parseInt(existingTables.rows[0].count) > 0) {
            console.log('✅ Ya existen mesas para este cliente');
            return;
        }
        
        // Crear mesas por defecto
        const defaultTables = [
            { number: '1', capacity: 2, x: 1.0, y: 1.0, area: 'interior' },
            { number: '2', capacity: 4, x: 3.0, y: 1.0, area: 'interior' },
            { number: '3', capacity: 4, x: 5.0, y: 1.0, area: 'interior' },
            { number: '4', capacity: 6, x: 7.0, y: 1.0, area: 'interior' },
            { number: '5', capacity: 2, x: 1.0, y: 3.0, area: 'interior' },
            { number: '6', capacity: 4, x: 3.0, y: 3.0, area: 'interior' },
            { number: '7', capacity: 4, x: 5.0, y: 3.0, area: 'interior' },
            { number: '8', capacity: 8, x: 7.0, y: 3.0, area: 'interior' },
            { number: '9', capacity: 2, x: 1.0, y: 5.0, area: 'terraza' },
            { number: '10', capacity: 4, x: 3.0, y: 5.0, area: 'terraza' },
            { number: '11', capacity: 6, x: 5.0, y: 5.0, area: 'terraza' },
            { number: '12', capacity: 4, x: 7.0, y: 5.0, area: 'terraza' },
        ];
        
        for (const table of defaultTables) {
            await query(`
                INSERT INTO restaurant.tables (client_id, table_number, capacity, position_x, position_y, area, status)
                VALUES ($1, $2, $3, $4, $5, $6, 'available')
            `, [clientId, table.number, table.capacity, table.x, table.y, table.area]);
            
            console.log(`✅ Mesa ${table.number} creada (${table.capacity} personas)`);
        }
        
        // Crear algunas reservas de ejemplo
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const reservation1Time = new Date(now.getTime() + 2 * 60 * 60 * 1000); // En 2 horas
        const reservation2Time = new Date(now.getTime() + 4 * 60 * 60 * 1000); // En 4 horas
        
        await query(`
            INSERT INTO restaurant.reservations (
                client_id, customer_name, customer_phone, party_size, 
                reservation_date, reservation_time, status, special_requests
            ) VALUES 
            ($1, 'Juan Pérez', '+57 300 123 4567', 4, $2, $3, 'confirmed', 'Cumpleaños - mesa cerca de la ventana'),
            ($1, 'María García', '+57 310 987 6543', 2, $2, $4, 'confirmed', NULL)
        `, [clientId, today, reservation1Time.toISOString(), reservation2Time.toISOString()]);
        
        console.log('✅ Reservas de ejemplo creadas');
        
        // Cambiar estado de algunas mesas para demostración
        await query(`
            UPDATE restaurant.tables 
            SET status = 'occupied' 
            WHERE client_id = $1 AND table_number IN ('3', '7')
        `, [clientId]);
        
        await query(`
            UPDATE restaurant.tables 
            SET status = 'reserved' 
            WHERE client_id = $1 AND table_number = '5'
        `, [clientId]);
        
        console.log('✅ Estados de mesa actualizados para demostración');
        
        console.log('🎉 Inicialización de mesas completada exitosamente');
        
    } catch (error) {
        console.error('❌ Error inicializando mesas:', error);
        throw error;
    }
}

if (require.main === module) {
    initializeTables()
        .then(() => {
            console.log('✅ Script de inicialización completado');
            process.exit(0);
        })
        .catch((error) => {
            console.error('❌ Error en script de inicialización:', error);
            process.exit(1);
        });
}

module.exports = { initializeTables };