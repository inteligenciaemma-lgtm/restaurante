#!/usr/bin/env node

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Configuración de la base de datos
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://admin:admin@172.24.0.2:5432/restaurante_db',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Función para ejecutar las migraciones
async function runMigrations() {
  console.log('🚀 Iniciando migraciones de base de datos...');
  
  try {
    // Conectar a la base de datos
    const client = await pool.connect();
    console.log('✅ Conexión a PostgreSQL establecida');

    // Crear tabla de migraciones si no existe
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Obtener migraciones ya ejecutadas
    const executedMigrations = await client.query('SELECT filename FROM migrations');
    const executedFiles = executedMigrations.rows.map(row => row.filename);

    // Leer archivos de migración
    const migrationsDir = path.join(__dirname, '..', 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    if (migrationFiles.length === 0) {
      console.log('❌ No se encontraron archivos de migración');
      return;
    }

    // Ejecutar migraciones pendientes
    for (const filename of migrationFiles) {
      if (executedFiles.includes(filename)) {
        console.log(`⏭️  Saltando ${filename} (ya ejecutada)`);
        continue;
      }

      console.log(`📝 Ejecutando ${filename}...`);
      
      const migrationPath = path.join(migrationsDir, filename);
      const sql = fs.readFileSync(migrationPath, 'utf8');
      
      try {
        // Ejecutar la migración en una transacción
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO migrations (filename) VALUES ($1)', [filename]);
        await client.query('COMMIT');
        
        console.log(`✅ ${filename} ejecutada exitosamente`);
      } catch (error) {
        await client.query('ROLLBACK');
        console.error(`❌ Error ejecutando ${filename}:`, error.message);
        throw error;
      }
    }

    client.release();
    console.log('🎉 Todas las migraciones completadas exitosamente');
    
  } catch (error) {
    console.error('💥 Error en las migraciones:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Función para verificar el estado de la base de datos
async function checkDatabaseStatus() {
  console.log('🔍 Verificando estado de la base de datos...');
  
  try {
    const client = await pool.connect();
    
    // Verificar esquemas
    const schemas = await client.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name IN ('platform', 'restaurant', 'system')
      ORDER BY schema_name
    `);
    
    console.log('📊 Esquemas encontrados:', schemas.rows.map(r => r.schema_name));
    
    // Verificar algunas tablas clave
    const tables = await client.query(`
      SELECT schemaname, tablename 
      FROM pg_tables 
      WHERE schemaname IN ('platform', 'restaurant', 'system')
      ORDER BY schemaname, tablename
    `);
    
    console.log('📋 Tablas encontradas:');
    tables.rows.forEach(row => {
      console.log(`   ${row.schemaname}.${row.tablename}`);
    });
    
    // Contar registros en tablas principales
    const counts = await Promise.all([
      client.query('SELECT COUNT(*) FROM platform.super_admins'),
      client.query('SELECT COUNT(*) FROM platform.clients'),
      client.query('SELECT COUNT(*) FROM platform.available_modules'),
      client.query('SELECT COUNT(*) FROM restaurant.products WHERE client_id = $1', ['20000000-0000-0000-0000-000000000001']),
    ]);
    
    console.log('📈 Registros por tabla:');
    console.log(`   Super Admins: ${counts[0].rows[0].count}`);
    console.log(`   Clientes: ${counts[1].rows[0].count}`);
    console.log(`   Módulos Disponibles: ${counts[2].rows[0].count}`);
    console.log(`   Productos Demo: ${counts[3].rows[0].count}`);
    
    client.release();
    
  } catch (error) {
    console.error('❌ Error verificando la base de datos:', error.message);
  } finally {
    await pool.end();
  }
}

// Función para resetear la base de datos (solo para desarrollo)
async function resetDatabase() {
  console.log('⚠️  RESETANDO BASE DE DATOS...');
  
  try {
    const client = await pool.connect();
    
    // Eliminar esquemas en orden
    await client.query('DROP SCHEMA IF EXISTS system CASCADE');
    await client.query('DROP SCHEMA IF EXISTS restaurant CASCADE');
    await client.query('DROP SCHEMA IF EXISTS platform CASCADE');
    await client.query('DROP TABLE IF EXISTS migrations');
    
    console.log('🗑️  Esquemas eliminados');
    
    client.release();
    
    // Ejecutar migraciones nuevamente
    await runMigrations();
    
  } catch (error) {
    console.error('❌ Error reseteando la base de datos:', error.message);
    process.exit(1);
  }
}

// Procesar argumentos de línea de comandos
const command = process.argv[2];

switch (command) {
  case 'migrate':
    runMigrations();
    break;
  case 'status':
    checkDatabaseStatus();
    break;
  case 'reset':
    if (process.env.NODE_ENV === 'production') {
      console.error('❌ No se puede resetear la base de datos en producción');
      process.exit(1);
    }
    resetDatabase();
    break;
  default:
    console.log(`
📚 Uso del script de migraciones:

  npm run db:migrate    - Ejecutar migraciones pendientes
  npm run db:status     - Verificar estado de la base de datos
  npm run db:reset      - Resetear base de datos (solo desarrollo)

Ejemplos:
  node scripts/run-migrations.js migrate
  node scripts/run-migrations.js status
  node scripts/run-migrations.js reset
    `);
}