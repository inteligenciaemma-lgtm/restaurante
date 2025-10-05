// backend/routes/api/inventoryEnhanced.js
const express = require('express');
const router = express.Router();
const InventoryServiceEnhanced = require('../../services/enhanced/inventoryServiceEnhanced');

router.get('/enhanced', async (req, res) => {
  try {
    const inventory = await InventoryServiceEnhanced.getAllWithAlerts();
    res.json(inventory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/alerts', async (req, res) => {
  try {
    const alerts = await InventoryServiceEnhanced.getInventoryAlerts();
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/enhanced', async (req, res) => {
  try {
    const newItem = await InventoryServiceEnhanced.createItem(req.body);
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/enhanced/:id', async (req, res) => {
  try {
    const updatedItem = await InventoryServiceEnhanced.updateItem(req.params.id, req.body);
    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;