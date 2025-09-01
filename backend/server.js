// Load environment variables first
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const { testConnection, query } = require('./config/database');
const { startNightlyJobs } = require('./scheduler/nightlyJobs');
const rateLimiter = require('./middleware/rateLimiter');
const notificationService = require('./services/enhanced/notificationService');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const port = process.env.PORT || 3001;

// Configurar integración con servicios enterprise
const auditLogService = require('./services/enhanced/auditLogService');
auditLogService.setNotificationService(notificationService);

const backupService = require('./services/enhanced/backupService');
backupService.setNotificationService(notificationService);

// Note: dashboardService and inventoryServiceEnhanced are now classes, not instances
// Notification service configuration will be handled differently if needed

// Middleware
app.use(cors());
app.use(express.json());
app.use(rateLimiter.globalRateLimit); // Rate limiting global

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Middleware para logging de requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Test database connection on startup
testConnection();

// Iniciar jobs de Inteligencia Nocturna
console.log('🚀 Iniciando sistema de Inteligencia Nocturna...');
startNightlyJobs();

// Inicializar sistema de cache avanzado
const cache = require('./utils/cache');
cache.startAutoCleanup(10); // Cleanup cada 10 minutos
console.log('🗄️ Sistema de cache avanzado inicializado');

// Inicializar optimizador de consultas
const QueryOptimizer = require('./utils/queryOptimizer');
setTimeout(async () => {
  try {
    await QueryOptimizer.createOptimizedIndexes();
    await QueryOptimizer.initializeCommonStatements();
    console.log('🚀 Optimizador de consultas inicializado');
  } catch (error) {
    console.warn('⚠️ Error inicializando optimizador:', error.message);
  }
}, 5000); // Esperar 5 segundos para que la BD esté lista

// Application Data (moved from frontend)
const appData = {
  modules: [
    {
      name: "POS", 
      description: "Punto de venta digital rápido e intuitivo", 
      features: ["Interfaz táctil", "Órdenes instantáneas", "Sin errores"],
      icon: "💳"
    },
    {
      name: "Gestión de Usuarios y Caja", 
      description: "Control de equipo y dinero", 
      features: ["Perfiles de empleados", "Cierres de caja", "Seguridad avanzada"],
      icon: "👥"
    },
    {
      name: "Inventario", 
      description: "Control total de costos", 
      features: ["Descuento automático", "Reduce desperdicio", "Compras inteligentes"],
      icon: "📦"
    },
    {
      name: "Informes", 
      description: "Decisiones basadas en datos", 
      features: ["Gráficos claros", "Productos estrella", "Oportunidades de ganancia"],
      icon: "📈"
    },
    {
      name: "Asesor IA", 
      description: "Consultor personal inteligente", 
      features: ["Consejos proactivos", "Optimización automática", "Estrategias de marketing"],
      icon: "🤖"
    },
    {
      name: "Gestión de Mesas", 
      description: "Mapa digital del restaurante", 
      features: ["Estado en tiempo real", "Mejor rotación", "Servicio organizado"],
      icon: "🪑"
    },
    {
      name: "CRM y Lealtad", 
      description: "Convierte clientes en fanáticos", 
      features: ["Base de datos", "Programa de puntos", "Comunicación directa"],
      icon: "❤️"
    },
    {
      name: "Auditoría", 
      description: "Registro inborrable de acciones", 
      features: ["Máxima seguridad", "Previene fraudes", "Total transparencia"],
      icon: "🔒"
    }
  ],
  plans: [
    {
      name: "Básico", 
      price: "$99,000", 
      period: "/mes", 
      modules: 3, 
      products: 20, 
      customers: 50, 
      users: 2, 
      features: ["Perfecto para arrancar", "Lo esencial", "Soporte básico"]
    },
    {
      name: "Emprendedor", 
      price: "$135,000", 
      period: "/mes", 
      modules: 5, 
      products: 40, 
      customers: 100, 
      users: 5, 
      features: ["Base sólida y flexible", "Ideal para crecimiento", "Soporte prioritario"],
      featured: true
    },
    {
      name: "Profesional", 
      price: "$229,000", 
      period: "/mes", 
      modules: 8, 
      products: 60, 
      customers: 200, 
      users: 8, 
      features: ["Optimización completa", "Para negocios grandes", "Soporte premium"]
    }
  ],
  menuItems: [
    {id: 1, name: "Hamburguesa Clásica", price: 18500, category: "Principales", image: "🍔"},
    {id: 2, name: "Pizza Margarita", price: 25000, category: "Principales", image: "🍕"},
    {id: 3, name: "Ensalada César", price: 15000, category: "Ensaladas", image: "🥗"},
    {id: 4, name: "Café Americano", price: 5500, category: "Bebidas", image: "☕"},
    {id: 5, name: "Postre del Día", price: 12000, category: "Postres", image: "🍰"},
    {id: 6, name: "Sándwich Club", price: 16000, category: "Principales", image: "🥪"},
    {id: 7, name: "Jugo Natural", price: 8000, category: "Bebidas", image: "🥤"},
    {id: 8, name: "Torta de Chocolate", price: 14000, category: "Postres", image: "🎂"}
  ],
  salesData: {daily: 2450000, avgTicket: 32500, orders: 75, growth: 12.5},
  inventory: [
    {item: "Carne molida", stock: "25 kg", minimum: "10 kg", status: "normal"},
    {item: "Queso mozzarella", stock: "5 kg", minimum: "8 kg", status: "low"},
    {item: "Tomates", stock: "15 kg", minimum: "5 kg", status: "normal"},
    {item: "Lechuga", stock: "8 kg", minimum: "3 kg", status: "normal"},
    {item: "Pan hamburguesa", stock: "2 paquetes", minimum: "5 paquetes", status: "low"}
  ]
};

