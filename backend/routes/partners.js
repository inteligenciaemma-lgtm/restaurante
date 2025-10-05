// ==========================================
// PARTNERS API - SISTEMA DE SOCIOS Y COMISIONES
// ==========================================

const express = require('express');
const bcrypt = require('bcrypt');
const { query } = require('../config/database');
const { sendPartnerWelcomeEmail, sendCommissionNotification } = require('../services/emailService');
const router = express.Router();

// ==========================================
// CRUD DE SOCIOS
// ==========================================

// POST /partners - Crear nuevo socio
router.post('/partners', async (req, res) => {
  try {
    const {
      full_name,
      email,
      phone,
      document_type,
      document_number,
      address,
      city,
      department,
      parent_partner_code, // Código del socio que lo refirió
      bank_name,
      bank_account_type,
      bank_account_number,
      bank_account_holder,
      commission_rate_direct,
      commission_rate_level2,
      commission_rate_level3
    } = req.body;

    // Validar datos requeridos
    if (!full_name || !email || !phone || !document_number) {
      return res.status(400).json({
        success: false,
        message: 'Datos requeridos: nombre, email, teléfono, documento'
      });
    }

    // Verificar email único
    const emailCheck = await query('SELECT id FROM platform.partners WHERE email = $1', [email]);
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'El email ya está registrado como socio'
      });
    }

    // Generar código único
    const partnerCodeResult = await query('SELECT generate_partner_code() as code');
    const partner_code = partnerCodeResult.rows[0].code;

    // Buscar socio padre si se proporciona
    let parent_partner_id = null;
    let level = 1;
    let referral_chain = [];

    if (parent_partner_code) {
      const parentCheck = await query(
        'SELECT id, level, referral_chain FROM platform.partners WHERE partner_code = $1 AND status = $2',
        [parent_partner_code, 'active']
      );
      
      if (parentCheck.rows.length > 0) {
        parent_partner_id = parentCheck.rows[0].id;
        level = parentCheck.rows[0].level + 1;
        referral_chain = [...(parentCheck.rows[0].referral_chain || []), parent_partner_id];
      }
    }

    // Insertar nuevo socio
    const result = await query(`
      INSERT INTO platform.partners (
        partner_code, full_name, email, phone, document_type, document_number,
        address, city, department, parent_partner_id, level, referral_chain,
        commission_rate_direct, commission_rate_level2, commission_rate_level3,
        bank_name, bank_account_type, bank_account_number, bank_account_holder,
        status, verification_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
      RETURNING id, partner_code
    `, [
      partner_code, full_name, email, phone, document_type, document_number,
      address, city, department, parent_partner_id, level, referral_chain,
      commission_rate_direct || 15.00,
      commission_rate_level2 || 5.00,
      commission_rate_level3 || 2.00,
      bank_name, bank_account_type, bank_account_number, bank_account_holder,
      'active', 'pending'
    ]);

    console.log(`✅ Socio creado: ${full_name} - Código: ${partner_code}`);

    res.json({
      success: true,
      message: 'Socio creado exitosamente',
      data: {
        id: result.rows[0].id,
        partner_code: result.rows[0].partner_code,
        full_name,
        email,
        level,
        parent_partner_code: parent_partner_code || null
      }
    });

  } catch (error) {
    console.error('Error creando socio:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
});

