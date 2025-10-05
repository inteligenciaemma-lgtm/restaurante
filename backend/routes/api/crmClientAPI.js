// backend/routes/api/crmClientAPI.js
const express = require('express');
const router = express.Router();
const db = require('../../config/database');

// CRM API endpoints that match the frontend structure
// All routes are prefixed with /api/crm/:clientId

// GET /api/crm/:clientId/dashboard
router.get('/:clientId/dashboard', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    // Get customer stats from the CRM data or create mock data for now
    const customerStats = {
      total_customers: 15,
      active_customers: 12,
      inactive_customers: 3,
      avg_customer_value: 85000,
      total_points_issued: 1250,
    };
    
    const campaignStats = {
      sent_campaigns: 8,
      active_campaigns: 3,
      success_rate: 65
    };
    
    // Mock recent activity based on orders
    const recentActivity = [
      {
        customer_name: "María González",
        order_number: "ORD-001",
        total_amount: 45000,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() // 2 hours ago
      },
      {
        customer_name: "Carlos Rodríguez", 
        order_number: "ORD-002",
        total_amount: 32000,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString() // 5 hours ago
      },
      {
        customer_name: "Ana García",
        order_number: "ORD-003", 
        total_amount: 28000,
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString() // 8 hours ago
      }
    ];
    
    res.json({
      success: true,
      data: {
        stats: customerStats,
        campaignStats,
        recentActivity
      }
    });
  } catch (error) {
    console.error('Error loading CRM dashboard:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/crm/:clientId/customers
router.get('/:clientId/customers', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { limit = 20, offset = 0, search } = req.query;
    
    // Get customers from restaurant.customers table
    let customersQuery = `
      SELECT 
        c.id,
        c.name,
        c.email,
        c.phone,
        c.birth_date,
        c.loyalty_points,
        c.total_spent,
        c.total_visits,
        CASE WHEN c.is_active THEN 'active' ELSE 'inactive' END as status,
        c.created_at
      FROM restaurant.customers c
      WHERE c.client_id = $1
    `;
    
    const queryParams = [clientId];
    
    if (search) {
      customersQuery += ` AND (c.name ILIKE $${queryParams.length + 1} OR c.email ILIKE $${queryParams.length + 1})`;
      queryParams.push(`%${search}%`);
    }
    
    customersQuery += ` ORDER BY c.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
    queryParams.push(limit, offset);
    
    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM restaurant.customers c
      WHERE c.client_id = $1
    `;
    const countParams = [clientId];
    
    if (search) {
      countQuery += ` AND (c.name ILIKE $2 OR c.email ILIKE $2)`;
      countParams.push(`%${search}%`);
    }
    
    const [customers, countResult] = await Promise.all([
      db.query(customersQuery, queryParams),
      db.query(countQuery, countParams)
    ]);
    
    res.json({
      success: true,
      data: {
        customers: customers.rows,
        total: parseInt(countResult.rows[0].total)
      }
    });
  } catch (error) {
    console.error('Error loading customers:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/crm/:clientId/customers/:customerId
router.get('/:clientId/customers/:customerId', async (req, res) => {
  try {
    const { clientId, customerId } = req.params;
    
    const customerQuery = `
      SELECT 
        c.*,
        COUNT(o.id) as total_orders,
        COALESCE(AVG(o.total_amount), 0) as avg_order_value,
        MAX(o.created_at) as last_order_date,
        SUM(o.total_amount) as actual_total_spent
      FROM restaurant.customers c
      LEFT JOIN restaurant.orders o ON c.id = o.customer_id AND o.client_id = c.client_id
      WHERE c.client_id = $1 AND c.id = $2
      GROUP BY c.id
    `;
    
    const customer = await db.query(customerQuery, [clientId, customerId]);
    
    if (customer.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found'
      });
    }
    
    // Get recent orders
    const recentOrdersQuery = `
      SELECT 
        o.id,
        o.order_number,
        o.total_amount,
        o.created_at
      FROM restaurant.orders o
      WHERE o.client_id = $1 AND o.customer_id = $2
      ORDER BY o.created_at DESC
      LIMIT 10
    `;
    
    const recentOrders = await db.query(recentOrdersQuery, [clientId, customerId]);
    
    // Get favorite products
    const favoriteProductsQuery = `
      SELECT 
        p.name,
        p.emoji,
        COUNT(oi.id) as times_ordered,
        SUM(oi.total_price) as total_spent_on_product
      FROM restaurant.order_items oi
      JOIN restaurant.orders o ON oi.order_id = o.id
      JOIN restaurant.products p ON oi.product_id = p.id
      WHERE o.client_id = $1 AND o.customer_id = $2
      GROUP BY p.id, p.name, p.emoji
      ORDER BY times_ordered DESC
      LIMIT 5
    `;
    
    const favoriteProducts = await db.query(favoriteProductsQuery, [clientId, customerId]);
    
    const customerData = {
      ...customer.rows[0],
      recent_orders: recentOrders.rows,
      favorite_products: favoriteProducts.rows
    };
    
    res.json({
      success: true,
      data: customerData
    });
  } catch (error) {
    console.error('Error loading customer details:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/crm/:clientId/customers
router.post('/:clientId/customers', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { name, email, phone, birth_date } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Name is required'
      });
    }
    
    const createCustomerQuery = `
      INSERT INTO restaurant.customers (
        client_id, name, email, phone, birth_date, loyalty_points, total_spent, total_visits, is_active
      ) VALUES ($1, $2, $3, $4, $5, 0, 0, 0, true)
      RETURNING *
    `;
    
    const newCustomer = await db.query(createCustomerQuery, [
      clientId, name, email, phone, birth_date
    ]);
    
    res.status(201).json({
      success: true,
      data: newCustomer.rows[0],
      message: 'Customer created successfully'
    });
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// PUT /api/crm/:clientId/customers/:customerId
router.put('/:clientId/customers/:customerId', async (req, res) => {
  try {
    const { clientId, customerId } = req.params;
    const { name, email, phone, birth_date } = req.body;
    
    const updateCustomerQuery = `
      UPDATE restaurant.customers 
      SET name = $3, email = $4, phone = $5, birth_date = $6, updated_at = NOW()
      WHERE client_id = $1 AND id = $2
      RETURNING *
    `;
    
    const updatedCustomer = await db.query(updateCustomerQuery, [
      clientId, customerId, name, email, phone, birth_date
    ]);
    
    if (updatedCustomer.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found'
      });
    }
    
    res.json({
      success: true,
      data: updatedCustomer.rows[0],
      message: 'Customer updated successfully'
    });
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// DELETE /api/crm/:clientId/customers/:customerId
router.delete('/:clientId/customers/:customerId', async (req, res) => {
  try {
    const { clientId, customerId } = req.params;
    
    const deleteCustomerQuery = `
      UPDATE restaurant.customers 
      SET is_active = false, updated_at = NOW()
      WHERE client_id = $1 AND id = $2
      RETURNING *
    `;
    
    const deletedCustomer = await db.query(deleteCustomerQuery, [clientId, customerId]);
    
    if (deletedCustomer.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Customer deactivated successfully'
    });
  } catch (error) {
    console.error('Error deleting customer:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/crm/:clientId/loyalty/stats
router.get('/:clientId/loyalty/stats', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const statsQuery = `
      SELECT 
        COUNT(*) as customers_with_points,
        AVG(loyalty_points) as avg_points_per_customer
      FROM restaurant.customers
      WHERE client_id = $1 AND loyalty_points > 0
    `;
    
    const topCustomersQuery = `
      SELECT 
        id, name, email, loyalty_points, total_spent, total_visits
      FROM restaurant.customers
      WHERE client_id = $1
      ORDER BY total_spent DESC
      LIMIT 10
    `;
    
    const [stats, topCustomers] = await Promise.all([
      db.query(statsQuery, [clientId]),
      db.query(topCustomersQuery, [clientId])
    ]);
    
    res.json({
      success: true,
      data: {
        stats: stats.rows[0],
        topCustomers: topCustomers.rows
      }
    });
  } catch (error) {
    console.error('Error loading loyalty stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/crm/:clientId/customers/:customerId/points
router.post('/:clientId/customers/:customerId/points', async (req, res) => {
  try {
    const { clientId, customerId } = req.params;
    const { points, reason } = req.body;
    
    const updatePointsQuery = `
      UPDATE restaurant.customers 
      SET loyalty_points = loyalty_points + $3, updated_at = NOW()
      WHERE client_id = $1 AND id = $2
      RETURNING *
    `;
    
    const updatedCustomer = await db.query(updatePointsQuery, [clientId, customerId, points]);
    
    if (updatedCustomer.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found'
      });
    }
    
    res.json({
      success: true,
      data: updatedCustomer.rows[0],
      message: `${points > 0 ? 'Added' : 'Removed'} ${Math.abs(points)} points successfully`
    });
  } catch (error) {
    console.error('Error managing points:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/crm/:clientId/campaigns
router.get('/:clientId/campaigns', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { status } = req.query;
    
    // Get campaigns from reengagement_campaigns table
    let campaignQuery = `
      SELECT 
        rc.*,
        c.name as customer_name,
        c.email as customer_email,
        c.phone as customer_phone,
        c.total_spent as customer_total_spent
      FROM restaurant.reengagement_campaigns rc
      JOIN restaurant.customers c ON rc.customer_id = c.id
      WHERE rc.client_id = $1
    `;
    
    const queryParams = [clientId];
    
    if (status && status !== 'all') {
      if (status === 'sent') {
        campaignQuery += ` AND rc.is_sent = true`;
      } else if (status === 'pending') {
        campaignQuery += ` AND rc.is_sent = false`;
      }
    }
    
    campaignQuery += ` ORDER BY rc.created_at DESC`;
    
    const campaigns = await db.query(campaignQuery, queryParams);
    
    res.json({
      success: true,
      data: campaigns.rows
    });
  } catch (error) {
    console.error('Error loading campaigns:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/crm/:clientId/campaigns/generate
router.post('/:clientId/campaigns/generate', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    // Delete existing unsent campaigns
    await db.query(`
      DELETE FROM restaurant.reengagement_campaigns 
      WHERE client_id = $1 AND is_sent = false
    `, [clientId]);
    
    // Find inactive customers (no orders in last 30 days)
    const inactiveCustomersQuery = `
      SELECT 
        c.id,
        c.name,
        c.email,
        c.phone,
        c.total_spent,
        COALESCE(MAX(o.created_at), c.created_at) as last_activity,
        EXTRACT(days FROM (NOW() - COALESCE(MAX(o.created_at), c.created_at))) as days_since_last_visit
      FROM restaurant.customers c
      LEFT JOIN restaurant.orders o ON c.id = o.customer_id AND o.client_id = c.client_id
      WHERE c.client_id = $1 AND c.is_active = true
      GROUP BY c.id, c.name, c.email, c.phone, c.total_spent, c.created_at
      HAVING EXTRACT(days FROM (NOW() - COALESCE(MAX(o.created_at), c.created_at))) > 7
      ORDER BY days_since_last_visit DESC
      LIMIT 20
    `;
    
    const inactiveCustomers = await db.query(inactiveCustomersQuery, [clientId]);
    
    // Generate campaigns for each inactive customer
    const campaignInserts = inactiveCustomers.rows.map(customer => {
      const discountPercent = customer.total_spent > 100000 ? 20 : 15;
      const campaignType = customer.days_since_last_visit > 30 ? 'winback' : 'retention';
      
      return db.query(`
        INSERT INTO restaurant.reengagement_campaigns (
          client_id, customer_id, campaign_type, message, discount_percent, 
          days_since_last_visit, is_sent, is_redeemed, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, false, false, NOW())
      `, [
        clientId,
        customer.id,
        campaignType,
        `¡Te extrañamos! Regresa y obtén ${discountPercent}% de descuento en tu próxima orden.`,
        discountPercent,
        Math.floor(customer.days_since_last_visit)
      ]);
    });
    
    await Promise.all(campaignInserts);
    
    res.json({
      success: true,
      message: `Generated ${inactiveCustomers.rows.length} new campaigns`
    });
  } catch (error) {
    console.error('Error generating campaigns:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// PUT /api/crm/:clientId/campaigns/:campaignId/send
router.put('/:clientId/campaigns/:campaignId/send', async (req, res) => {
  try {
    const { clientId, campaignId } = req.params;
    
    const updateCampaignQuery = `
      UPDATE restaurant.reengagement_campaigns 
      SET is_sent = true, sent_at = NOW()
      WHERE client_id = $1 AND id = $2
      RETURNING *
    `;
    
    const updatedCampaign = await db.query(updateCampaignQuery, [clientId, campaignId]);
    
    if (updatedCampaign.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Campaign not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Campaign marked as sent'
    });
  } catch (error) {
    console.error('Error sending campaign:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;