// backend/services/posService.js
// Refactorizado según arquitectura del PDF técnico
const { query, getClient } = require('../config/database');
const { UpsellService, InventoryService } = require('./activeIntelligenceService');
const auditService = require('./auditService');
const crmService = require('./crmService');

/**
 * Lógica de negocio para el Punto de Venta según arquitectura del PDF.
 * Implementa los métodos especificados: createOrder, addItemToOrder, closeOrderAndGenerateBill
 */

/**
 * OrderService.createOrder(OrderDTO orderData) - Según PDF técnico
 * Crea una nueva orden siguiendo la especificación del PDF.
 * @param {object} orderData - Datos de la orden (DTO)
 * @param {object} performingUser - Usuario que crea la orden
 * @returns {object} La orden creada
 */
async function createOrder(orderData, performingUser) {
    const { clientId, tableId, orderType = 'dine_in', items = [], customerInfo } = orderData;
    
    const dbClient = await getClient();
    try {
        await dbClient.query('BEGIN');
        
        // Generar número de orden único
        const orderNumberResult = await dbClient.query(`
            SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM '[0-9]+') AS INTEGER)), 0) + 1 as next_number
            FROM restaurant.orders
            WHERE client_id = $1 AND DATE(created_at) = CURRENT_DATE
        `, [clientId]);
        
        const orderNumber = String(orderNumberResult.rows[0].next_number).padStart(4, '0');
        
        // Crear la orden base
        const orderResult = await dbClient.query(`
            INSERT INTO restaurant.orders (
                client_id, order_number, table_id, status, order_type, user_id,
                subtotal, tax_amount, total_amount, payment_status
            ) VALUES ($1, $2, $3, 'pending', $4, $5, 0, 0, 0, 'pending')
            RETURNING id, order_number, created_at
        `, [clientId, orderNumber, tableId, orderType, performingUser.id]);
        
        const order = orderResult.rows[0];
        
        // Auditoría
        auditService.logAction(performingUser.id, 'ORDER_CREATED', {
            orderId: order.id,
            orderNumber: order.order_number,
            tableId,
            orderType
        });
        
        await dbClient.query('COMMIT');
        
        console.log(`✅ Orden ${order.order_number} creada exitosamente`);
        return {
            id: order.id,
            orderNumber: order.order_number,
            status: 'pending',
            items: [],
            subtotal: 0,
            taxAmount: 0,
            totalAmount: 0,
            createdAt: order.created_at
        };
        
    } catch (error) {
        await dbClient.query('ROLLBACK');
        throw error;
    } finally {
        dbClient.release();
    }
}

/**
 * OrderService.addItemToOrder(Long orderId, OrderItemDTO itemData) - Según PDF técnico
 * PUNTO CLAVE PARA LA IA ACTIVA según el PDF.
 * @param {string} orderId - ID de la orden
 * @param {object} itemData - Datos del item a añadir (DTO)
 * @param {object} performingUser - Usuario que añade el item
 * @returns {object} La orden actualizada
 */
