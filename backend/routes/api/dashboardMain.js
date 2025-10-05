// API para Dashboard Principal - Métricas Centralizadas
const express = require('express');
const { CRMService } = require('../../services/enhanced/crmService');

const router = express.Router();
const crmService = new CRMService();

// Endpoint principal para obtener todas las métricas del dashboard
router.get('/metrics', async (req, res) => {
    try {
        const metrics = await gatherAllMetrics();
        res.json({
            success: true,
            data: metrics,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error obteniendo métricas del dashboard:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
});

// Endpoint para métricas de ventas/POS
router.get('/sales-metrics', async (req, res) => {
    try {
        const salesMetrics = await getSalesMetrics();
        res.json(salesMetrics);
    } catch (error) {
        console.error('Error obteniendo métricas de ventas:', error);
        res.status(500).json({ error: 'Error obteniendo métricas de ventas' });
    }
});

// Endpoint para métricas de CRM
router.get('/crm-metrics', async (req, res) => {
    try {
        const crmMetrics = await crmService.getAnalytics('30d');
        res.json({
            total_clients: crmMetrics.resumen.total_clientes,
            active_clients: crmMetrics.resumen.clientes_nuevos,
            campaigns_active: crmMetrics.resumen.campanias_activas,
            conversion_rate: crmMetrics.resumen.tasa_retencion,
            segmentation: crmMetrics.segmentacion
        });
    } catch (error) {
        console.error('Error obteniendo métricas de CRM:', error);
        res.status(500).json({ error: 'Error obteniendo métricas de CRM' });
    }
});

// Endpoint para métricas de inventario
router.get('/inventory-metrics', async (req, res) => {
    try {
        const inventoryMetrics = await getInventoryMetrics();
        res.json(inventoryMetrics);
    } catch (error) {
        console.error('Error obteniendo métricas de inventario:', error);
        res.status(500).json({ error: 'Error obteniendo métricas de inventario' });
    }
});

// Endpoint para actividad reciente
router.get('/recent-activity', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const activities = await getRecentActivity(limit);
        res.json(activities);
    } catch (error) {
        console.error('Error obteniendo actividad reciente:', error);
        res.status(500).json({ error: 'Error obteniendo actividad reciente' });
    }
});

// Endpoint para datos de gráficos
router.get('/charts/:type', async (req, res) => {
    try {
        const chartType = req.params.type;
        const period = req.query.period || '7d';
        
        let chartData;
        switch (chartType) {
            case 'sales':
                chartData = await getSalesChartData(period);
                break;
            case 'products':
                chartData = await getProductsChartData(period);
                break;
            case 'clients':
                chartData = await getClientsChartData(period);
                break;
            default:
                return res.status(400).json({ error: 'Tipo de gráfico no válido' });
        }
        
        res.json(chartData);
    } catch (error) {
        console.error(`Error obteniendo datos de gráfico ${req.params.type}:`, error);
        res.status(500).json({ error: 'Error obteniendo datos del gráfico' });
    }
});

// Endpoint para estado del sistema
router.get('/system-status', async (req, res) => {
    try {
        const systemStatus = await getSystemStatus();
        res.json(systemStatus);
    } catch (error) {
        console.error('Error obteniendo estado del sistema:', error);
        res.status(500).json({ error: 'Error obteniendo estado del sistema' });
    }
});

// Función para recopilar todas las métricas
async function gatherAllMetrics() {
    const [salesMetrics, crmMetrics, inventoryMetrics, systemStatus] = await Promise.all([
        getSalesMetrics(),
        getCRMMetricsSafe(),
        getInventoryMetrics(),
        getSystemStatus()
    ]);

    return {
        sales: salesMetrics,
        crm: crmMetrics,
        inventory: inventoryMetrics,
        system: systemStatus,
        summary: {
            total_revenue_today: salesMetrics.today_revenue,
            total_orders_today: salesMetrics.today_orders,
            total_clients: crmMetrics.total_clients,
            low_stock_items: inventoryMetrics.low_stock_items,
            system_health: systemStatus.overall_health
        }
    };
}

// Funciones auxiliares para obtener métricas
async function getSalesMetrics() {
    // Simular datos de ventas (en producción conectaría con la base de datos)
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    return {
        today_revenue: Math.random() * 500 + 1000, // €1000-1500
        yesterday_revenue: Math.random() * 400 + 900, // €900-1300
        today_orders: Math.floor(Math.random() * 20) + 30, // 30-50 órdenes
        yesterday_orders: Math.floor(Math.random() * 18) + 25, // 25-43 órdenes
        weekly_revenue: Array.from({ length: 7 }, () => Math.random() * 500 + 800),
        monthly_revenue: Math.random() * 10000 + 20000,
        average_order_value: Math.random() * 20 + 25 // €25-45
    };
}

async function getCRMMetricsSafe() {
    try {
        const crmMetrics = await crmService.getAnalytics('30d');
        return {
            total_clients: crmMetrics.resumen.total_clientes,
            active_clients: crmMetrics.resumen.clientes_activos,
            new_clients_this_month: crmMetrics.resumen.clientes_nuevos,
            campaigns_active: crmMetrics.resumen.campanias_activas,
            retention_rate: crmMetrics.resumen.tasa_retencion,
            segmentation: crmMetrics.segmentacion
        };
    } catch (error) {
        console.error('Error obteniendo métricas de CRM:', error);
        return {
            total_clients: 0,
            active_clients: 0,
            new_clients_this_month: 0,
            campaigns_active: 0,
            retention_rate: 0,
            segmentation: []
        };
    }
}

async function getInventoryMetrics() {
    // Simular datos de inventario
    return {
        low_stock_items: Math.floor(Math.random() * 8) + 1, // 1-8 productos
        out_of_stock_items: Math.floor(Math.random() * 3), // 0-2 productos
        total_products: 156,
        categories_tracked: 12,
        last_restock: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        predicted_shortages: Math.floor(Math.random() * 5) + 2 // 2-6 productos
    };
}

async function getRecentActivity(limit = 10) {
    const activities = [
        {
            id: 1,
            timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
            type: 'sale',
            description: 'Nueva venta POS - €45.50',
            icon: '💳',
            user: 'Cajero1'
        },
        {
            id: 2,
            timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
            type: 'crm',
            description: 'Cliente nuevo registrado en CRM',
            icon: '👤',
            user: 'Sistema'
        },
        {
            id: 3,
            timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
            type: 'inventory',
            description: 'Stock bajo: Tomates frescos (2 unidades)',
            icon: '📦',
            user: 'Sistema IA'
        },
        {
            id: 4,
            timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
            type: 'ai',
            description: 'IA recomienda: Promocionar pasta italiana',
            icon: '🧠',
            user: 'Sistema IA'
        },
        {
            id: 5,
            timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
            type: 'system',
            description: 'Reporte diario generado exitosamente',
            icon: '📊',
            user: 'Sistema'
        },
        {
            id: 6,
            timestamp: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
            type: 'crm',
            description: 'Campaña de marketing enviada a 50 clientes',
            icon: '📧',
            user: 'Marketing'
        },
        {
            id: 7,
            timestamp: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
            type: 'sale',
            description: 'Mesa 5 - Orden completada - €78.20',
            icon: '🍽️',
            user: 'Mesero2'
        },
        {
            id: 8,
            timestamp: new Date(Date.now() - 150 * 60 * 1000).toISOString(),
            type: 'inventory',
            description: 'Recibido inventario: 50kg harina',
            icon: '📦',
            user: 'Almacén'
        }
    ];

    return activities.slice(0, limit).map(activity => ({
        ...activity,
        timeAgo: getTimeAgo(new Date(activity.timestamp))
    }));
}

async function getSalesChartData(period) {
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 7;
    const labels = [];
    const data = [];

    for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('es-ES', { 
            weekday: days <= 7 ? 'short' : undefined,
            month: days > 7 ? 'short' : undefined,
            day: 'numeric'
        }));
        data.push(Math.random() * 500 + 800); // €800-1300 por día
    }

    return {
        labels,
        datasets: [{
            label: 'Ventas (€)',
            data,
            borderColor: 'rgba(16, 185, 129, 1)',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4
        }]
    };
}

