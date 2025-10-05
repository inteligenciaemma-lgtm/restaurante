// backend/routes/api/intelligenceAPI.js - Intelligence Predictions API
const express = require('express');
const router = express.Router();
const { query } = require('../../config/database');

// ===================================================================
// INTELLIGENCE PREDICTIONS API - Desarrollador B
// Endpoints para acceder a las predicciones generadas por nightly jobs
// ===================================================================

// GET /api/intelligence/predictions - Vista general de todas las predicciones
router.get('/predictions', async (req, res) => {
  try {
    const clientId = req.query.client_id || '33333333-3333-3333-3333-333333333331';
    
    // Obtener resumen de todas las predicciones
    const [staffing, inventory, insights, strategic, crm] = await Promise.all([
      // Predicciones de personal
      query(`
        SELECT COUNT(*) as total, 
               SUM(suggested_staff_count) as total_staff_needed,
               AVG(confidence_score) as avg_confidence
        FROM restaurant.staffing_suggestions 
        WHERE client_id = $1 AND prediction_date >= CURRENT_DATE
      `, [clientId]),
      
      // Sugerencias de inventario  
      query(`
        SELECT COUNT(*) as total,
               COUNT(CASE WHEN urgency_level = 'critical' THEN 1 END) as critical,
               COUNT(CASE WHEN urgency_level = 'high' THEN 1 END) as high,
               SUM(estimated_cost) as total_cost
        FROM restaurant.purchase_order_suggestions 
        WHERE client_id = $1 AND suggestion_date >= CURRENT_DATE
      `, [clientId]),
      
      // Insights diarios
      query(`
        SELECT COUNT(*) as total,
               COUNT(CASE WHEN is_read = false THEN 1 END) as unread
        FROM restaurant.daily_insights 
        WHERE client_id = $1 AND created_at >= CURRENT_DATE
      `, [clientId]),
      
      // Sugerencias estratégicas
      query(`
        SELECT COUNT(*) as total,
               AVG(priority_level) as avg_priority,
               AVG(expected_roi) as avg_roi
        FROM restaurant.strategic_suggestions 
        WHERE client_id = $1 AND is_implemented = false
      `, [clientId]),
      
      // Auditoría CRM
      query(`
        SELECT COUNT(*) as total,
               COUNT(CASE WHEN action_taken = false THEN 1 END) as pending_actions
        FROM restaurant.crm_audit_suggestions 
        WHERE client_id = $1 AND audit_date >= CURRENT_DATE
      `, [clientId])
    ]);
    
    res.json({
      success: true,
      summary: {
        staffing: {
          predictions: parseInt(staffing.rows[0].total),
          total_staff_needed: parseInt(staffing.rows[0].total_staff_needed || 0),
          confidence: parseFloat(staffing.rows[0].avg_confidence || 0)
        },
        inventory: {
          suggestions: parseInt(inventory.rows[0].total),
          critical_items: parseInt(inventory.rows[0].critical),
          high_priority: parseInt(inventory.rows[0].high),
          estimated_cost: parseFloat(inventory.rows[0].total_cost || 0)
        },
        insights: {
          total: parseInt(insights.rows[0].total),
          unread: parseInt(insights.rows[0].unread || 0)
        },
        strategic: {
          suggestions: parseInt(strategic.rows[0].total),
          avg_priority: parseFloat(strategic.rows[0].avg_priority || 0),
          avg_roi: parseFloat(strategic.rows[0].avg_roi || 0)
        },
        crm: {
          suggestions: parseInt(crm.rows[0].total),
          pending_actions: parseInt(crm.rows[0].pending_actions || 0)
        }
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error fetching intelligence predictions:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo predicciones de inteligencia',
      details: error.message
    });
  }
});

// GET /api/intelligence/staffing - Predicciones de personal detalladas
router.get('/staffing', async (req, res) => {
  try {
    const clientId = req.query.client_id || '33333333-3333-3333-3333-333333333331';
    
    const result = await query(`
      SELECT 
        prediction_date,
        day_of_week,
        hour_range,
        suggested_staff_count,
        predicted_orders,
        predicted_revenue,
        confidence_score,
        recommendation_reason,
        created_at
      FROM restaurant.staffing_suggestions 
      WHERE client_id = $1 
      ORDER BY prediction_date, day_of_week
      LIMIT 20
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        date: row.prediction_date,
        day_name: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][row.day_of_week],
        hour_range: row.hour_range,
        staff_needed: row.suggested_staff_count,
        predicted_orders: row.predicted_orders,
        predicted_revenue: parseFloat(row.predicted_revenue),
        confidence: parseFloat(row.confidence_score),
        reason: JSON.parse(row.recommendation_reason || '{}'),
        generated_at: row.created_at
      })),
      count: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching staffing predictions:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo predicciones de personal'
    });
  }
});

// GET /api/intelligence/inventory - Sugerencias de compra de inventario
router.get('/inventory', async (req, res) => {
  try {
    const clientId = req.query.client_id || '33333333-3333-3333-3333-333333333331';
    
    const result = await query(`
      SELECT 
        pos.*,
        i.name as ingredient_name,
        i.unit
      FROM restaurant.purchase_order_suggestions pos
      JOIN restaurant.ingredients i ON pos.ingredient_id = i.id
      WHERE pos.client_id = $1 
      ORDER BY 
        CASE pos.urgency_level 
          WHEN 'critical' THEN 1 
          WHEN 'high' THEN 2 
          ELSE 3 
        END,
        pos.days_until_stockout
      LIMIT 50
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        ingredient_id: row.ingredient_id,
        ingredient_name: row.ingredient_name,
        unit: row.unit,
        current_stock: parseFloat(row.current_stock),
        minimum_stock: parseFloat(row.minimum_stock),
        suggested_quantity: parseFloat(row.suggested_quantity),
        estimated_cost: parseFloat(row.estimated_cost),
        urgency_level: row.urgency_level,
        days_until_stockout: row.days_until_stockout,
        predicted_consumption_7days: parseFloat(row.predicted_consumption_7days || 0),
        confidence_score: parseFloat(row.confidence_score),
        recommendation_reason: row.recommendation_reason,
        created_at: row.created_at
      })),
      count: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching inventory suggestions:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo sugerencias de inventario'
    });
  }
});

