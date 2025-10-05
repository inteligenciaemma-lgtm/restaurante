const express = require('express');
const router = express.Router();
const posService = require('../services/posService');
const { UpsellService, FraudDetectionService, InventoryService } = require('../services/activeIntelligenceService');

/**
 * @route   GET api/pos/:clientId/orders
 * @desc    Obtener todas las órdenes del cliente
 * @access  Private
 */
router.get('/:clientId/orders', async (req, res) => {
    try {
        const { clientId } = req.params;
        const orders = await posService.getClientOrders(clientId);
        
        res.json({
            success: true,
            data: orders
        });
    } catch (error) {
        console.error('Error fetching POS orders:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener órdenes',
            error: error.message
        });
    }
});

/**
 * @route   GET api/pos/products
 * @desc    Obtener todos los productos para el POS
 * @access  Private
 */
router.get('/products', (req, res) => {
    // La lógica para obtener productos estaría en `posService.getActiveProducts()`
    res.json({ msg: 'Obtener productos para el POS (lógica movida a posService)' });
});

/**
 * @route   POST api/pos/:clientId/orders/:orderId/items
 * @desc    Añadir un producto a una orden (CON INTELIGENCIA ACTIVA)
 * @access  Private
 * @param   {string} clientId - ID del cliente/restaurante
 * @param   {string} orderId - ID de la orden
 * @param   {object} req.body.item - Producto a añadir
 */
router.post('/:clientId/orders/:orderId/items', async (req, res) => {
    try {
        const { clientId, orderId } = req.params;
        const { item, currentItems = [] } = req.body;
        const performingUser = req.user || { id: 'demo_user' };
        
        // 1. Añadir el producto a la orden (lógica básica)
        const updatedOrder = await posService.addItemToOrder(orderId, item, performingUser);
        
        // 2. INTELIGENCIA ACTIVA: Generar sugerencias de upselling
        const currentItemIds = currentItems.map(i => i.productId);
        const suggestions = await UpsellService.getSuggestions(
            clientId, 
            item.productId, 
            currentItemIds
        );
        
        // 3. Respuesta con sugerencias incluidas
        res.json({
            success: true,
            message: 'Producto añadido exitosamente',
            data: {
                order: updatedOrder,
                suggestions: suggestions // Esto es lo clave según el PDF
            }
        });
        
    } catch (error) {
        console.error('Error añadiendo producto:', error);
        res.status(400).json({ 
            success: false,
            error: error.message 
        });
    }
});

/**
 * @route   PUT api/pos/:clientId/orders/:orderId/close
 * @desc    Cerrar una orden y procesar descuento de inventario automático
 * @access  Private
 */
router.put('/:clientId/orders/:orderId/close', async (req, res) => {
    try {
        const { clientId, orderId } = req.params;
        const performingUser = req.user || { id: 'demo_user' };
        
        // 1. INTELIGENCIA ACTIVA: Descontar ingredientes automáticamente
        const inventoryResult = await InventoryService.deductIngredientsForOrder(clientId, orderId);
        
        if (!inventoryResult.success) {
            return res.status(400).json({
                success: false,
                error: inventoryResult.error,
                message: inventoryResult.message,
                details: inventoryResult.details
            });
        }
        
        // 2. Cerrar la orden (lógica básica del POS)
        const closedOrder = await posService.closeOrderAndGenerateBill(orderId);
        
        // 3. INTELIGENCIA ACTIVA: Análisis de fraude si hay descuentos o cancelaciones
        if (req.body.discounts || req.body.cancellations) {
            const fraudAnalysis = await FraudDetectionService.analyzeAction(
                clientId,
                performingUser.id,
                'SALE_WITH_MODIFICATIONS',
                { orderId, discounts: req.body.discounts, cancellations: req.body.cancellations }
            );
            
            if (fraudAnalysis.requiresReview) {
                console.log('⚠️ Orden requiere revisión por posible fraude');
            }
        }
        
        res.json({
            success: true,
            message: 'Orden cerrada exitosamente',
            data: {
                order: closedOrder,
                inventory: {
                    deductionsApplied: inventoryResult.totalIngredientsAffected,
                    lowStockWarnings: inventoryResult.lowStockWarnings || []
                }
            }
        });
        
    } catch (error) {
        console.error('Error cerrando orden:', error);
        res.status(500).json({ 
            success: false,
            error: 'Error interno al cerrar orden',
            details: error.message
        });
    }
});

/**
 * @route   POST api/pos/:clientId/orders/:orderId/cancel
 * @desc    Cancelar una orden (CON ANÁLISIS DE FRAUDE)
 * @access  Private
 */
router.post('/:clientId/orders/:orderId/cancel', async (req, res) => {
    try {
        const { clientId, orderId } = req.params;
        const { reason, amount } = req.body;
        const performingUser = req.user || { id: 'demo_user' };
        
        // 1. INTELIGENCIA ACTIVA: Analizar cancelación por posible fraude
        const fraudAnalysis = await FraudDetectionService.analyzeAction(
            clientId,
            performingUser.id,
            'SALE_CANCELLED',
            { orderId, reason, amount }
        );
        
        // 2. Si es alto riesgo, requerir autorización adicional
        if (fraudAnalysis.severity === 'critical') {
            return res.status(403).json({
                success: false,
                error: 'authorization_required',
                message: 'Esta cancelación requiere autorización del supervisor',
                riskScore: fraudAnalysis.riskScore,
                requiresApproval: true
            });
        }
        
        // 3. Proceder con la cancelación
        const cancelledOrder = await posService.cancelOrder(orderId, reason, performingUser);
        
        res.json({
            success: true,
            message: 'Orden cancelada exitosamente',
            data: {
                order: cancelledOrder,
                riskAnalysis: {
                    score: fraudAnalysis.riskScore,
                    severity: fraudAnalysis.severity,
                    alertsGenerated: fraudAnalysis.alerts
                }
            }
        });
        
    } catch (error) {
        console.error('Error cancelando orden:', error);
        res.status(500).json({ 
            success: false,
            error: 'Error interno al cancelar orden' 
        });
    }
});

/**
 * @route   POST api/pos/sales
 * @desc    Registrar una nueva venta (LEGACY - mantenido para compatibilidad)
 * @access  Private
 */
router.post('/sales', (req, res) => {
    try {
        const performingUser = { id: 'employee456' };
        const newSale = posService.registerSale(req.body, performingUser);
        res.status(201).json(newSale);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;