async function addItemToOrder(orderId, itemData, performingUser) {
    const { productId, quantity, notes, clientId } = itemData;
    
    const dbClient = await getClient();
    try {
        await dbClient.query('BEGIN');
        
        // Verificar que la orden existe y está en estado válido
        const orderCheck = await dbClient.query(`
            SELECT id, client_id, status, total_amount
            FROM restaurant.orders
            WHERE id = $1 AND status IN ('pending', 'preparing')
        `, [orderId]);
        
        if (orderCheck.rows.length === 0) {
            throw new Error('Orden no encontrada o no se puede modificar');
        }
        
        const order = orderCheck.rows[0];
        
        // Obtener información del producto
        const productResult = await dbClient.query(`
            SELECT id, name, price, cost FROM restaurant.products
            WHERE id = $1 AND client_id = $2 AND is_active = true AND is_available = true
        `, [productId, order.client_id]);
        
        if (productResult.rows.length === 0) {
            throw new Error('Producto no encontrado o no disponible');
        }
        
        const product = productResult.rows[0];
        const totalPrice = parseFloat(product.price) * parseInt(quantity);
        
        // Añadir el item a la orden
        await dbClient.query(`
            INSERT INTO restaurant.order_items (
                client_id, order_id, product_id, quantity, unit_price, unit_cost, total_price, notes
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
            order.client_id,
            orderId,
            productId,
            quantity,
            product.price,
            product.cost,
            totalPrice,
            notes
        ]);
        
        // Recalcular totales de la orden
        const totalsResult = await dbClient.query(`
            SELECT 
                SUM(total_price) as subtotal,
                SUM(total_price) * 0.19 as tax_amount,
                SUM(total_price) * 1.19 as total_amount
            FROM restaurant.order_items
            WHERE order_id = $1
        `, [orderId]);
        
        const totals = totalsResult.rows[0];
        
        // Actualizar totales en la orden
        await dbClient.query(`
            UPDATE restaurant.orders
            SET subtotal = $1, tax_amount = $2, total_amount = $3, updated_at = NOW()
            WHERE id = $4
        `, [totals.subtotal, totals.tax_amount, totals.total_amount, orderId]);
        
        // Auditoría
        auditService.logAction(performingUser.id, 'ITEM_ADDED_TO_ORDER', {
            orderId,
            productId,
            productName: product.name,
            quantity,
            totalPrice
        });
        
        await dbClient.query('COMMIT');
        
        console.log(`✅ Item ${product.name} x${quantity} añadido a orden ${orderId}`);
        
        // Retornar orden actualizada
        return {
            orderId,
            itemAdded: {
                productId,
                productName: product.name,
                quantity: parseInt(quantity),
                unitPrice: parseFloat(product.price),
                totalPrice
            },
            orderTotals: {
                subtotal: parseFloat(totals.subtotal),
                taxAmount: parseFloat(totals.tax_amount),
                totalAmount: parseFloat(totals.total_amount)
            }
        };
        
    } catch (error) {
        await dbClient.query('ROLLBACK');
        throw error;
    } finally {
        dbClient.release();
    }
}


/**
 * OrderService.closeOrderAndGenerateBill(Long orderId) - Según PDF técnico
 * Cierra el pedido y genera la factura.
 * @param {string} orderId - ID de la orden a cerrar
 * @param {object} performingUser - Usuario que cierra la orden
 * @returns {object} La orden cerrada con factura
 */
async function closeOrderAndGenerateBill(orderId, performingUser) {
    const dbClient = await getClient();
    try {
        await dbClient.query('BEGIN');
        
        // Obtener la orden completa
        const orderResult = await dbClient.query(`
            SELECT 
                o.*,
                json_agg(
                    json_build_object(
                        'productId', oi.product_id,
                        'productName', p.name,
                        'quantity', oi.quantity,
                        'unitPrice', oi.unit_price,
                        'totalPrice', oi.total_price,
                        'notes', oi.notes
                    )
                ) as items
            FROM restaurant.orders o
            LEFT JOIN restaurant.order_items oi ON o.id = oi.order_id
            LEFT JOIN restaurant.products p ON oi.product_id = p.id
            WHERE o.id = $1 AND o.status IN ('pending', 'preparing', 'ready')
            GROUP BY o.id
        `, [orderId]);
        
        if (orderResult.rows.length === 0) {
            throw new Error('Orden no encontrada o ya cerrada');
        }
        
        const order = orderResult.rows[0];
        
        // Marcar orden como servida
        await dbClient.query(`
            UPDATE restaurant.orders
            SET status = 'served', updated_at = NOW()
            WHERE id = $1
        `, [orderId]);
        
        // Auditoría
        auditService.logAction(performingUser?.id || 'system', 'ORDER_CLOSED', {
            orderId,
            orderNumber: order.order_number,
            totalAmount: order.total_amount
        });
        
        await dbClient.query('COMMIT');
        
        console.log(`✅ Orden ${order.order_number} cerrada y facturada`);
        
        return {
            orderId: order.id,
            orderNumber: order.order_number,
            status: 'served',
            items: order.items || [],
            subtotal: parseFloat(order.subtotal),
            taxAmount: parseFloat(order.tax_amount),
            totalAmount: parseFloat(order.total_amount),
            closedAt: new Date(),
            bill: {
                number: order.order_number,
                date: new Date(),
                items: order.items || [],
                subtotal: parseFloat(order.subtotal),
                tax: parseFloat(order.tax_amount),
                total: parseFloat(order.total_amount)
            }
        };
        
    } catch (error) {
        await dbClient.query('ROLLBACK');
        throw error;
    } finally {
        dbClient.release();
    }
}

/**
 * Cancela una orden (para análisis de fraude)
 * @param {string} orderId - ID de la orden a cancelar
 * @param {string} reason - Razón de la cancelación
 * @param {object} performingUser - Usuario que cancela
 * @returns {object} La orden cancelada
 */
async function cancelOrder(orderId, reason, performingUser) {
    const dbClient = await getClient();
    try {
        await dbClient.query('BEGIN');
        
        // Verificar que la orden existe
        const orderResult = await dbClient.query(`
            SELECT id, order_number, status, total_amount
            FROM restaurant.orders
            WHERE id = $1
        `, [orderId]);
        
        if (orderResult.rows.length === 0) {
            throw new Error('Orden no encontrada');
        }
        
        const order = orderResult.rows[0];
        
        if (order.status === 'cancelled') {
            throw new Error('La orden ya está cancelada');
        }
        
        // Cancelar la orden
        await dbClient.query(`
            UPDATE restaurant.orders
            SET status = 'cancelled', notes = COALESCE(notes || '; ', '') || $2, updated_at = NOW()
            WHERE id = $1
        `, [orderId, `Cancelada: ${reason}`]);
        
        // Liberar mesa si aplica
        await dbClient.query(`
            UPDATE restaurant.tables
            SET status = 'available'
            WHERE id = (SELECT table_id FROM restaurant.orders WHERE id = $1)
              AND status = 'occupied'
        `, [orderId]);
        
        // Auditoría
        auditService.logAction(performingUser.id, 'SALE_CANCELLED', {
            orderId,
            orderNumber: order.order_number,
            amount: order.total_amount,
            reason
        });
        
        await dbClient.query('COMMIT');
        
        console.log(`❌ Orden ${order.order_number} cancelada: ${reason}`);
        
        return {
            orderId: order.id,
            orderNumber: order.order_number,
            status: 'cancelled',
            reason,
            cancelledAt: new Date()
        };
        
    } catch (error) {
        await dbClient.query('ROLLBACK');
        throw error;
    } finally {
        dbClient.release();
    }
}

// =====================================================
// LEGACY FUNCTIONS (mantenidas para compatibilidad)
// =====================================================

/**
 * LEGACY: Registra una nueva venta (mantenido para compatibilidad)
 */
function registerSale(saleData, performingUser) {
    const { items, totalAmount, customerId } = saleData;

    const calculatedTotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    if (Math.abs(calculatedTotal - totalAmount) > 0.01) {
        throw new Error('El total de la venta no coincide con la suma de los productos.');
    }

    if (customerId) {
        crmService.addLoyaltyPoints(customerId, totalAmount);
    }

    console.log(`Guardando venta por un total de ${totalAmount}...`);
    const newSale = { id: `sale_${Date.now()}`, ...saleData };

    auditService.logAction(performingUser.id, 'SALE_REGISTERED', { saleId: newSale.id, total: totalAmount });

    return newSale;
}

/**
 * Obtener todas las órdenes de un cliente
 * @param {string} clientId - ID del cliente
 * @returns {array} Lista de órdenes
 */
async function getClientOrders(clientId) {
    try {
        const result = await query(`
            SELECT 
                o.id,
                o.order_number,
                o.status,
                o.order_type,
                o.total_amount,
                o.payment_status,
                o.payment_method,
                o.created_at,
                o.updated_at,
                COUNT(oi.id) as items_count
            FROM restaurant.orders o
            LEFT JOIN restaurant.order_items oi ON o.id = oi.order_id
            WHERE o.client_id = $1
            AND DATE(o.created_at) = CURRENT_DATE
            GROUP BY o.id, o.order_number, o.status, o.order_type, o.total_amount, 
                     o.payment_status, o.payment_method, o.created_at, o.updated_at
            ORDER BY o.created_at DESC
        `, [clientId]);
        
        return result.rows;
    } catch (error) {
        console.error('Error fetching client orders:', error);
        throw new Error('Error al obtener órdenes del cliente');
    }
}

module.exports = {
    // Métodos según arquitectura del PDF
    createOrder,
    addItemToOrder,
    closeOrderAndGenerateBill,
    cancelOrder,
    getClientOrders,
    
    // Legacy (compatibilidad)
    registerSale
};