// =====================================================
// API ENDPOINTS
// =====================================================

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'GastroPyme Backend is running!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Legacy endpoint para compatibilidad con frontend actual
app.get('/api/data', (req, res) => {
  res.json(appData);
});

// =====================================================
// AUTHENTICATION ENDPOINTS
// =====================================================

// POST /api/auth/login - Superadmin login (basic implementation)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos'
      });
    }
    
    // Check superadmin credentials (basic implementation)
    const result = await query('SELECT * FROM platform.super_admins WHERE email = $1 AND is_active = true', [email]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales incorrectas'
      });
    }
    
    const user = result.rows[0];
    
    // For demo purposes, we'll use a simple password check
    // In production, use bcrypt to compare hashed passwords
    console.log('Login attempt:', { email });
    const validPasswords = {
      'admin@gastropyme.com': 'admin123',
      'emma.admin@gastropyme.com': 'super456', 
      'super@gastropyme.com': 'gastropyme789'
    };
    const isValidPassword = validPasswords[email] === password;
    console.log('Password validation result:', isValidPassword);
    
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales incorrectas'
      });
    }
    
    // Update last login
    await query('UPDATE platform.super_admins SET last_login_at = NOW() WHERE id = $1', [user.id]);
    
    // Return user data (without password)
    const { password_hash, ...userData } = user;
    
    res.json({
      success: true,
      message: 'Inicio de sesión exitoso',
      data: {
        user: userData,
        // In production, generate and return JWT token here
        token: 'demo_token_' + user.id
      }
    });
  } catch (error) {
    console.error('Error in login:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
});

// =====================================================
// SUPERADMIN ENDPOINTS
// =====================================================

// GET /api/superadmin/clients - Obtener todos los clientes
app.get('/api/superadmin/clients', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        c.id,
        c.business_name,
        c.contact_name,
        c.contact_email,
        c.contact_phone,
        c.plan_type,
        c.status,
        c.created_at,
        c.subdomain,
        COUNT(cm.module_id) as active_modules
      FROM platform.clients c
      LEFT JOIN platform.client_modules cm ON c.id = cm.client_id AND cm.is_enabled = true
      GROUP BY c.id, c.business_name, c.contact_name, c.contact_email, c.contact_phone, c.plan_type, c.status, c.created_at, c.subdomain
      ORDER BY c.created_at DESC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching clients:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener clientes',
      error: error.message
    });
  }
});