// GET /api/intelligence/insights - Insights diarios
router.get('/insights', async (req, res) => {
  try {
    const clientId = req.query.client_id || '33333333-3333-3333-3333-333333333331';
    
    const result = await query(`
      SELECT *
      FROM restaurant.daily_insights 
      WHERE client_id = $1 
      ORDER BY priority DESC, created_at DESC
      LIMIT 30
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching daily insights:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo insights diarios'
    });
  }
});

// GET /api/intelligence/strategic - Sugerencias estratégicas
router.get('/strategic', async (req, res) => {
  try {
    const clientId = req.query.client_id || '33333333-3333-3333-3333-333333333331';
    
    const result = await query(`
      SELECT *
      FROM restaurant.strategic_suggestions 
      WHERE client_id = $1 AND is_implemented = false
      ORDER BY priority_level DESC, expected_roi DESC
      LIMIT 20
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        id: row.id,
        strategy_type: row.strategy_type,
        title: row.title,
        description: row.description,
        expected_impact: row.expected_impact,
        implementation_effort: row.implementation_effort,
        expected_roi: parseFloat(row.expected_roi || 0),
        timeframe_days: row.timeframe_days,
        priority_level: row.priority_level,
        confidence_level: parseFloat(row.confidence_level || 0),
        risk_assessment: row.risk_assessment,
        created_at: row.created_at
      })),
      count: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching strategic suggestions:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo sugerencias estratégicas'
    });
  }
});

// GET /api/intelligence/crm - Sugerencias de CRM
router.get('/crm', async (req, res) => {
  try {
    const clientId = req.query.client_id || '33333333-3333-3333-3333-333333333331';
    
    const result = await query(`
      SELECT 
        cas.*,
        c.name as customer_name,
        c.email as customer_email
      FROM restaurant.crm_audit_suggestions cas
      LEFT JOIN restaurant.customers c ON cas.customer_id = c.id
      WHERE cas.client_id = $1 AND cas.action_taken = false
      ORDER BY cas.audit_date DESC
      LIMIT 30
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        id: row.id,
        customer_id: row.customer_id,
        customer_name: row.customer_name,
        customer_email: row.customer_email,
        audit_type: row.audit_type,
        suggested_action: row.suggested_action,
        action_description: row.action_description,
        days_since_last_visit: row.days_since_last_visit,
        total_visits: row.total_visits,
        total_spent: parseFloat(row.total_spent || 0),
        campaign_type: row.campaign_type,
        discount_percentage: parseFloat(row.discount_percentage || 0),
        created_at: row.created_at
      })),
      count: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching CRM suggestions:', error);
    res.status(500).json({
      success: false,
      error: 'Error obteniendo sugerencias de CRM'
    });
  }
});

// POST /api/intelligence/strategic/:id/implement - Marcar sugerencia estratégica como implementada
router.post('/strategic/:id/implement', async (req, res) => {
  try {
    const { id } = req.params;
    const { implementation_notes, actual_impact } = req.body;
    
    await query(`
      UPDATE restaurant.strategic_suggestions 
      SET is_implemented = true,
          implemented_at = CURRENT_TIMESTAMP,
          implementation_notes = $1,
          actual_impact_measured = $2
      WHERE id = $3
    `, [implementation_notes, actual_impact, id]);
    
    res.json({
      success: true,
      message: 'Sugerencia marcada como implementada'
    });
    
  } catch (error) {
    console.error('Error implementing strategic suggestion:', error);
    res.status(500).json({
      success: false,
      error: 'Error implementando sugerencia estratégica'
    });
  }
});

// POST /api/intelligence/crm/:id/execute - Marcar acción de CRM como ejecutada
router.post('/crm/:id/execute', async (req, res) => {
  try {
    const { id } = req.params;
    const { result_outcome } = req.body;
    
    await query(`
      UPDATE restaurant.crm_audit_suggestions 
      SET action_taken = true,
          action_taken_at = CURRENT_TIMESTAMP,
          result_measured = true,
          result_outcome = $1
      WHERE id = $2
    `, [result_outcome, id]);
    
    res.json({
      success: true,
      message: 'Acción de CRM marcada como ejecutada'
    });
    
  } catch (error) {
    console.error('Error executing CRM action:', error);
    res.status(500).json({
      success: false,
      error: 'Error ejecutando acción de CRM'
    });
  }
});

module.exports = router;