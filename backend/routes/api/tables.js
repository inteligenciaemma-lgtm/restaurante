const express = require('express');
const router = express.Router();
const Database = require('better-sqlite3');
const path = require('path');

// Database connection
const dbPath = path.join(__dirname, '../../data/gastropyme.db');
const db = new Database(dbPath);

// Ensure tables exist
db.exec(`
    CREATE TABLE IF NOT EXISTS tables (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        table_number TEXT NOT NULL,
        capacity INTEGER NOT NULL,
        status TEXT DEFAULT 'available',
        position_x REAL DEFAULT 0,
        position_y REAL DEFAULT 0,
        floor TEXT DEFAULT 'main',
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(client_id, table_number)
    );

    CREATE TABLE IF NOT EXISTS reservations (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        table_id TEXT,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_email TEXT,
        party_size INTEGER NOT NULL,
        reservation_date DATE NOT NULL,
        reservation_time DATETIME NOT NULL,
        status TEXT DEFAULT 'confirmed',
        special_requests TEXT,
        table_preference TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (client_id) REFERENCES clients(id),
        FOREIGN KEY (table_id) REFERENCES tables(id)
    );

    CREATE INDEX IF NOT EXISTS idx_tables_client ON tables(client_id);
    CREATE INDEX IF NOT EXISTS idx_tables_status ON tables(status);
    CREATE INDEX IF NOT EXISTS idx_reservations_client ON reservations(client_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(reservation_date);
`);

// Generate UUID
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Initialize default tables for a client
function initializeDefaultTables(clientId) {
    const defaultTables = [
        { number: '1', capacity: 2, x: 1.0, y: 1.0 },
        { number: '2', capacity: 4, x: 3.0, y: 1.0 },
        { number: '3', capacity: 4, x: 5.0, y: 1.0 },
        { number: '4', capacity: 6, x: 7.0, y: 1.0 },
        { number: '5', capacity: 2, x: 1.0, y: 3.0 },
        { number: '6', capacity: 4, x: 3.0, y: 3.0 },
        { number: '7', capacity: 4, x: 5.0, y: 3.0 },
        { number: '8', capacity: 8, x: 7.0, y: 3.0 },
        { number: '9', capacity: 2, x: 1.0, y: 5.0 },
        { number: '10', capacity: 4, x: 3.0, y: 5.0 },
        { number: '11', capacity: 6, x: 5.0, y: 5.0 },
        { number: '12', capacity: 4, x: 7.0, y: 5.0 },
    ];

    const insertTable = db.prepare(`
        INSERT OR IGNORE INTO tables (id, client_id, table_number, capacity, position_x, position_y, floor)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const table of defaultTables) {
        insertTable.run(
            generateUUID(),
            clientId,
            table.number,
            table.capacity,
            table.x,
            table.y,
            'main'
        );
    }
}

// GET /api/tables/:clientId/list
router.get('/:clientId/list', (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log(`📊 Loading tables for client: ${clientId}`);
        
        // Check if tables exist, if not initialize defaults
        const tableCount = db.prepare('SELECT COUNT(*) as count FROM tables WHERE client_id = ?').get(clientId);
        
        if (tableCount.count === 0) {
            console.log('🏗️ Initializing default tables for client');
            initializeDefaultTables(clientId);
        }
        
        const tables = db.prepare(`
            SELECT * FROM tables 
            WHERE client_id = ? AND is_active = 1 
            ORDER BY CAST(table_number AS INTEGER)
        `).all(clientId);
        
        console.log(`✅ Found ${tables.length} tables for client`);
        
        res.json({
            success: true,
            data: tables,
            message: `Loaded ${tables.length} tables`
        });
        
    } catch (error) {
        console.error('❌ Error loading tables:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to load tables',
            details: error.message
        });
    }
});

// GET /api/tables/:clientId/stats
router.get('/:clientId/stats', (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log(`📈 Loading table stats for client: ${clientId}`);
        
        const stats = db.prepare(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
                SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied,
                SUM(CASE WHEN status = 'reserved' THEN 1 ELSE 0 END) as reserved,
                SUM(CASE WHEN status = 'cleaning' THEN 1 ELSE 0 END) as cleaning,
                SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
            FROM tables 
            WHERE client_id = ? AND is_active = 1
        `).get(clientId);
        
        // Calculate average wait time (mock for now)
        const avgWaitTime = '12m';
        
        const result = {
            ...stats,
            avgWaitTime
        };
        
        console.log('✅ Table stats calculated:', result);
        
        res.json({
            success: true,
            data: result
        });
        
    } catch (error) {
        console.error('❌ Error loading table stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to load table stats',
            details: error.message
        });
    }
});