// GET /api/superadmin/modules - Obtener todos los módulos disponibles
app.get('/api/superadmin/modules', async (req, res) => {
  try {
    const result = await query(`
      SELECT id, name, code, description, icon, is_active
      FROM platform.available_modules
      WHERE is_active = true
      ORDER BY name
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching modules:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener módulos',
      error: error.message
    });
  }
});

// GET /api/superadmin/clients/:clientId/modules - Obtener módulos de un cliente específico
app.get('/api/superadmin/clients/:clientId/modules', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        am.id,
        am.name,
        am.code,
        am.description,
        am.icon,
        CASE WHEN cm.is_enabled IS NULL THEN false ELSE cm.is_enabled END as is_enabled
      FROM platform.available_modules am
      LEFT JOIN platform.client_modules cm ON am.id = cm.module_id AND cm.client_id = $1
      WHERE am.is_active = true
      ORDER BY am.name
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching client modules:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener módulos del cliente',
      error: error.message
    });
  }
});

// PUT /api/superadmin/clients/:clientId/modules - Actualizar módulos de un cliente
app.put('/api/superadmin/clients/:clientId/modules', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { modules } = req.body; // Array de {moduleId, isEnabled}
    
    // Verificar que el cliente existe
    const clientCheck = await query('SELECT id FROM platform.clients WHERE id = $1', [clientId]);
    if (clientCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cliente no encontrado'
      });
    }
    
    // Comenzar transacción
    const client = await require('./config/database').getClient();
    
    try {
      await client.query('BEGIN');
      
      // Eliminar todos los módulos del cliente
      await client.query('DELETE FROM platform.client_modules WHERE client_id = $1', [clientId]);
      
      // Insertar solo los módulos habilitados
      for (const module of modules) {
        if (module.isEnabled) {
          
          await client.query(`
            INSERT INTO platform.client_modules (client_id, module_id, is_enabled)
            VALUES ($1::uuid, $2::uuid, true)
          `, [clientId, module.moduleId]);
        }
      }
      
      await client.query('COMMIT');
      
      res.json({
        success: true,
        message: 'Módulos actualizados correctamente'
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error updating client modules:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar módulos del cliente',
      error: error.message
    });
  }
});

// PUT /api/superadmin/modules/:moduleId - Toggle module status globally
app.put('/api/superadmin/modules/:moduleId', async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { isActive } = req.body;
    
    // Verificar que el módulo existe
    const moduleCheck = await query('SELECT id, name FROM platform.available_modules WHERE id = $1', [moduleId]);
    if (moduleCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Módulo no encontrado'
      });
    }
    
    // Actualizar el estado del módulo
    await query(
      'UPDATE platform.available_modules SET is_active = $1 WHERE id = $2',
      [isActive, moduleId]
    );
    
    const action = isActive ? 'activado' : 'desactivado';
    res.json({
      success: true,
      message: `Módulo ${moduleCheck.rows[0].name} ${action} correctamente`
    });
    
  } catch (error) {
    console.error('Error updating module status:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar el estado del módulo',
      error: error.message
    });
  }
});

// GET /api/superadmin/dashboard - Dashboard data para superadmin
app.get('/api/superadmin/dashboard', async (req, res) => {
  try {
    const [clientsCount, activeClients, totalRevenue, modulesCount] = await Promise.all([
      query('SELECT COUNT(*) FROM platform.clients'),
      query('SELECT COUNT(*) FROM platform.clients WHERE status = \'active\''),
      query('SELECT SUM(monthly_fee) FROM platform.clients WHERE status = \'active\''),
      query('SELECT COUNT(*) FROM platform.available_modules WHERE is_active = true')
    ]);
    
    res.json({
      success: true,
      data: {
        totalClients: parseInt(clientsCount.rows[0].count),
        activeClients: parseInt(activeClients.rows[0].count),
        totalRevenue: parseFloat(totalRevenue.rows[0].sum || 0),
        availableModules: parseInt(modulesCount.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener datos del dashboard',
      error: error.message
    });
  }
});

// GET /api/superadmin/analytics/revenue-history - Obtener historial de ingresos real
app.get('/api/superadmin/analytics/revenue-history', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        DATE_TRUNC('month', c.created_at) as month,
        COUNT(c.id) as new_clients,
        SUM(c.monthly_fee) as monthly_revenue
      FROM platform.clients c
      WHERE c.status = 'active' AND c.created_at >= NOW() - INTERVAL '6 months'
      GROUP BY DATE_TRUNC('month', c.created_at)
      ORDER BY month
    `);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        month: new Date(row.month).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }),
        revenue: parseFloat(row.monthly_revenue || 0),
        newClients: parseInt(row.new_clients)
      }))
    });
  } catch (error) {
    console.error('Error fetching revenue history:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener historial de ingresos',
      error: error.message
    });
  }
});