async function getProductsChartData(period) {
    return {
        labels: ['Pasta', 'Pizza', 'Ensaladas', 'Bebidas', 'Postres', 'Carnes'],
        datasets: [{
            data: [35, 25, 15, 12, 8, 5],
            backgroundColor: [
                'rgba(59, 130, 246, 0.8)',
                'rgba(16, 185, 129, 0.8)',
                'rgba(245, 158, 11, 0.8)',
                'rgba(139, 92, 246, 0.8)',
                'rgba(239, 68, 68, 0.8)',
                'rgba(236, 72, 153, 0.8)'
            ],
            borderColor: [
                'rgba(59, 130, 246, 1)',
                'rgba(16, 185, 129, 1)',
                'rgba(245, 158, 11, 1)',
                'rgba(139, 92, 246, 1)',
                'rgba(239, 68, 68, 1)',
                'rgba(236, 72, 153, 1)'
            ],
            borderWidth: 2
        }]
    };
}

async function getClientsChartData(period) {
    const days = 30;
    const labels = [];
    const data = [];

    for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.getDate());
        data.push(Math.floor(Math.random() * 5) + 1); // 1-5 nuevos clientes por día
    }

    return {
        labels,
        datasets: [{
            label: 'Nuevos Clientes',
            data,
            borderColor: 'rgba(139, 92, 246, 1)',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            borderWidth: 2,
            fill: true
        }]
    };
}

async function getSystemStatus() {
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();

    return {
        server_status: 'online',
        database_status: 'connected',
        ai_system_status: 'active',
        uptime_seconds: Math.floor(uptime),
        uptime_formatted: formatUptime(uptime),
        memory_usage: {
            used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
            total: Math.round(memoryUsage.heapTotal / 1024 / 1024) // MB
        },
        active_users: Math.floor(Math.random() * 5) + 1,
        last_backup: getLastBackupTime(),
        overall_health: 'excellent'
    };
}

// Funciones auxiliares
function getTimeAgo(date) {
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'hace unos segundos';
    if (diffInMinutes < 60) return `hace ${diffInMinutes} min`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `hace ${diffInHours}h`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `hace ${diffInDays} días`;
}

function formatUptime(seconds) {
    const days = Math.floor(seconds / (24 * 60 * 60));
    const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((seconds % (60 * 60)) / 60);
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}

function getLastBackupTime() {
    const lastBackup = new Date();
    lastBackup.setHours(2, 30, 0, 0); // Backup nocturno a las 2:30 AM
    
    const now = new Date();
    if (now.getHours() < 3) {
        lastBackup.setDate(lastBackup.getDate() - 1);
    }
    
    return lastBackup.toISOString();
}

module.exports = router;