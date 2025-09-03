// ==========================================
// RUTAS ESPECÍFICAS PARA CLIENTES
// ==========================================

const express = require('express');
const path = require('path');
const { detectClientBySubdomain, requireModule, getClientInfo } = require('../middleware/clientDetection');
const router = express.Router();

// Aplicar middleware de detección de cliente a todas las rutas
router.use(detectClientBySubdomain);

// ==========================================
// RUTAS DE INFORMACIÓN DEL CLIENTE
// ==========================================

// GET /:subdomain/api/client/info - Información del cliente
router.get('/api/client/info', getClientInfo);

// GET /:subdomain/api/client/modules - Módulos activos del cliente
router.get('/api/client/modules', async (req, res) => {
    try {
        const moduleSettings = await req.clientQuery(`
            SELECT key, value 
            FROM {schema}.client_settings 
            WHERE key = 'active_modules'
        `);
        
        let activeModules = [];
        if (moduleSettings.rows.length > 0) {
            try {
                activeModules = JSON.parse(moduleSettings.rows[0].value || '[]');
            } catch (error) {
                // Fallback para datos no-JSON
                const rawValue = moduleSettings.rows[0].value;
                if (typeof rawValue === 'string') {
                    activeModules = rawValue.split(',');
                } else if (Array.isArray(rawValue)) {
                    activeModules = rawValue;
                } else {
                    activeModules = [];
                }
            }
        }
        
        const moduleDetails = {
            'pos': { name: '💳 Punto de Venta', icon: '💳', color: '#4CAF50' },
            'inventory': { name: '📦 Inventario', icon: '📦', color: '#FF9800' },
            'users_cash': { name: '👥 Usuarios y Caja', icon: '👥', color: '#2196F3' },
            'crm_loyalty': { name: '❤️ CRM', icon: '❤️', color: '#E91E63' },
            'tables': { name: '🪑 Mesas', icon: '🪑', color: '#795548' },
            'reports': { name: '📈 Reportes', icon: '📈', color: '#9C27B0' },
            'audit': { name: '🔒 Auditoría', icon: '🔒', color: '#607D8B' },
            'ai_advisor': { name: '🤖 Asesor IA', icon: '🤖', color: '#FF5722' }
        };
        
        const modules = activeModules.map(code => ({
            code,
            ...moduleDetails[code],
            active: true
        }));
        
        res.json({
            success: true,
            data: {
                active_modules: activeModules,
                modules: modules,
                total_modules: modules.length
            }
        });
        
    } catch (error) {
        console.error('❌ Error obteniendo módulos:', error);
        res.status(500).json({
            success: false,
            message: 'Error obteniendo módulos del cliente'
        });
    }
});

// ==========================================
// RUTAS DE AUTENTICACIÓN DEL CLIENTE
// ==========================================

