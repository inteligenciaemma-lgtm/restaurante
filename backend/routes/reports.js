const express = require('express');
const router = express.Router();
const db = require('../config/database');

/**
 * @route   GET api/reports/:clientId/dashboard
 * @desc    Dashboard principal de reportes
 * @access  Private (Admin)
 */
router.get('/:clientId/dashboard', async (req, res) => {
    try {
        const { clientId } = req.params;
        
        console.log('📊 Getting reports dashboard for client:', clientId);
        
        const today = new Date().toISOString().split('T')[0];
        const startOfMonth = new Date().toISOString().slice(0, 7) + '-01';
        
        // Estadísticas generales
        const [
            dailySales,
            monthlySales,
            topProducts,
            recentOrders,
            dailyInsights
        ] = await Promise.all([
            // Ventas del día
            db.query(`
                SELECT 
                    COUNT(*) as total_orders,
                    COALESCE(SUM(total_amount), 0) as total_sales,
                    COALESCE(AVG(total_amount), 0) as average_ticket
                FROM restaurant.orders 
                WHERE client_id = $1 
                AND DATE(created_at) = $2 
                AND status = 'completed'
            `, [clientId, today]),
            
            // Ventas del mes
            db.query(`
                SELECT 
                    COUNT(*) as total_orders,
                    COALESCE(SUM(total_amount), 0) as total_sales,
                    COUNT(DISTINCT DATE(created_at)) as active_days
                FROM restaurant.orders 
                WHERE client_id = $1 
                AND DATE(created_at) >= $2 
                AND status = 'completed'
            `, [clientId, startOfMonth]),
            
            // Productos más vendidos
            db.query(`
                SELECT 
                    p.name,
                    p.emoji,
                    SUM(oi.quantity) as total_quantity,
                    SUM(oi.total_price) as total_revenue
                FROM restaurant.order_items oi
                JOIN restaurant.orders o ON oi.order_id = o.id
                JOIN restaurant.products p ON oi.product_id = p.id
                WHERE o.client_id = $1 
                AND DATE(o.created_at) >= $2
                AND o.status = 'completed'
                GROUP BY p.id, p.name, p.emoji
                ORDER BY total_quantity DESC
                LIMIT 10
            `, [clientId, startOfMonth]),
            
            // Órdenes recientes
            db.query(`
                SELECT 
                    o.id,
                    o.total_amount,
                    o.payment_method,
                    o.created_at,
                    t.table_number
                FROM restaurant.orders o
                LEFT JOIN restaurant.tables t ON o.table_id = t.id
                WHERE o.client_id = $1 
                AND o.status = 'completed'
                ORDER BY o.created_at DESC
                LIMIT 20
            `, [clientId]),
            
            // Insights del día
            db.query(`
                SELECT 
                    insight_type,
                    insight_text,
                    priority,
                    sort_order
                FROM restaurant.daily_insights
                WHERE client_id = $1 
                AND report_date = $2
                ORDER BY priority DESC, sort_order ASC
            `, [clientId, today])
        ]);
        
        const dashboard = {
            today: {
                orders: parseInt(dailySales.rows[0].total_orders),
                sales: parseFloat(dailySales.rows[0].total_sales),
                averageTicket: parseFloat(dailySales.rows[0].average_ticket)
            },
            month: {
                orders: parseInt(monthlySales.rows[0].total_orders),
                sales: parseFloat(monthlySales.rows[0].total_sales),
                activeDays: parseInt(monthlySales.rows[0].active_days)
            },
            topProducts: topProducts.rows.map(row => ({
                name: row.name,
                emoji: row.emoji,
                quantity: parseInt(row.total_quantity),
                revenue: parseFloat(row.total_revenue)
            })),
            recentOrders: recentOrders.rows.map(row => ({
                id: row.id,
                amount: parseFloat(row.total_amount),
                paymentMethod: row.payment_method,
                tableNumber: row.table_number,
                createdAt: row.created_at
            })),
            insights: dailyInsights.rows
        };
        
        console.log('✅ Dashboard data retrieved');
        
        res.json({
            success: true,
            data: dashboard
        });
        
    } catch (error) {
        console.error('❌ Error getting dashboard:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el dashboard'
        });
    }
});

/**
 * @route   GET api/reports/:clientId/financial
 * @desc    Reporte financiero detallado
 * @access  Private (Admin)
 */