// GET /api/superadmin/analytics/client-growth - Obtener crecimiento real de clientes
app.get('/api/superadmin/analytics/client-growth', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        COUNT(*) as clients_added,
        SUM(COUNT(*)) OVER (ORDER BY DATE_TRUNC('month', created_at)) as cumulative_clients
      FROM platform.clients
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month
    `);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        month: new Date(row.month).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' }),
        clientsAdded: parseInt(row.clients_added),
        totalClients: parseInt(row.cumulative_clients)
      }))
    });
  } catch (error) {
    console.error('Error fetching client growth:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener crecimiento de clientes',
      error: error.message
    });
  }
});

// GET /api/superadmin/analytics/module-usage - Obtener uso real de módulos
app.get('/api/superadmin/analytics/module-usage', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        am.name,
        am.code,
        COUNT(cm.client_id) as active_clients,
        ROUND((COUNT(cm.client_id)::numeric / (SELECT COUNT(*) FROM platform.clients WHERE status = 'active') * 100), 2) as usage_percentage
      FROM platform.available_modules am
      LEFT JOIN platform.client_modules cm ON am.id = cm.module_id AND cm.is_enabled = true
      WHERE am.is_active = true
      GROUP BY am.id, am.name, am.code
      ORDER BY active_clients DESC
    `);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        name: row.name,
        code: row.code,
        activeClients: parseInt(row.active_clients),
        usagePercentage: parseFloat(row.usage_percentage)
      }))
    });
  } catch (error) {
    console.error('Error fetching module usage:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener uso de módulos',
      error: error.message
    });
  }
});

// =====================================================
// POS (PUNTO DE VENTA) ENDPOINTS
// =====================================================

// GET /api/pos/:clientId/menu - Obtener menú para POS
app.get('/api/pos/:clientId/menu', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    // Verificar que el cliente tiene el módulo POS habilitado
    const moduleCheck = await query(`
      SELECT cm.is_enabled 
      FROM platform.client_modules cm
      JOIN platform.available_modules am ON cm.module_id = am.id
      WHERE cm.client_id = $1 AND am.code = 'pos' AND cm.is_enabled = true
    `, [clientId]);
    
    if (moduleCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Módulo POS no habilitado para este cliente'
      });
    }
    
    // Obtener categorías y productos
    const categoriesResult = await query(`
      SELECT id, name, color, sort_order
      FROM restaurant.categories
      WHERE client_id = $1 AND is_active = true
      ORDER BY sort_order, name
    `, [clientId]);
    
    const productsResult = await query(`
      SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.cost,
        p.emoji,
        p.category_id,
        p.is_available,
        p.preparation_time,
        c.name as category_name
      FROM restaurant.products p
      LEFT JOIN restaurant.categories c ON p.category_id = c.id
      WHERE p.client_id = $1 AND p.is_active = true
      ORDER BY p.sort_order, p.name
    `, [clientId]);
    
    res.json({
      success: true,
      data: {
        categories: categoriesResult.rows,
        products: productsResult.rows
      }
    });
  } catch (error) {
    console.error('Error fetching POS menu:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener el menú para POS',
      error: error.message
    });
  }
});

