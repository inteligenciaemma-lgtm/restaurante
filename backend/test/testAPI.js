// backend/test/testAPI.js
const axios = require('axios');

const BASE_URL = 'http://localhost:3001';

async function testAPIs() {
  try {
    console.log('🧪 Testing Dashboard API...');
    const dashStats = await axios.get(`${BASE_URL}/api/dashboard/stats`);
    console.log('✅ Dashboard Stats:', dashStats.data);
    
    console.log('🧪 Testing Inventory Enhanced API...');
    const inventory = await axios.get(`${BASE_URL}/api/inventory/enhanced`);
    console.log('✅ Inventory Enhanced:', inventory.data.length, 'items');
    
    console.log('🧪 Testing Inventory Alerts API...');
    const alerts = await axios.get(`${BASE_URL}/api/inventory/alerts`);
    console.log('✅ Inventory Alerts:', alerts.data.length, 'alerts');
    
    console.log('🎉 ALL TESTS PASSED!');
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
  }
}

testAPIs();