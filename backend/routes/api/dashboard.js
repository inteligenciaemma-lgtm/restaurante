// backend/routes/api/dashboard.js
const express = require('express');
const router = express.Router();
const DashboardService = require('../../services/enhanced/dashboardService');

router.get('/stats', async (req, res) => {
  try {
    const stats = await DashboardService.getDashboardStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/charts', async (req, res) => {
  try {
    const charts = await DashboardService.getChartsData();
    res.json(charts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;