// GET /api/pos/:clientId/tables - Obtener mesas disponibles
app.get('/api/pos/:clientId/tables', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        id,
        table_number,
        capacity,
        status,
        position_x,
        position_y
      FROM restaurant.tables
      WHERE client_id = $1 AND is_active = true
      ORDER BY table_number
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching tables:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener las mesas',
      error: error.message
    });
  }
});

// POST /api/pos/:clientId/orders - Crear nueva orden
app.post('/api/pos/:clientId/orders', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { tableId, items, customerInfo, orderType = 'dine_in', paymentMethod } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'La orden debe contener al menos un producto'
      });
    }
    
    const client = await require('./config/database').getClient();
    
    try {
      await client.query('BEGIN');
      
      // Generar número de orden único
      const orderNumberResult = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM '[0-9]+') AS INTEGER)), 0) + 1 as next_number
        FROM restaurant.orders
        WHERE client_id = $1 AND DATE(created_at) = CURRENT_DATE
      `, [clientId]);
      
      const orderNumber = String(orderNumberResult.rows[0].next_number).padStart(4, '0');
      
      // Calcular totales
      let subtotal = 0;
      const orderItems = [];
      
      for (const item of items) {
        const productResult = await client.query(
          'SELECT id, name, price, cost FROM restaurant.products WHERE id = $1 AND client_id = $2',
          [item.productId, clientId]
        );
        
        if (productResult.rows.length === 0) {
          throw new Error(`Producto con ID ${item.productId} no encontrado`);
        }
        
        const product = productResult.rows[0];
        const itemTotal = product.price * item.quantity;
        subtotal += itemTotal;
        
        orderItems.push({
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitPrice: product.price,
          unitCost: product.cost,
          totalPrice: itemTotal,
          notes: item.notes || null
        });
      }
      
      const taxAmount = subtotal * 0.19; // 19% IVA
      const totalAmount = subtotal + taxAmount;
      
      // Crear la orden
      const orderResult = await client.query(`
        INSERT INTO restaurant.orders (
          client_id, order_number, table_id, status, order_type,
          subtotal, tax_amount, total_amount, payment_method, payment_status
        ) VALUES ($1, $2, $3, 'pending', $4, $5, $6, $7, $8, $9)
        RETURNING id, order_number
      `, [clientId, orderNumber, tableId, orderType, subtotal, taxAmount, totalAmount, paymentMethod, 'pending']);
      
      const order = orderResult.rows[0];
      
      // Crear los items de la orden
      for (const item of orderItems) {
        await client.query(`
          INSERT INTO restaurant.order_items (
            client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, notes
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [clientId, order.id, item.productId, item.quantity, item.unitPrice, item.unitCost, item.totalPrice, item.notes]);
      }
      
      // Actualizar estado de la mesa si aplica
      if (tableId) {
        await client.query(
          "UPDATE restaurant.tables SET status = 'occupied' WHERE id = $1 AND client_id = $2",
          [tableId, clientId]
        );
      }
      
      await client.query('COMMIT');
      
      res.json({
        success: true,
        message: 'Orden creada exitosamente',
        data: {
          orderId: order.id,
          orderNumber: order.order_number,
          subtotal,
          taxAmount,
          totalAmount,
          items: orderItems
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear la orden',
      error: error.message
    });
  }
});

// GET /api/pos/:clientId/orders/active - Obtener órdenes activas
app.get('/api/pos/:clientId/orders/active', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        o.id,
        o.order_number,
        o.status,
        o.order_type,
        o.total_amount,
        o.created_at,
        t.table_number,
        u.name as server_name,
        COUNT(oi.id) as items_count
      FROM restaurant.orders o
      LEFT JOIN restaurant.tables t ON o.table_id = t.id
      LEFT JOIN restaurant.users u ON o.user_id = u.id
      LEFT JOIN restaurant.order_items oi ON o.id = oi.order_id
      WHERE o.client_id = $1 AND o.status IN ('pending', 'preparing', 'ready')
      GROUP BY o.id, o.order_number, o.status, o.order_type, o.total_amount, o.created_at, t.table_number, u.name
      ORDER BY o.created_at DESC
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching active orders:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener órdenes activas',
      error: error.message
    });
  }
});

