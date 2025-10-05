// backend/routes/api/inventoryAPI.js - Inventory Enhanced API
const express = require('express');
const router = express.Router();
const InventoryServiceEnhanced = require('../../services/enhanced/inventoryServiceEnhanced');

// Obtener inventario completo con alertas y predicciones
router.get('/enhanced', async (req, res) => {
  try {
    const inventory = await InventoryServiceEnhanced.getAllWithAlerts();
    
    res.json({
      success: true,
      data: inventory,
      count: inventory.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /enhanced:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo inventario avanzado',
      details: error.message
    });
  }
});

// Crear nuevo item de inventario
router.post('/enhanced', async (req, res) => {
  try {
    const itemData = req.body;
    
    // Validaciones básicas
    if (!itemData.name || !itemData.category || !itemData.price) {
      return res.status(400).json({
        success: false,
        error: 'Faltan campos requeridos: name, category, price'
      });
    }
    
    const newItem = await InventoryServiceEnhanced.createItem(itemData);
    
    res.status(201).json({
      success: true,
      data: newItem,
      message: 'Item creado exitosamente',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in POST /enhanced:', error);
    res.status(500).json({
      success: false,
      error: 'Error creando item de inventario',
      details: error.message
    });
  }
});

// Actualizar item de inventario
router.put('/enhanced/:id', async (req, res) => {
  try {
    const itemId = req.params.id;
    const itemData = req.body;
    
    const updatedItem = await InventoryServiceEnhanced.updateItem(itemId, itemData);
    
    if (!updatedItem) {
      return res.status(404).json({
        success: false,
        error: 'Item no encontrado'
      });
    }
    
    res.json({
      success: true,
      data: updatedItem,
      message: 'Item actualizado exitosamente',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in PUT /enhanced/:id:', error);
    res.status(500).json({
      success: false,
      error: 'Error actualizando item de inventario',
      details: error.message
    });
  }
});

// Obtener alertas de inventario
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await InventoryServiceEnhanced.getInventoryAlerts();
    
    res.json({
      success: true,
      data: alerts,
      count: alerts.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo alertas de inventario',
      details: error.message
    });
  }
});

// Obtener predicciones para un item específico
router.get('/predictions/:id', async (req, res) => {
  try {
    const itemId = req.params.id;
    const predictions = await InventoryServiceEnhanced.predictStockNeeds(itemId);
    
    res.json({
      success: true,
      data: predictions,
      itemId,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /predictions/:id:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo predicciones',
      details: error.message
    });
  }
});

// Obtener analytics de un item específico
router.get('/analytics/:id', async (req, res) => {
  try {
    const itemId = req.params.id;
    const analytics = await InventoryServiceEnhanced.getItemAnalytics(itemId);
    
    res.json({
      success: true,
      data: analytics,
      itemId,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /analytics/:id:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo analytics del item',
      details: error.message
    });
  }
});

// Obtener categorías con estadísticas
router.get('/categories', async (req, res) => {
  try {
    const categories = await InventoryServiceEnhanced.getCategories();
    
    res.json({
      success: true,
      data: categories,
      count: categories.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /categories:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo categorías',
      details: error.message
    });
  }
});

// Obtener proveedores con estadísticas
router.get('/suppliers', async (req, res) => {
  try {
    const suppliers = await InventoryServiceEnhanced.getSuppliers();
    
    res.json({
      success: true,
      data: suppliers,
      count: suppliers.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /suppliers:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo proveedores',
      details: error.message
    });
  }
});

// Obtener valoración total del inventario
router.get('/valuation', async (req, res) => {
  try {
    const valuation = await InventoryServiceEnhanced.getInventoryValuation();
    
    res.json({
      success: true,
      data: valuation,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /valuation:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo valoración de inventario',
      details: error.message
    });
  }
});

// Registrar movimiento de inventario
router.post('/movements', async (req, res) => {
  try {
    const { itemId, type, quantity, notes, userId } = req.body;
    
    // Validaciones
    if (!itemId || !type || !quantity) {
      return res.status(400).json({
        success: false,
        error: 'Faltan campos requeridos: itemId, type, quantity'
      });
    }
    
    if (!['in', 'out', 'adjustment'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Tipo de movimiento inválido. Use: in, out, adjustment'
      });
    }
    
    const movement = await InventoryServiceEnhanced.recordMovement(
      itemId, type, quantity, notes, userId
    );
    
    res.status(201).json({
      success: true,
      data: movement,
      message: 'Movimiento registrado exitosamente',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in POST /movements:', error);
    res.status(500).json({
      success: false,
      error: 'Error registrando movimiento de inventario',
      details: error.message
    });
  }
});

// Obtener movimientos recientes
router.get('/movements', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const movements = await InventoryServiceEnhanced.getRecentMovements(limit);
    
    res.json({
      success: true,
      data: movements,
      count: movements.length,
      limit,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in GET /movements:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo movimientos de inventario',
      details: error.message
    });
  }
});

// Generar reporte avanzado de inventario
router.get('/reports/advanced', async (req, res) => {
  try {
    const report = await InventoryServiceEnhanced.generateAdvancedReport();
    
    res.json({
      success: true,
      data: report,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /reports/advanced:', error);
    res.status(500).json({
      success: false,
      error: 'Error generando reporte avanzado',
      details: error.message
    });
  }
});

// Endpoint para exportar datos (placeholder)
router.get('/export/:format', async (req, res) => {
  try {
    const format = req.params.format;
    
    if (!['csv', 'excel', 'pdf'].includes(format)) {
      return res.status(400).json({
        success: false,
        error: 'Formato no soportado. Use: csv, excel, pdf'
      });
    }
    
    // Por ahora retornamos JSON, se puede implementar exportación real después
    const inventory = await InventoryServiceEnhanced.getAllWithAlerts();
    
    res.json({
      success: true,
      data: inventory,
      format,
      message: `Datos preparados para exportación en formato ${format}`,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in /export/:format:', error);
    res.status(500).json({
      success: false,
      error: 'Error exportando datos',
      details: error.message
    });
  }
});

module.exports = router;