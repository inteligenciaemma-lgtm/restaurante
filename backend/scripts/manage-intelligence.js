#!/usr/bin/env node

// backend/scripts/manage-intelligence.js
// Script para gestionar y probar el sistema de inteligencia

require('dotenv').config();
const { runJobManually, startNightlyJobs, stopNightlyJobs } = require('../scheduler/nightlyJobs');
const { UpsellService, WaitTimeService, FraudDetectionService, InventoryService } = require('../services/activeIntelligenceService');

const command = process.argv[2];
const param = process.argv[3];

async function main() {
    console.log('🤖 GastroPyme Intelligence Management Tool\n');

    switch (command) {
        case 'test-nightly':
            console.log('🧪 Testing nightly intelligence jobs...\n');
            await testNightlyJobs();
            break;

        case 'test-active':
            console.log('⚡ Testing active intelligence services...\n');
            await testActiveServices();
            break;

        case 'run-job':
            if (!param) {
                console.log('❌ Error: Specify job name');
                console.log('Available jobs: staffing, inventory, reporting, strategic, crm');
                process.exit(1);
            }
            console.log(`🏃 Running job manually: ${param}\n`);
            await runJobManually(param);
            break;

        case 'start-jobs':
            console.log('🚀 Starting all nightly jobs...\n');
            startNightlyJobs();
            console.log('✅ All nightly jobs are now active');
            console.log('ℹ️  Jobs will run automatically at scheduled times');
            break;

        case 'stop-jobs':
            console.log('⏹️ Stopping all nightly jobs...\n');
            stopNightlyJobs();
            break;

        case 'status':
            console.log('📊 Intelligence System Status\n');
            showSystemStatus();
            break;

        default:
            showHelp();
    }
}

async function testNightlyJobs() {
    console.log('Testing each nightly job...\n');

    const jobs = ['crm', 'staffing', 'inventory', 'reporting', 'strategic'];
    
    for (const job of jobs) {
        try {
            console.log(`🧪 Testing ${job} job...`);
            await runJobManually(job);
            console.log(`✅ ${job} job completed successfully\n`);
        } catch (error) {
            console.error(`❌ ${job} job failed:`, error.message, '\n');
        }
    }
}

async function testActiveServices() {
    console.log('Testing active intelligence services...\n');

    try {
        // Test UpsellService
        console.log('🧪 Testing UpsellService...');
        const suggestions = await UpsellService.getSuggestions('demo-client', 'prod-123', ['prod-456']);
        console.log(`✅ UpsellService: Generated ${suggestions.length} suggestions`);

        // Test WaitTimeService  
        console.log('🧪 Testing WaitTimeService...');
        const waitTime = await WaitTimeService.calculateWaitTime('demo-client', 4);
        console.log(`✅ WaitTimeService: Estimated wait time: ${waitTime.estimatedWaitMinutes} minutes`);

        // Test FraudDetectionService
        console.log('🧪 Testing FraudDetectionService...');
        const fraudAnalysis = await FraudDetectionService.analyzeAction(
            'demo-client', 
            'demo-user', 
            'SALE_CANCELLED', 
            { amount: 50000, reason: 'test' }
        );
        console.log(`✅ FraudDetectionService: Risk score: ${fraudAnalysis.riskScore}, Severity: ${fraudAnalysis.severity}`);

        console.log('\n🎉 All active intelligence services are working correctly!');

    } catch (error) {
        console.error('❌ Error testing active services:', error.message);
    }
}

function showSystemStatus() {
    console.log('📈 Inteligencia Nocturna (Scheduled Jobs):');
    console.log('  ├── 01:00 AM → CRM Auditor Job');
    console.log('  ├── 02:00 AM → Staffing Prediction Job');  
    console.log('  ├── 03:00 AM → Inventory Prediction Job');
    console.log('  ├── 04:00 AM → Daily Reporting Job');
    console.log('  └── 05:00 AM → Strategic Advisor Job');
    console.log('');
    
    console.log('⚡ Inteligencia Activa (Real-time Services):');
    console.log('  ├── UpsellService → Sugerencias de venta cruzada');
    console.log('  ├── WaitTimeService → Cálculo de tiempos de espera');
    console.log('  ├── FraudDetectionService → Detección de fraude');
    console.log('  └── InventoryService → Descuento automático de stock');
    console.log('');
    
    console.log('🔧 Endpoints Integrados:');
    console.log('  ├── POST /api/pos/:clientId/orders/:orderId/items (con sugerencias)');
    console.log('  ├── PUT /api/pos/:clientId/orders/:orderId/close (con inventario)');
    console.log('  ├── POST /api/pos/:clientId/orders/:orderId/cancel (con fraude)');
    console.log('  └── GET /api/tables/:clientId/wait-time (tiempo real)');
    console.log('');
    
    console.log('💾 Estado de la Base de Datos:');
    console.log('  ⚠️  Se requiere implementar tablas según DATABASE_REQUIREMENTS.md');
    console.log('  📋 Ver documentación completa en /backend/docs/');
}

function showHelp() {
    console.log('🤖 GastroPyme Intelligence Management Tool');
    console.log('');
    console.log('Usage: node scripts/manage-intelligence.js <command> [options]');
    console.log('');
    console.log('Commands:');
    console.log('  test-nightly     Test all nightly intelligence jobs');
    console.log('  test-active      Test all active intelligence services');
    console.log('  run-job <name>   Run a specific nightly job manually');
    console.log('                   Jobs: staffing, inventory, reporting, strategic, crm');
    console.log('  start-jobs       Start all nightly jobs');
    console.log('  stop-jobs        Stop all nightly jobs');
    console.log('  status           Show intelligence system status');
    console.log('');
    console.log('Examples:');
    console.log('  node scripts/manage-intelligence.js test-nightly');
    console.log('  node scripts/manage-intelligence.js run-job staffing');
    console.log('  node scripts/manage-intelligence.js status');
}

main().catch(console.error);