router.get('/:clientId/financial', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { startDate, endDate } = req.query;
        
        console.log('💰 Generating financial report:', { clientId, startDate, endDate });
        
        const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const end = endDate || new Date().toISOString().split('T')[0];
        
        // Ventas por día
        const salesByDay = await db.query(`
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as orders,
                COALESCE(SUM(total_amount), 0) as revenue,
                payment_method,
                COUNT(*) as count_by_method
            FROM restaurant.orders
            WHERE client_id = $1 
            AND DATE(created_at) BETWEEN $2 AND $3
            AND status = 'completed'
            GROUP BY DATE(created_at), payment_method
            ORDER BY date DESC
        `, [clientId, start, end]);
        
        // Costos estimados (basado en recetas)
        const costs = await db.query(`
            SELECT 
                DATE(o.created_at) as date,
                COALESCE(SUM(
                    CASE 
                        WHEN p.cost > 0 THEN p.cost * oi.quantity
                        ELSE p.price * 0.35 * oi.quantity -- 35% del precio como costo estimado
                    END
                ), 0) as estimated_costs
            FROM restaurant.order_items oi
            JOIN restaurant.orders o ON oi.order_id = o.id
            JOIN restaurant.products p ON oi.product_id = p.id
            WHERE o.client_id = $1 
            AND DATE(o.created_at) BETWEEN $2 AND $3
            AND o.status = 'completed'
            GROUP BY DATE(o.created_at)
            ORDER BY date DESC
        `, [clientId, start, end]);
        
        // Resumen financiero
        const summary = await db.query(`
            SELECT 
                COUNT(*) as total_orders,
                COALESCE(SUM(total_amount), 0) as total_revenue,
                COALESCE(AVG(total_amount), 0) as average_ticket
            FROM restaurant.orders
            WHERE client_id = $1 
            AND DATE(created_at) BETWEEN $2 AND $3
            AND status = 'completed'
        `, [clientId, start, end]);
        
        const financialReport = {
            period: { startDate: start, endDate: end },
            summary: {
                totalOrders: parseInt(summary.rows[0].total_orders),
                totalRevenue: parseFloat(summary.rows[0].total_revenue),
                averageTicket: parseFloat(summary.rows[0].average_ticket),
                estimatedProfit: parseFloat(summary.rows[0].total_revenue) * 0.65 // 65% margen estimado
            },
            dailySales: salesByDay.rows,
            dailyCosts: costs.rows
        };
        
        console.log('✅ Financial report generated');
        
        res.json({
            success: true,
            data: financialReport
        });
        
    } catch (error) {
        console.error('❌ Error generating financial report:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar reporte financiero'
        });
    }
});

/**
 * @route   GET api/reports/:clientId/sales-by-product
 * @desc    Reporte de ventas por producto
 * @access  Private (Admin)
 */
router.get('/:clientId/sales-by-product', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { startDate, endDate, limit = 50 } = req.query;
        
        console.log('📈 Generating sales by product report:', { clientId, startDate, endDate });
        
        const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const end = endDate || new Date().toISOString().split('T')[0];
        
        const productSales = await db.query(`
            SELECT 
                p.id,
                p.name,
                p.emoji,
                p.price,
                cat.name as category_name,
                SUM(oi.quantity) as total_quantity,
                SUM(oi.total_price) as total_revenue,
                COUNT(DISTINCT o.id) as orders_count,
                ROUND(SUM(oi.total_price) / SUM(oi.quantity), 2) as average_price,
                ROUND(SUM(oi.quantity)::decimal / COUNT(DISTINCT DATE(o.created_at)), 2) as daily_average
            FROM restaurant.order_items oi
            JOIN restaurant.orders o ON oi.order_id = o.id
            JOIN restaurant.products p ON oi.product_id = p.id
            LEFT JOIN restaurant.categories cat ON p.category_id = cat.id
            WHERE o.client_id = $1 
            AND DATE(o.created_at) BETWEEN $2 AND $3
            AND o.status = 'completed'
            GROUP BY p.id, p.name, p.emoji, p.price, cat.name
            ORDER BY total_revenue DESC
            LIMIT $4
        `, [clientId, start, end, limit]);
        
        // Productos por categoría
        const categorySales = await db.query(`
            SELECT 
                COALESCE(cat.name, 'Sin Categoría') as category_name,
                COUNT(DISTINCT p.id) as products_count,
                SUM(oi.quantity) as total_quantity,
                SUM(oi.total_price) as total_revenue
            FROM restaurant.order_items oi
            JOIN restaurant.orders o ON oi.order_id = o.id
            JOIN restaurant.products p ON oi.product_id = p.id
            LEFT JOIN restaurant.categories cat ON p.category_id = cat.id
            WHERE o.client_id = $1 
            AND DATE(o.created_at) BETWEEN $2 AND $3
            AND o.status = 'completed'
            GROUP BY cat.name
            ORDER BY total_revenue DESC
        `, [clientId, start, end]);
        
        const report = {
            period: { startDate: start, endDate: end },
            products: productSales.rows.map(row => ({
                id: row.id,
                name: row.name,
                emoji: row.emoji,
                price: parseFloat(row.price),
                category: row.category_name,
                totalQuantity: parseInt(row.total_quantity),
                totalRevenue: parseFloat(row.total_revenue),
                ordersCount: parseInt(row.orders_count),
                averagePrice: parseFloat(row.average_price),
                dailyAverage: parseFloat(row.daily_average)
            })),
            categories: categorySales.rows.map(row => ({
                name: row.category_name,
                productsCount: parseInt(row.products_count),
                totalQuantity: parseInt(row.total_quantity),
                totalRevenue: parseFloat(row.total_revenue)
            }))
        };
        
        console.log('✅ Sales by product report generated');
        
        res.json({
            success: true,
            data: report
        });
        
    } catch (error) {
        console.error('❌ Error generating sales by product report:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar reporte de ventas por producto'
        });
    }
});