// PUT /api/pos/:clientId/orders/:orderId/status - Actualizar estado de orden
app.put('/api/pos/:clientId/orders/:orderId/status', async (req, res) => {
  try {
    const { clientId, orderId } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['pending', 'preparing', 'ready', 'served', 'paid', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado de orden inválido'
      });
    }
    
    const result = await query(`
      UPDATE restaurant.orders 
      SET status = $1, updated_at = NOW()
      WHERE id = $2 AND client_id = $3
      RETURNING order_number
    `, [status, orderId, clientId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }
    
    res.json({
      success: true,
      message: `Orden ${result.rows[0].order_number} actualizada a ${status}`
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar el estado de la orden',
      error: error.message
    });
  }
});

// GET /api/pos/:clientId/orders/:orderId - Obtener detalles de una orden específica
app.get('/api/pos/:clientId/orders/:orderId', async (req, res) => {
  try {
    const { clientId, orderId } = req.params;
    
    // Obtener datos de la orden
    const orderResult = await query(`
      SELECT 
        o.*,
        t.table_number,
        u.name as server_name
      FROM restaurant.orders o
      LEFT JOIN restaurant.tables t ON o.table_id = t.id
      LEFT JOIN restaurant.users u ON o.user_id = u.id
      WHERE o.id = $1 AND o.client_id = $2
    `, [orderId, clientId]);
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Orden no encontrada'
      });
    }
    
    // Obtener items de la orden
    const itemsResult = await query(`
      SELECT 
        oi.*,
        p.name as product_name,
        p.emoji
      FROM restaurant.order_items oi
      JOIN restaurant.products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
      ORDER BY oi.created_at
    `, [orderId]);
    
    const order = orderResult.rows[0];
    order.items = itemsResult.rows;
    
    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener detalles de la orden',
      error: error.message
    });
  }
});

// POST /api/pos/:clientId/orders/:orderId/payment - Procesar pago de orden
app.post('/api/pos/:clientId/orders/:orderId/payment', async (req, res) => {
  try {
    const { clientId, orderId } = req.params;
    const { paymentMethod, amountPaid, tips = 0, transactionId, wompiReference } = req.body;
    
    const client = await require('./config/database').getClient();
    
    try {
      await client.query('BEGIN');
      
      // Obtener la orden
      const orderResult = await client.query(`
        SELECT * FROM restaurant.orders 
        WHERE id = $1 AND client_id = $2
      `, [orderId, clientId]);
      
      if (orderResult.rows.length === 0) {
        throw new Error('Orden no encontrada');
      }
      
      const order = orderResult.rows[0];
      const totalWithTips = parseFloat(order.total_amount) + parseFloat(tips);
      
      // For Wompi, payment is already processed, so we don't validate amount
      if (paymentMethod !== 'wompi' && amountPaid < totalWithTips) {
        throw new Error('El monto pagado es insuficiente');
      }
      
      // Actualizar la orden como pagada
      let notesData = order.notes || '';
      if (paymentMethod === 'wompi' && transactionId) {
        const wompiData = JSON.stringify({
          transactionId,
          wompiReference,
          processedAt: new Date().toISOString()
        });
        notesData = notesData ? `${notesData}\nWompi: ${wompiData}` : `Wompi: ${wompiData}`;
      }
      
      await client.query(`
        UPDATE restaurant.orders 
        SET status = 'paid', payment_method = $1, payment_status = 'paid', notes = $2, updated_at = NOW()
        WHERE id = $3
      `, [paymentMethod, notesData, orderId]);
      
      // Liberar la mesa si aplica
      if (order.table_id) {
        await client.query(`
          UPDATE restaurant.tables 
          SET status = 'available' 
          WHERE id = $1
        `, [order.table_id]);
      }
      
      await client.query('COMMIT');
      
      const change = amountPaid - totalWithTips;
      
      res.json({
        success: true,
        message: 'Pago procesado exitosamente',
        data: {
          orderNumber: order.order_number,
          totalAmount: order.total_amount,
          tips,
          totalWithTips,
          amountPaid,
          change: change > 0 ? change : 0
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar el pago',
      error: error.message
    });
  }
});

// GET /api/pos/:clientId/wompi-config - Obtener configuración segura de Wompi
app.get('/api/pos/:clientId/wompi-config', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    // Verificar que el cliente tenga acceso al módulo POS
    const hasAccess = await query(`
      SELECT cm.is_enabled 
      FROM platform.client_modules cm
      JOIN platform.available_modules am ON cm.module_id = am.id
      WHERE cm.client_id = $1 AND am.code = 'pos' AND cm.is_enabled = true
    `, [clientId]);
    
    if (hasAccess.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Módulo POS no habilitado para este cliente'
      });
    }
    
    // Devolver configuración de Wompi (solo public key, nunca private key)
    const wompiConfig = {
      publicKey: process.env.WOMPI_PUBLIC_KEY || 'pub_prod_roGfqZfsPzweknf4nicaMW1ukbbRI4I6',
      environment: process.env.WOMPI_ENV || 'production',
      currency: 'COP'
    };
    
    res.json({
      success: true,
      data: wompiConfig
    });
    
  } catch (error) {
    console.error('Error fetching Wompi config:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener configuración de Wompi',
      error: error.message
    });
  }
});