// GET /partners - Obtener todos los socios con filtros
router.get('/partners', async (req, res) => {
  try {
    const { status, level, parent_code, search } = req.query;
    let whereClause = 'WHERE 1=1';
    let params = [];
    let paramIndex = 1;

    if (status) {
      whereClause += ` AND p.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (level) {
      whereClause += ` AND p.level = $${paramIndex}`;
      params.push(parseInt(level));
      paramIndex++;
    }

    if (parent_code) {
      whereClause += ` AND pp.partner_code = $${paramIndex}`;
      params.push(parent_code);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (p.full_name ILIKE $${paramIndex} OR p.email ILIKE $${paramIndex} OR p.partner_code ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(`
      SELECT 
        p.*,
        pp.full_name as parent_name,
        pp.partner_code as parent_code,
        COUNT(DISTINCT c.id) as total_clients,
        COALESCE(SUM(com.commission_amount), 0) as total_commissions,
        COALESCE(SUM(CASE WHEN com.status = 'pending' THEN com.commission_amount ELSE 0 END), 0) as pending_commissions
      FROM platform.partners p
      LEFT JOIN platform.partners pp ON p.parent_partner_id = pp.id
      LEFT JOIN platform.clients c ON c.referred_by_partner_id = p.id
      LEFT JOIN platform.commissions com ON com.partner_id = p.id
      ${whereClause}
      GROUP BY p.id, pp.full_name, pp.partner_code
      ORDER BY p.created_at DESC
    `, params);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error obteniendo socios:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener socios',
      error: error.message
    });
  }
});

// GET /partners/:id - Obtener socio específico con detalles
router.get('/partners/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const partnerResult = await query(`
      SELECT 
        p.*,
        pp.full_name as parent_name,
        pp.partner_code as parent_code,
        COUNT(DISTINCT c.id) as total_clients,
        COUNT(DISTINCT sp.id) as total_sub_partners
      FROM platform.partners p
      LEFT JOIN platform.partners pp ON p.parent_partner_id = pp.id
      LEFT JOIN platform.clients c ON c.referred_by_partner_id = p.id
      LEFT JOIN platform.partners sp ON sp.parent_partner_id = p.id
      WHERE p.id = $1
      GROUP BY p.id, pp.full_name, pp.partner_code
    `, [id]);

    if (partnerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Socio no encontrado'
      });
    }

    // Obtener comisiones del último mes
    const commissionsResult = await query(`
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        SUM(commission_amount) as total_amount,
        COUNT(*) as total_commissions
      FROM platform.commissions
      WHERE partner_id = $1
      AND created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '6 months')
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month DESC
    `, [id]);

    // Obtener clientes referidos
    const clientsResult = await query(`
      SELECT 
        id, business_name, subdomain, status, 
        created_at, plan_type
      FROM platform.clients
      WHERE referred_by_partner_id = $1
      ORDER BY created_at DESC
      LIMIT 10
    `, [id]);

    res.json({
      success: true,
      data: {
        partner: partnerResult.rows[0],
        commissions_history: commissionsResult.rows,
        recent_clients: clientsResult.rows
      }
    });

  } catch (error) {
    console.error('Error obteniendo detalles del socio:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener detalles del socio',
      error: error.message
    });
  }
});

// PUT /partners/:id - Actualizar socio
router.put('/partners/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      full_name, phone, address, city, department,
      commission_rate_direct, commission_rate_level2, commission_rate_level3,
      bank_name, bank_account_type, bank_account_number, bank_account_holder,
      status, verification_status
    } = req.body;

    const result = await query(`
      UPDATE platform.partners SET
        full_name = COALESCE($1, full_name),
        phone = COALESCE($2, phone),
        address = COALESCE($3, address),
        city = COALESCE($4, city),
        department = COALESCE($5, department),
        commission_rate_direct = COALESCE($6, commission_rate_direct),
        commission_rate_level2 = COALESCE($7, commission_rate_level2),
        commission_rate_level3 = COALESCE($8, commission_rate_level3),
        bank_name = COALESCE($9, bank_name),
        bank_account_type = COALESCE($10, bank_account_type),
        bank_account_number = COALESCE($11, bank_account_number),
        bank_account_holder = COALESCE($12, bank_account_holder),
        status = COALESCE($13, status),
        verification_status = COALESCE($14, verification_status),
        verified_at = CASE WHEN $14 = 'verified' AND verification_status != 'verified' THEN CURRENT_TIMESTAMP ELSE verified_at END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $15
      RETURNING *
    `, [
      full_name, phone, address, city, department,
      commission_rate_direct, commission_rate_level2, commission_rate_level3,
      bank_name, bank_account_type, bank_account_number, bank_account_holder,
      status, verification_status, id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Socio no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Socio actualizado exitosamente',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Error actualizando socio:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar socio',
      error: error.message
    });
  }
});

// ==========================================
// GESTIÓN DE COMISIONES
// ==========================================

// POST /commissions/calculate/:clientId - Calcular comisiones de un cliente
router.post('/commissions/calculate/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { monthly_revenue } = req.body;

    if (!monthly_revenue || monthly_revenue <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere un monto de ingresos mensuales válido'
      });
    }

    const result = await query(
      'SELECT calculate_partner_commissions($1, $2) as result',
      [clientId, monthly_revenue]
    );

    res.json({
      success: true,
      data: result.rows[0].result
    });

  } catch (error) {
    console.error('Error calculando comisiones:', error);
    res.status(500).json({
      success: false,
      message: 'Error al calcular comisiones',
      error: error.message
    });
  }
});

// GET /commissions - Obtener comisiones con filtros
router.get('/commissions', async (req, res) => {
  try {
    const { partner_id, status, period_start, period_end, commission_type } = req.query;
    let whereClause = 'WHERE 1=1';
    let params = [];
    let paramIndex = 1;

    if (partner_id) {
      whereClause += ` AND c.partner_id = $${paramIndex}`;
      params.push(partner_id);
      paramIndex++;
    }

    if (status) {
      whereClause += ` AND c.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (period_start) {
      whereClause += ` AND c.period_start >= $${paramIndex}`;
      params.push(period_start);
      paramIndex++;
    }

    if (period_end) {
      whereClause += ` AND c.period_end <= $${paramIndex}`;
      params.push(period_end);
      paramIndex++;
    }

    if (commission_type) {
      whereClause += ` AND c.commission_type = $${paramIndex}`;
      params.push(commission_type);
      paramIndex++;
    }

    const result = await query(`
      SELECT 
        c.*,
        p.full_name as partner_name,
        p.partner_code,
        cl.business_name,
        cl.subdomain
      FROM platform.commissions c
      JOIN platform.partners p ON c.partner_id = p.id
      JOIN platform.clients cl ON c.client_id = cl.id
      ${whereClause}
      ORDER BY c.created_at DESC
      LIMIT 100
    `, params);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error obteniendo comisiones:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener comisiones',
      error: error.message
    });
  }
});

