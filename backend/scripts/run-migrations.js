#!/usr/bin/env node

/**
 * SISTEMA DE MIGRACIONES - GASTROPYME MULTI-TENANT
 */

const fs = require('fs').promises;
const path = require('path');
const { Pool } = require('pg');

class MigrationRunner {
    constructor() {
        this.pool = new Pool({
            user: process.env.DB_USER || 'postgres',
            host: process.env.DB_HOST || 'localhost',
            database: process.env.DB_NAME || 'gastropyme',
            password: process.env.DB_PASSWORD || '',
            port: process.env.DB_PORT || 5432,
        });
        
        this.migrationsDir = path.join(__dirname, '..', 'migrations');
        this.migrationTable = 'schema_migrations';
    }

    async init() {
        try {
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS ${this.migrationTable} (
                    id SERIAL PRIMARY KEY,
                    version VARCHAR(100) UNIQUE NOT NULL,
                    executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    execution_time_ms INTEGER
                )
            `);
            console.log('✅ Sistema de migraciones inicializado');
        } catch (error) {
            console.error('❌ Error inicializando migraciones:', error.message);
            process.exit(1);
        }
    }

    async migrate() {
        console.log('🚀 Ejecutando migraciones...');
        
        try {
            // Ejecutar migración 001
            await this.executeMigration('001_create_platform_schema.sql');
            // Ejecutar migración 002  
            await this.executeMigration('002_create_client_template_schema.sql');
            
            console.log('🎉 Migraciones completadas');
        } catch (error) {
            console.error('❌ Error en migraciones:', error.message);
        }
    }

    async executeMigration(filename) {
        const version = filename.replace('.sql', '');
        
        // Verificar si ya fue ejecutada
        const result = await this.pool.query(
            `SELECT 1 FROM ${this.migrationTable} WHERE version = $1`,
            [version]
        );
        
        if (result.rows.length > 0) {
            console.log(`⏭️  Migración ${version} ya aplicada`);
            return;
        }
        
        console.log(`🔄 Ejecutando: ${version}`);
        const filePath = path.join(this.migrationsDir, filename);
        const content = await fs.readFile(filePath, 'utf8');
        
        const startTime = Date.now();
        await this.pool.query(content);
        const executionTime = Date.now() - startTime;
        
        // Registrar migración
        await this.pool.query(
            `INSERT INTO ${this.migrationTable} (version, execution_time_ms) VALUES ($1, $2)`,
            [version, executionTime]
        );
        
        console.log(`✅ ${version} completada (${executionTime}ms)`);
    }

    async status() {
        console.log('📊 Estado de migraciones:');
        const result = await this.pool.query(
            `SELECT version, executed_at FROM ${this.migrationTable} ORDER BY version`
        );
        
        if (result.rows.length === 0) {
            console.log('⏳ No hay migraciones aplicadas');
        } else {
            result.rows.forEach(row => {
                console.log(`✅ ${row.version} - ${row.executed_at.toISOString()}`);
            });
        }
    }

    async close() {
        await this.pool.end();
    }
}

async function main() {
    const command = process.argv[2] || 'status';
    const runner = new MigrationRunner();
    
    try {
        await runner.init();
        
        switch (command) {
            case 'migrate':
                await runner.migrate();
                break;
            case 'status':
                await runner.status();
                break;
            default:
                console.log('Comandos: migrate | status');
        }
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await runner.close();
    }
}

if (require.main === module) {
    main();
}