// GET /api/pos/:clientId/sales/today - Resumen de ventas del día
app.get('/api/pos/:clientId/sales/today', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(AVG(total_amount), 0) as average_ticket,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
      FROM restaurant.orders
      WHERE client_id = $1 AND DATE(created_at) = CURRENT_DATE
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching today sales:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ventas del día',
      error: error.message
    });
  }
});

// =====================================================
// INVENTORY ENDPOINTS
// =====================================================

// Importar rutas de inventario
const inventoryRoutes = require('./routes/inventory');
app.use('/api/inventory', inventoryRoutes);

// =====================================================
// USER MANAGEMENT ENDPOINTS
// =====================================================

// Importar rutas de usuarios
const userRoutes = require('./routes/users');
app.use('/api/users', userRoutes);

// =====================================================
// CASH MANAGEMENT ENDPOINTS
// =====================================================

// Importar rutas de caja
const cashRoutes = require('./routes/cash');
app.use('/api/cash', cashRoutes);

// =====================================================
// TABLES MANAGEMENT ENDPOINTS
// =====================================================

// Importar rutas de mesas
const tablesRoutes = require('./routes/tables');
app.use('/api/tables', tablesRoutes);

// =====================================================
// REPORTS ENDPOINTS
// =====================================================

// Importar rutas de reportes
const reportsRoutes = require('./routes/reports');
app.use('/api/reports', reportsRoutes);

// Importar rutas de POS
const posRoutes = require('./routes/pos');
app.use('/api/pos', posRoutes);

// =====================================================
// CRM ENDPOINTS
// =====================================================

// Importar rutas de CRM avanzado
const crmAdvancedAPI = require('./routes/api/crm');
app.use('/api/crm', crmAdvancedAPI);

// =====================================================
// AUDIT ENDPOINTS
// =====================================================

// Importar rutas de auditoría
const auditRoutes = require('./routes/audit');
app.use('/api/audit', auditRoutes);

// =====================================================
// NUEVAS RUTAS API AVANZADAS
// =====================================================

// Nuevas rutas API
const dashboardAPI = require('./routes/api/dashboard');
const dashboardMainAPI = require('./routes/api/dashboardMain');
const dashboardEnterpriseAPI = require('./routes/api/dashboardAPI');
const inventoryEnhancedAPI = require('./routes/api/inventoryEnhanced');
const inventoryEnterpriseAPI = require('./routes/api/inventoryAPI');
const notificationsAPI = require('./routes/api/notifications');
const advancedReportsAPI = require('./routes/api/advancedReports');
const predictionsAPI = require('./routes/api/predictions');
const auditLogsAPI = require('./routes/api/auditLogs');
const analyticsAPI = require('./routes/api/analytics');