// PUT /api/tables/:clientId/:tableId/status
router.put('/:clientId/:tableId/status', (req, res) => {
    try {
        const { clientId, tableId } = req.params;
        const { status, occupationStartTime } = req.body;
        
        console.log(`🔄 Updating table ${tableId} status to: ${status}`);
        
        // Validate status
        const validStatuses = ['available', 'occupied', 'reserved', 'cleaning', 'maintenance'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid status',
                validStatuses
            });
        }
        
        // Update table status
        const updateTable = db.prepare(`
            UPDATE tables 
            SET status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND client_id = ?
        `);
        
        const result = updateTable.run(status, tableId, clientId);
        
        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                error: 'Table not found'
            });
        }
        
        // Get updated table info
        const table = db.prepare(`
            SELECT * FROM tables WHERE id = ? AND client_id = ?
        `).get(tableId, clientId);
        
        console.log(`✅ Table ${table?.table_number} status updated to: ${status}`);
        
        res.json({
            success: true,
            data: table,
            message: `Table status updated to ${status}`
        });
        
    } catch (error) {
        console.error('❌ Error updating table status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update table status',
            details: error.message
        });
    }
});

// GET /api/reservations/:clientId/today
router.get('/reservations/:clientId/today', (req, res) => {
    try {
        const { clientId } = req.params;
        
        const today = new Date().toISOString().split('T')[0];
        
        console.log(`📅 Loading today's reservations for client: ${clientId}, date: ${today}`);
        
        const reservations = db.prepare(`
            SELECT 
                r.*,
                t.table_number
            FROM reservations r
            LEFT JOIN tables t ON r.table_id = t.id
            WHERE r.client_id = ? AND r.reservation_date = ?
            ORDER BY r.reservation_time
        `).all(clientId, today);
        
        console.log(`✅ Found ${reservations.length} reservations for today`);
        
        res.json({
            success: true,
            data: reservations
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

// POST /api/reservations/:clientId/create
router.post('/reservations/:clientId/create', (req, res) => {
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
        
        // Validate required fields
        if (!customerName || !customerPhone || !partySize || !reservationDate || !reservationTime) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                required: ['customerName', 'customerPhone', 'partySize', 'reservationDate', 'reservationTime']
            });
        }
        
        // Create reservation
        const reservationId = generateUUID();
        const reservationDateTime = new Date(`${reservationDate}T${reservationTime}`);
        
        const insertReservation = db.prepare(`
            INSERT INTO reservations (
                id, client_id, customer_name, customer_phone, customer_email,
                party_size, reservation_date, reservation_time, table_preference,
                special_requests, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        insertReservation.run(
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
        );
        
        // Get created reservation
        const reservation = db.prepare('SELECT * FROM reservations WHERE id = ?').get(reservationId);
        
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

// POST /api/tables/:clientId/create
router.post('/:clientId/create', (req, res) => {
    try {
        const { clientId } = req.params;
        const {
            tableNumber,
            capacity,
            positionX = 0,
            positionY = 0,
            floor = 'main'
        } = req.body;
        
        console.log(`🏗️ Creating new table ${tableNumber} for client: ${clientId}`);
        
        // Validate required fields
        if (!tableNumber || !capacity) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                required: ['tableNumber', 'capacity']
            });
        }
        
        const tableId = generateUUID();
        
        const insertTable = db.prepare(`
            INSERT INTO tables (id, client_id, table_number, capacity, position_x, position_y, floor)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        
        try {
            insertTable.run(tableId, clientId, tableNumber, parseInt(capacity), positionX, positionY, floor);
        } catch (dbError) {
            if (dbError.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                return res.status(409).json({
                    success: false,
                    error: 'Table number already exists'
                });
            }
            throw dbError;
        }
        
        // Get created table
        const table = db.prepare('SELECT * FROM tables WHERE id = ?').get(tableId);
        
        console.log(`✅ Table ${tableNumber} created with ID: ${tableId}`);
        
        res.json({
            success: true,
            data: table,
            message: 'Table created successfully'
        });
        
    } catch (error) {
        console.error('❌ Error creating table:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create table',
            details: error.message
        });
    }
});

// GET /api/tables/:clientId/:tableId
router.get('/:clientId/:tableId', (req, res) => {
    try {
        const { clientId, tableId } = req.params;
        
        console.log(`🔍 Getting table details: ${tableId}`);
        
        const table = db.prepare(`
            SELECT * FROM tables 
            WHERE id = ? AND client_id = ? AND is_active = 1
        `).get(tableId, clientId);
        
        if (!table) {
            return res.status(404).json({
                success: false,
                error: 'Table not found'
            });
        }
        
        // If table is reserved, get reservation info
        let reservation = null;
        if (table.status === 'reserved') {
            reservation = db.prepare(`
                SELECT * FROM reservations 
                WHERE table_id = ? AND status = 'confirmed'
                ORDER BY reservation_time DESC LIMIT 1
            `).get(tableId);
        }
        
        res.json({
            success: true,
            data: {
                ...table,
                reservation
            }
        });
        
    } catch (error) {
        console.error('❌ Error getting table details:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get table details',
            details: error.message
        });
    }
});

module.exports = router;