/**
 * @route   GET api/reports/:clientId/peak-hours
 * @desc    Reporte de horas pico
 * @access  Private (Admin)
 */
router.get('/:clientId/peak-hours', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { startDate, endDate } = req.query;
        
        console.log('⏰ Generating peak hours report:', { clientId, startDate, endDate });
        
        const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const end = endDate || new Date().toISOString().split('T')[0];
        
        // Análisis por horas
        const hourlyAnalysis = await db.query(`
            SELECT 
                EXTRACT(HOUR FROM created_at) as hour,
                COUNT(*) as orders_count,
                COALESCE(SUM(total_amount), 0) as revenue,
                COALESCE(AVG(total_amount), 0) as average_ticket
            FROM restaurant.orders
            WHERE client_id = $1 
            AND DATE(created_at) BETWEEN $2 AND $3
            AND status = 'completed'
            GROUP BY EXTRACT(HOUR FROM created_at)
            ORDER BY hour
        `, [clientId, start, end]);
        
        // Análisis por días de la semana
        const weekdayAnalysis = await db.query(`
            SELECT 
                EXTRACT(DOW FROM created_at) as day_of_week,
                COUNT(*) as orders_count,
                COALESCE(SUM(total_amount), 0) as revenue,
                COALESCE(AVG(total_amount), 0) as average_ticket
            FROM restaurant.orders
            WHERE client_id = $1 
            AND DATE(created_at) BETWEEN $2 AND $3
            AND status = 'completed'
            GROUP BY EXTRACT(DOW FROM created_at)
            ORDER BY day_of_week
        `, [clientId, start, end]);
        
        const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        
        const report = {
            period: { startDate: start, endDate: end },
            hourlyData: hourlyAnalysis.rows.map(row => ({
                hour: parseInt(row.hour),
                ordersCount: parseInt(row.orders_count),
                revenue: parseFloat(row.revenue),
                averageTicket: parseFloat(row.average_ticket)
            })),
            weekdayData: weekdayAnalysis.rows.map(row => ({
                dayOfWeek: parseInt(row.day_of_week),
                dayName: dayNames[parseInt(row.day_of_week)],
                ordersCount: parseInt(row.orders_count),
                revenue: parseFloat(row.revenue),
                averageTicket: parseFloat(row.average_ticket)
            }))
        };
        
        console.log('✅ Peak hours report generated');
        
        res.json({
            success: true,
            data: report
        });
        
    } catch (error) {
        console.error('❌ Error generating peak hours report:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar reporte de horas pico'
        });
    }
});

/**
 * @route   POST api/reports/:clientId/insights
 * @desc    Crear un insight personalizado
 * @access  Private (Admin)
 */
router.post('/:clientId/insights', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { insightType, insightText, priority = 'normal', sortOrder = 0 } = req.body;
        
        console.log('💡 Creating custom insight:', { clientId, insightType });
        
        const result = await db.query(`
            INSERT INTO restaurant.daily_insights (
                client_id,
                report_date,
                insight_type,
                insight_text,
                priority,
                sort_order
            )
            VALUES ($1, CURRENT_DATE, $2, $3, $4, $5)
            RETURNING id, created_at
        `, [clientId, insightType, insightText, priority, sortOrder]);
        
        console.log('✅ Custom insight created');
        
        res.status(201).json({
            success: true,
            message: 'Insight creado exitosamente',
            data: {
                id: result.rows[0].id,
                createdAt: result.rows[0].created_at
            }
        });
        
    } catch (error) {
        console.error('❌ Error creating insight:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear insight'
        });
    }
});

/**
 * @route   GET api/reports/:clientId/insights
 * @desc    Obtener insights del día
 * @access  Private (Admin)
 */
router.get('/:clientId/insights', async (req, res) => {
    try {
        const { clientId } = req.params;
        const { date } = req.query;
        
        console.log('💡 Getting insights:', { clientId, date });
        
        const targetDate = date || new Date().toISOString().split('T')[0];
        
        const insights = await db.query(`
            SELECT 
                id,
                insight_type,
                insight_text,
                priority,
                sort_order,
                created_at
            FROM restaurant.daily_insights
            WHERE client_id = $1 
            AND report_date = $2
            ORDER BY priority DESC, sort_order ASC, created_at ASC
        `, [clientId, targetDate]);
        
        console.log('✅ Insights retrieved:', insights.rows.length);
        
        res.json({
            success: true,
            data: insights.rows
        });
        
    } catch (error) {
        console.error('❌ Error getting insights:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener insights'
        });
    }
});

module.exports = router;