// Registrar rutas con rate limiting específico
app.use('/api/dashboard', rateLimiter.dashboard, dashboardAPI);
app.use('/api/dashboard-main', dashboardMainAPI);
app.use('/api/dashboard-enterprise', rateLimiter.dashboard, dashboardEnterpriseAPI);
app.use('/api/inventory', rateLimiter.general, inventoryEnhancedAPI);
app.use('/api/inventory-enterprise', rateLimiter.general, inventoryEnterpriseAPI);
app.use('/api/notifications', rateLimiter.notifications, notificationsAPI);
app.use('/api/reports', rateLimiter.reports, advancedReportsAPI);
app.use('/api/predictions', rateLimiter.predictions, predictionsAPI);
app.use('/api/audit-logs', rateLimiter.general, auditLogsAPI);
app.use('/api/analytics', rateLimiter.reports, analyticsAPI); // Analytics con rate limit de reportes

// =====================================================
// RESTAURANT ENDPOINTS
// =====================================================

// GET /api/restaurant/:clientId/products - Obtener productos de un restaurante
app.get('/api/restaurant/:clientId/products', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.cost,
        p.emoji,
        p.sku,
        p.is_available,
        c.name as category_name,
        c.color as category_color
      FROM restaurant.products p
      LEFT JOIN restaurant.categories c ON p.category_id = c.id
      WHERE p.client_id = $1 AND p.is_active = true
      ORDER BY p.sort_order, p.name
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener productos',
      error: error.message
    });
  }
});

// GET /api/restaurant/:clientId/inventory - Obtener inventario de un restaurante
app.get('/api/restaurant/:clientId/inventory', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        id,
        name,
        unit,
        current_stock,
        minimum_stock,
        cost_per_unit,
        CASE 
          WHEN current_stock <= minimum_stock THEN 'low'
          ELSE 'normal'
        END as status
      FROM restaurant.ingredients
      WHERE client_id = $1 AND is_active = true
      ORDER BY name
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener inventario',
      error: error.message
    });
  }
});

// =====================================================
// WEBSOCKET CONFIGURATION
// =====================================================

// Configurar conexiones WebSocket
wss.on('connection', (ws, req) => {
  console.log('🔌 Nueva conexión WebSocket establecida');
  
  // Extraer clientId de los headers o query params
  const url = new URL(req.url, `http://${req.headers.host}`);
  const clientId = url.searchParams.get('clientId') || 'anonymous';
  
  // Suscribir cliente a notificaciones
  notificationService.subscribe(clientId, ws);
  
  // Enviar mensaje de bienvenida
  ws.send(JSON.stringify({
    type: 'connection',
    message: 'Conectado al sistema de notificaciones GastroPyme',
    clientId,
    timestamp: new Date().toISOString()
  }));
  
  // Manejar mensajes del cliente
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      console.log(`📨 Mensaje recibido de ${clientId}:`, data);
      
      // Aquí podrías manejar diferentes tipos de mensajes
      if (data.type === 'ping') {
        ws.send(JSON.stringify({
          type: 'pong',
          timestamp: new Date().toISOString()
        }));
      }
    } catch (error) {
      console.error('❌ Error procesando mensaje WebSocket:', error);
    }
  });
  
  // Manejar desconexión
  ws.on('close', () => {
    console.log(`🔌 Conexión WebSocket cerrada para cliente ${clientId}`);
  });
  
  ws.on('error', (error) => {
    console.error(`❌ Error en WebSocket para cliente ${clientId}:`, error);
  });
});

// Hacer el servicio de notificaciones disponible globalmente
app.locals.notificationService = notificationService;

// Start the server
server.listen(port, () => {
  console.log(`🚀 GastroPyme Server listening on port ${port}`);
  console.log(`📡 WebSocket server activo para notificaciones en tiempo real`);
});
