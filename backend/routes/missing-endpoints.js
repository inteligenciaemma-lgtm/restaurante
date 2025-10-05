
// MISSING ENDPOINTS FIX
const express = require('express');
const { query } = require('../config/database');

const router = express.Router();

// GET /api/inventory
router.get('/inventory', async (req, res) => {
  try {
    const result = await query('SELECT * FROM inventory ORDER BY name');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/tables  
router.get('/tables', async (req, res) => {
  try {
    const result = await query('SELECT * FROM tables ORDER BY number');
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/cash
router.get('/cash', async (req, res) => {
  try {
    const result = await query(`
      SELECT * FROM cash_register 
      WHERE date = CURRENT_DATE 
      ORDER BY created_at DESC 
      LIMIT 1
    `);
    res.json({
      success: true,
      data: result.rows[0] || { current_balance: 0 }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