// POST /:subdomain/api/auth/login - Login específico del cliente
router.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email y contraseña son requeridos'
            });
        }
        
        // Buscar usuario en el esquema del cliente
        const userResult = await req.clientQuery(`
            SELECT id, email, password_hash, full_name, role, is_active, last_login
            FROM {schema}.users
            WHERE email = $1 AND is_active = true
        `, [email]);
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }
        
        const user = userResult.rows[0];
        
        // Verificar contraseña (aquí deberías usar bcrypt.compare en producción)
        const bcrypt = require('bcrypt');
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }
        
        // Actualizar último login
        await req.clientQuery(`
            UPDATE {schema}.users 
            SET last_login = CURRENT_TIMESTAMP 
            WHERE id = $1
        `, [user.id]);
        
        // Log de actividad
        await req.clientQuery(`
            INSERT INTO {schema}.activity_logs (user_id, action, description, ip_address)
            VALUES ($1, 'login', 'Usuario inició sesión', $2)
        `, [user.id, req.ip]);
        
        const { password_hash, ...userData } = user;
        
        res.json({
            success: true,
            message: 'Login exitoso',
            data: {
                user: userData,
                client: req.client,
                token: `client_${req.client.uuid}_user_${user.id}` // Token simple para desarrollo
            }
        });
        
    } catch (error) {
        console.error('❌ Error en login del cliente:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

// ==========================================
// APIS ESPECÍFICAS POR MÓDULO
// ==========================================

// Módulo POS
router.get('/api/pos/products', requireModule('pos'), async (req, res) => {
    try {
        const products = await req.clientQuery(`
            SELECT *
            FROM restaurant.products
            WHERE client_id = $1
            ORDER BY name
        `, [req.client.uuid]);
        
        res.json({
            success: true,
            data: products.rows
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error obteniendo productos',
            error: error.message
        });
    }
});

router.get('/api/pos/orders/today', requireModule('pos'), async (req, res) => {
    try {
        const orders = await req.clientQuery(`
            SELECT 
                COUNT(*) as total_orders,
                COALESCE(SUM(total), 0) as total_sales,
                COALESCE(AVG(total), 0) as average_ticket
            FROM {schema}.orders
            WHERE DATE(created_at) = CURRENT_DATE
        `);
        
        res.json({
            success: true,
            data: orders.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error obteniendo estadísticas de órdenes'
        });
    }
});

// POST /:subdomain/api/pos/orders - Crear nueva orden
router.post('/api/pos/orders', requireModule('pos'), async (req, res) => {
    try {
        const { items, total, customer_name } = req.body;
        
        if (!items || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'La orden debe tener al menos un producto'
            });
        }

        // Generar número de orden único
        const orderNumber = `ORD-${Date.now()}`;
        
        // Crear la orden
        const orderResult = await req.clientQuery(`
            INSERT INTO {schema}.orders (order_number, customer_name, total, status, created_at)
            VALUES ($1, $2, $3, 'completed', CURRENT_TIMESTAMP)
            RETURNING id, created_at
        `, [orderNumber, customer_name || 'Cliente', total]);
        
        const orderId = orderResult.rows[0].id;
        
        // Crear los items de la orden
        for (const item of items) {
            await req.clientQuery(`
                INSERT INTO {schema}.order_items (order_id, product_id, product_name, quantity, price, subtotal)
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [orderId, item.id, item.name, item.quantity, item.price, item.subtotal]);
        }
        
        res.json({
            success: true,
            message: 'Orden creada exitosamente',
            data: {
                order_id: orderId,
                total: total,
                items_count: items.length,
                created_at: orderResult.rows[0].created_at
            }
        });
        
    } catch (error) {
        console.error('Error creando orden:', error);
        res.status(500).json({
            success: false,
            message: 'Error creando la orden'
        });
    }
});

// Módulo Inventario
router.get('/api/inventory/stock', requireModule('inventory'), async (req, res) => {
    try {
        const stock = await req.clientQuery(`
            SELECT *
            FROM {schema}.stock
            ORDER BY product_name
        `);
        
        const lowStock = stock.rows.filter(item => item.quantity <= 10);
        
        res.json({
            success: true,
            data: stock.rows,
            alert_count: lowStock.length,
            low_stock: lowStock
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error obteniendo stock'
        });
    }
});

// POST /:subdomain/api/inventory/products - Agregar nuevo producto al inventario
router.post('/api/inventory/products', requireModule('inventory'), async (req, res) => {
    try {
        const { name, category, price, quantity, min_stock } = req.body;
        
        if (!name || !category || !price || quantity === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Nombre, categoría, precio y cantidad son requeridos'
            });
        }

        // Agregar a productos
        const productResult = await req.clientQuery(`
            INSERT INTO {schema}.products (name, category, price, is_active)
            VALUES ($1, $2, $3, true)
            RETURNING id, name
        `, [name, category, price]);
        
        const productId = productResult.rows[0].id;
        
        // Agregar a stock
        await req.clientQuery(`
            INSERT INTO {schema}.stock (product_name, quantity, min_stock, last_updated)
            VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        `, [name, quantity, min_stock || 5]);
        
        res.json({
            success: true,
            message: 'Producto agregado exitosamente al inventario',
            data: {
                product_id: productId,
                name: name,
                quantity: quantity
            }
        });
        
    } catch (error) {
        console.error('Error agregando producto:', error);
        res.status(500).json({
            success: false,
            message: 'Error agregando producto al inventario'
        });
    }
});

// PUT /:subdomain/api/inventory/stock/:id - Actualizar stock de producto
router.put('/api/inventory/stock/:id', requireModule('inventory'), async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity, min_stock } = req.body;
        
        if (quantity === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Cantidad es requerida'
            });
        }

        const updateResult = await req.clientQuery(`
            UPDATE {schema}.stock 
            SET quantity = $1, min_stock = $2, last_updated = CURRENT_TIMESTAMP
            WHERE id = $3
            RETURNING product_name, quantity, min_stock
        `, [quantity, min_stock || 5, id]);
        
        if (updateResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Producto no encontrado'
            });
        }
        
        res.json({
            success: true,
            message: 'Stock actualizado exitosamente',
            data: updateResult.rows[0]
        });
        
    } catch (error) {
        console.error('Error actualizando stock:', error);
        res.status(500).json({
            success: false,
            message: 'Error actualizando stock'
        });
    }
});

// Módulo CRM
router.get('/api/crm/customers', requireModule('crm_loyalty'), async (req, res) => {
    try {
        const customers = await req.clientQuery(`
            SELECT 
                id, first_name, last_name, email, phone,
                loyalty_points, total_spent, visit_count, last_visit, created_at
            FROM {schema}.customers
            WHERE is_active = true
            ORDER BY total_spent DESC
            LIMIT 100
        `);
        
        res.json({
            success: true,
            data: customers.rows,
            total_customers: customers.rows.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error obteniendo clientes'
        });
    }
});

// POST /:subdomain/api/crm/customers - Agregar nuevo cliente
router.post('/api/crm/customers', requireModule('crm_loyalty'), async (req, res) => {
    try {
        const { first_name, last_name, email, phone } = req.body;
        
        if (!first_name || !last_name || !email) {
            return res.status(400).json({
                success: false,
                message: 'Nombre, apellido y email son requeridos'
            });
        }

        // Verificar si el cliente ya existe
        const existingCustomer = await req.clientQuery(`
            SELECT id FROM {schema}.customers WHERE email = $1
        `, [email]);
        
        if (existingCustomer.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Ya existe un cliente con este email'
            });
        }

        // Crear nuevo cliente
        const customerResult = await req.clientQuery(`
            INSERT INTO {schema}.customers 
            (first_name, last_name, email, phone, loyalty_points, total_spent, visit_count, is_active, created_at)
            VALUES ($1, $2, $3, $4, 0, 0, 0, true, CURRENT_TIMESTAMP)
            RETURNING id, first_name, last_name, email, created_at
        `, [first_name, last_name, email, phone || null]);
        
        res.json({
            success: true,
            message: 'Cliente agregado exitosamente al programa de lealtad',
            data: customerResult.rows[0]
        });
        
    } catch (error) {
        console.error('Error agregando cliente:', error);
        res.status(500).json({
            success: false,
            message: 'Error agregando cliente'
        });
    }
});

// GET /:subdomain/api/crm/customers/stats - Estadísticas de clientes
router.get('/api/crm/customers/stats', requireModule('crm_loyalty'), async (req, res) => {
    try {
        const stats = await req.clientQuery(`
            SELECT 
                COUNT(*) as total_customers,
                AVG(total_spent) as avg_spent,
                SUM(total_spent) as total_revenue,
                COUNT(CASE WHEN visit_count > 5 THEN 1 END) as loyal_customers
            FROM {schema}.customers
            WHERE is_active = true
        `);
        
        res.json({
            success: true,
            data: stats.rows[0]
        });
        
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error obteniendo estadísticas de clientes'
        });
    }
});

// ==========================================
// SERVIR ARCHIVOS ESTÁTICOS DEL CLIENTE
// ==========================================

// Ruta raíz del cliente - redirige al dashboard
router.get('/', (req, res) => {
    console.log(`🏠 Cliente ${req.client.businessName} accediendo a raíz, redirigiendo al dashboard`);
    res.redirect('/dashboard');
});

// Servir dashboard personalizado
router.get('/dashboard', (req, res) => {
    const dashboardPath = path.join(__dirname, '../frontend/dashboard-fixed.html');
    console.log(`📄 Sirviendo dashboard desde: ${dashboardPath}`);
    res.sendFile(dashboardPath);
});

// Servir dashboard de prueba
router.get('/test', (req, res) => {
    const testPath = path.join(__dirname, '../frontend/test-dashboard.html');
    console.log(`🧪 Sirviendo test dashboard desde: ${testPath}`);
    res.sendFile(testPath);
});

// Servir CSS principal del dashboard
router.get('/dashboard-main.css', (req, res) => {
    const cssPath = path.join(__dirname, '../frontend/dashboard-main.css');
    res.sendFile(cssPath);
});

// Servir CSS personalizado con colores del cliente
router.get('/css/client-theme.css', (req, res) => {
    const primaryColor = req.client.primaryColor || '#4CAF50';
    
    const customCSS = `
        :root {
            --client-primary: ${primaryColor};
            --client-primary-dark: ${adjustBrightness(primaryColor, -20)};
            --client-primary-light: ${adjustBrightness(primaryColor, 20)};
        }
        
        .header { background-color: var(--client-primary) !important; }
        .btn-primary { background-color: var(--client-primary) !important; }
        .nav-link.active { border-left-color: var(--client-primary) !important; }
        .module-card.active { border-color: var(--client-primary) !important; }
    `;
    
    res.setHeader('Content-Type', 'text/css');
    res.send(customCSS);
});

// Helper para ajustar brillo de color
function adjustBrightness(color, percent) {
    const usePound = color[0] === '#';
    color = color.slice(usePound ? 1 : 0);
    
    const num = parseInt(color, 16);
    let amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    
    return (usePound ? '#' : '') + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
        (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
        (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
}

module.exports = router;