// PUT /commissions/:id/approve - Aprobar comisión
router.put('/commissions/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { approved_by, notes } = req.body;

    const result = await query(`
      UPDATE platform.commissions SET
        status = 'approved',
        approved_by = $1,
        notes = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3 AND status = 'pending'
      RETURNING *
    `, [approved_by, notes, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Comisión no encontrada o ya procesada'
      });
    }

    res.json({
      success: true,
      message: 'Comisión aprobada exitosamente',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Error aprobando comisión:', error);
    res.status(500).json({
      success: false,
      message: 'Error al aprobar comisión',
      error: error.message
    });
  }
});

// ==========================================
// CÓDIGOS DE DESCUENTO
// ==========================================

// POST /discount-codes - Crear código de descuento para socio
router.post('/discount-codes', async (req, res) => {
  try {
    const {
      partner_id,
      code,
      discount_type,
      discount_value,
      valid_from,
      valid_until,
      max_uses,
      min_plan_value,
      applicable_modules
    } = req.body;

    // Verificar que el código no exista
    const codeCheck = await query(
      'SELECT id FROM platform.partner_discount_codes WHERE code = $1',
      [code]
    );

    if (codeCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'El código de descuento ya existe'
      });
    }

    const result = await query(`
      INSERT INTO platform.partner_discount_codes (
        partner_id, code, discount_type, discount_value, valid_from, valid_until,
        max_uses, min_plan_value, applicable_modules, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
      RETURNING *
    `, [
      partner_id, code, discount_type, discount_value, valid_from, valid_until,
      max_uses, min_plan_value, applicable_modules
    ]);

    res.json({
      success: true,
      message: 'Código de descuento creado exitosamente',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Error creando código de descuento:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear código de descuento',
      error: error.message
    });
  }
});

// ==========================================
// REPORTES Y ESTADÍSTICAS
// ==========================================

// GET /analytics/partners - Analytics de socios
router.get('/analytics/partners', async (req, res) => {
  try {
    // Estadísticas generales
    const stats = await query(`
      SELECT 
        COUNT(*) as total_partners,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_partners,
        COUNT(CASE WHEN verification_status = 'verified' THEN 1 END) as verified_partners,
        COALESCE(SUM(total_commission_earned), 0) as total_commissions_paid,
        COALESCE(AVG(total_clients_referred), 0) as avg_clients_per_partner
      FROM platform.partners
    `);

    // Top socios por comisiones
    const topPartners = await query(`
      SELECT 
        p.full_name,
        p.partner_code,
        p.total_commission_earned,
        p.total_clients_referred
      FROM platform.partners p
      WHERE p.status = 'active'
      ORDER BY p.total_commission_earned DESC
      LIMIT 10
    `);

    // Comisiones por mes
    const monthlyCommissions = await query(`
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        SUM(commission_amount) as total_amount,
        COUNT(*) as total_commissions
      FROM platform.commissions
      WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '6 months')
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month DESC
    `);

    res.json({
      success: true,
      data: {
        stats: stats.rows[0],
        top_partners: topPartners.rows,
        monthly_commissions: monthlyCommissions.rows
      }
    });

  } catch (error) {
    console.error('Error obteniendo analytics de socios:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener analytics',
      error: error.message
    });
  }
});

module.exports = router;