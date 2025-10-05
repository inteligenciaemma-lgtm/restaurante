// backend/services/enhanced/backupService.js - Sistema de Backup Automático Enterprise
const fs = require('fs').promises;
const path = require('path');
const { exec, spawn } = require('child_process');
const { promisify } = require('util');
const crypto = require('crypto');
const cron = require('node-cron');
const db = require('../../config/database');
const cache = require('../../utils/cache');
const AuditLogService = require('./auditLogService');

const execAsync = promisify(exec);

class BackupService {
  constructor() {
    this.notificationService = null; // Se configurará desde el servidor principal
    this.backupConfig = {
      baseDir: path.join(__dirname, '../../backups'),
      maxBackups: 30, // Mantener 30 backups máximo
      retentionDays: 90, // Mantener backups por 90 días
      compressionLevel: 9,
      encryptionEnabled: true,
      schedules: {
        daily: '0 2 * * *',     // 2:00 AM diario
        weekly: '0 3 * * 0',    // 3:00 AM dominical
        monthly: '0 4 1 * *'    // 4:00 AM primer día del mes
      }
    };
    
    this.activeBackups = new Map(); // Tracking backups en progreso
    this.stats = {
      totalBackups: 0,
      successfulBackups: 0,
      failedBackups: 0,
      lastBackup: null,
      averageSize: 0
    };
    
    this.initializeBackupSystem();
  }

  // Inicializar sistema de backup
  async initializeBackupSystem() {
    try {
      // Crear directorio base de backups
      await fs.mkdir(this.backupConfig.baseDir, { recursive: true });
      
      // Programar backups automáticos
      this.scheduleAutoBackups();
      
      // Inicializar estadísticas
      await this.loadBackupStats();
      
      console.log('🗄️ Sistema de backup automático inicializado');
    } catch (error) {
      console.error('Error inicializando sistema de backup:', error);
    }
  }

  // Programar backups automáticos
  scheduleAutoBackups() {
    // Backup diario
    cron.schedule(this.backupConfig.schedules.daily, async () => {
      await this.createFullBackup('daily', true);
    });

    // Backup semanal
    cron.schedule(this.backupConfig.schedules.weekly, async () => {
      await this.createFullBackup('weekly', true);
    });

    // Backup mensual
    cron.schedule(this.backupConfig.schedules.monthly, async () => {
      await this.createFullBackup('monthly', true);
    });

    // Cleanup automático cada día a las 5:00 AM
    cron.schedule('0 5 * * *', async () => {
      await this.cleanupOldBackups();
    });

    console.log('📅 Backups automáticos programados');
  }

  // Crear backup completo
  async createFullBackup(type = 'manual', automated = false) {
    const backupId = this.generateBackupId(type);
    const timestamp = new Date().toISOString();
    
    try {
      console.log(`🗄️ Iniciando backup ${type}: ${backupId}`);
      
      // Notificar inicio de backup
      await this.notifyBackupStart(backupId, type, automated);
      
      // Marcar backup como activo
      this.activeBackups.set(backupId, {
        type,
        startTime: Date.now(),
        status: 'in_progress'
      });

      const backupMetadata = {
        id: backupId,
        type,
        timestamp,
        automated,
        status: 'in_progress',
        size: 0,
        checksums: {},
        tables: []
      };

      // Crear directorio específico para este backup
      const backupDir = path.join(this.backupConfig.baseDir, backupId);
      await fs.mkdir(backupDir, { recursive: true });

      // 1. Backup de la base de datos
      const dbBackup = await this.createDatabaseBackup(backupDir, backupId);
      backupMetadata.tables = dbBackup.tables;
      backupMetadata.size += dbBackup.size;
      backupMetadata.checksums.database = dbBackup.checksum;

      // 2. Backup de archivos del sistema
      const filesBackup = await this.createSystemFilesBackup(backupDir);
      backupMetadata.size += filesBackup.size;
      backupMetadata.checksums.files = filesBackup.checksum;

      // 3. Backup de logs
      const logsBackup = await this.createLogsBackup(backupDir);
      backupMetadata.size += logsBackup.size;
      backupMetadata.checksums.logs = logsBackup.checksum;

      // 4. Comprimir backup si está habilitado
      if (this.backupConfig.compressionLevel > 0) {
        const compressed = await this.compressBackup(backupDir, backupId);
        backupMetadata.compressed = true;
        backupMetadata.originalSize = backupMetadata.size;
        backupMetadata.size = compressed.size;
        backupMetadata.compressionRatio = compressed.ratio;
      }

      // 5. Encriptar backup si está habilitado
      if (this.backupConfig.encryptionEnabled) {
        const encrypted = await this.encryptBackup(backupDir, backupId);
        backupMetadata.encrypted = true;
        backupMetadata.encryptionMethod = encrypted.method;
      }

      // 6. Guardar metadata
      backupMetadata.status = 'completed';
      backupMetadata.endTime = new Date().toISOString();
      backupMetadata.duration = Date.now() - this.activeBackups.get(backupId).startTime;
      
      await this.saveBackupMetadata(backupDir, backupMetadata);

      // 7. Actualizar estadísticas
      await this.updateBackupStats(backupMetadata);

      // 8. Registrar en auditoría
      await AuditLogService.logEvent({
        clientId: 'system',
        userId: 'backup_service',
        eventType: 'backup_created',
        level: 'info',
        message: `Backup ${type} completado exitosamente`,
        details: {
          backupId,
          type,
          size: backupMetadata.size,
          duration: backupMetadata.duration,
          tables: backupMetadata.tables.length
        },
        resource: 'backup'
      });

      // Notificar finalización exitosa
      await this.notifyBackupComplete(backupId, backupMetadata);

      // Remover de backups activos
      this.activeBackups.delete(backupId);

      console.log(`✅ Backup completado: ${backupId} (${this.formatBytes(backupMetadata.size)})`);
      return backupMetadata;

    } catch (error) {
      // Marcar como fallido
      this.activeBackups.set(backupId, {
        ...this.activeBackups.get(backupId),
        status: 'failed',
        error: error.message
      });

      this.stats.failedBackups++;

      await AuditLogService.logSystemError(error, {
        context: 'backup_creation',
        backupId,
        type
      });

      // Notificar error
      await this.notifyBackupError(backupId, type, error);

      console.error(`❌ Error en backup ${backupId}:`, error);
      throw error;
    }
  }

  // Crear backup incremental (solo cambios recientes)
  async createIncrementalBackup(clientId = 'all', since = '24 hours') {
    try {
      console.log('🔄 Iniciando backup incremental...');
      
      await this.ensureBackupDirectory();
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupName = `backup_incremental_${clientId}_${timestamp}`;
      const backupPath = path.join(this.backupDir, backupName);
      
      // Crear directorio temporal
      await fs.mkdir(backupPath, { recursive: true });
      
      // Backup de datos modificados recientemente
      const dbBackupPath = await this.createIncrementalDatabaseBackup(backupPath, clientId, since);
      
      // Comprimir
      const compressedPath = await this.compressBackup(backupPath);
      
      // Limpiar temporales
      await this.cleanup(backupPath);
      
      const backupInfo = {
        id: backupName,
        clientId,
        type: 'incremental',
        since,
        path: compressedPath,
        size: await this.getFileSize(compressedPath),
        createdAt: new Date().toISOString(),
        status: 'completed'
      };
      
      await this.saveBackupInfo(backupInfo);
      
      console.log(`✅ Backup incremental creado: ${compressedPath}`);
      return backupInfo;
      
    } catch (error) {
      console.error('❌ Error creando backup incremental:', error);
      throw error;
    }
  }

  // Backup de base de datos
  async createDatabaseBackup(backupDir, backupId) {
    const dbBackupFile = path.join(backupDir, 'database.sql');
    const metadataFile = path.join(backupDir, 'db_metadata.json');
    
    try {
      // Intentar pg_dump primero
      const dbConfig = {
        host: process.env.DATABASE_HOST || '10.0.1.166',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'admin',
        database: process.env.DB_NAME || 'restaurante_db'
      };
      
      const dumpCommand = `pg_dump -h ${dbConfig.host} -p ${dbConfig.port} -U ${dbConfig.user} -d ${dbConfig.database} --no-password --verbose --clean --create > "${dbBackupFile}"`;
      const env = { ...process.env, PGPASSWORD: process.env.DB_PASSWORD || 'admin' };
      
      await execAsync(dumpCommand, { env });
      
      // Obtener estadísticas de las tablas
      const tablesResult = await db.query(`
        SELECT 
          schemaname,
          tablename,
          n_tup_ins as inserts,
          n_tup_upd as updates,
          n_tup_del as deletes,
          pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
        FROM pg_stat_user_tables
        ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
      `);

      const tables = tablesResult.rows;
      
      // Calcular checksum del archivo
      const fileData = await fs.readFile(dbBackupFile);
      const checksum = crypto.createHash('sha256').update(fileData).digest('hex');
      
      // Guardar metadata
      const metadata = {
        tables,
        totalTables: tables.length,
        backupTime: new Date().toISOString(),
        checksum,
        method: 'pg_dump'
      };

      await fs.writeFile(metadataFile, JSON.stringify(metadata, null, 2));

      return {
        tables: tables.map(t => `${t.schemaname}.${t.tablename}`),
        size: fileData.length,
        checksum,
        metadata
      };
      
    } catch (error) {
      console.warn('pg_dump falló, usando backup manual:', error.message);
      // Fallback a backup manual
      return await this.createManualDatabaseBackup(backupDir, backupId);
    }
  }

  // Crear backup manual de base de datos (fallback)
  async createManualDatabaseBackup(backupPath, clientId) {
    try {
      const backupFile = path.join(backupPath, 'database_manual.sql');
      let sqlContent = '-- Manual Database Backup\n-- Generated at: ' + new Date().toISOString() + '\n\n';
      
      // Lista de tablas críticas para backup
      const tables = [
        'platform.clients',
        'platform.super_admins', 
        'platform.available_modules',
        'platform.client_modules',
        'restaurant.orders',
        'restaurant.order_items',
        'restaurant.products',
        'restaurant.categories',
        'restaurant.tables',
        'restaurant.users',
        'inventory'
      ];
      
      for (const table of tables) {
        try {
          const result = await db.query(`SELECT * FROM ${table}`);
          
          sqlContent += `\n-- Data for table: ${table}\n`;
          
          if (result.rows.length > 0) {
            const columns = Object.keys(result.rows[0]);
            
            for (const row of result.rows) {
              const values = columns.map(col => {
                const val = row[col];
                if (val === null) return 'NULL';
                if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
                if (val instanceof Date) return `'${val.toISOString()}'`;
                return val;
              }).join(', ');
              
              sqlContent += `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values});\n`;
            }
          }
        } catch (tableError) {
          console.warn(`Advertencia: No se pudo hacer backup de tabla ${table}:`, tableError.message);
        }
      }
      
      await fs.writeFile(backupFile, sqlContent, 'utf8');
      
      console.log(`📄 Backup manual de BD creado: ${backupFile}`);
      return backupFile;
      
    } catch (error) {
      console.error('Error creando backup manual:', error);
      throw error;
    }
  }

  // Crear backup incremental de base de datos
  async createIncrementalDatabaseBackup(backupPath, clientId, since) {
    try {
      const backupFile = path.join(backupPath, 'incremental.sql');
      let sqlContent = `-- Incremental Database Backup\n-- Since: ${since}\n-- Generated at: ${new Date().toISOString()}\n\n`;
      
      // Tablas con timestamps para backup incremental
      const incrementalTables = [
        { table: 'restaurant.orders', timestampCol: 'created_at' },
        { table: 'restaurant.order_items', timestampCol: 'created_at' },
        { table: 'inventory', timestampCol: 'updated_at' },
        { table: 'restaurant.products', timestampCol: 'updated_at' },
        { table: 'notifications', timestampCol: 'created_at' }
      ];
      
      for (const { table, timestampCol } of incrementalTables) {
        try {
          const query = `
            SELECT * FROM ${table} 
            WHERE ${timestampCol} >= NOW() - INTERVAL '${since}'
            ORDER BY ${timestampCol}
          `;
          
          const result = await db.query(query);
          
          if (result.rows.length > 0) {
            sqlContent += `\n-- Incremental data for table: ${table} (${result.rows.length} records)\n`;
            
            const columns = Object.keys(result.rows[0]);
            
            for (const row of result.rows) {
              const values = columns.map(col => {
                const val = row[col];
                if (val === null) return 'NULL';
                if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
                if (val instanceof Date) return `'${val.toISOString()}'`;
                if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
                return val;
              }).join(', ');
              
              sqlContent += `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values}) ON CONFLICT DO NOTHING;\n`;
            }
          }
        } catch (tableError) {
          console.warn(`Advertencia: No se pudo hacer backup incremental de ${table}:`, tableError.message);
        }
      }
      
      await fs.writeFile(backupFile, sqlContent, 'utf8');
      
      console.log(`📄 Backup incremental de BD creado: ${backupFile}`);
      return backupFile;
      
    } catch (error) {
      console.error('Error creando backup incremental de BD:', error);
      throw error;
    }
  }

  // Backup de archivos del sistema
  async createSystemFilesBackup(backupDir) {
    try {
      const filesDir = path.join(backupDir, 'files');
      await fs.mkdir(filesDir, { recursive: true });
      
      // Archivos críticos para backup
      const criticalFiles = [
        'package.json',
        'package-lock.json',
        '.env',
        'server.js',
        'config/database.js'
      ];
      
      const baseDir = path.join(__dirname, '../..');
      
      for (const file of criticalFiles) {
        try {
          const srcPath = path.join(baseDir, file);
          const destPath = path.join(filesDir, file.replace('/', '_'));
          
          await fs.copyFile(srcPath, destPath);
          console.log(`📁 Archivo copiado: ${file}`);
        } catch (fileError) {
          console.warn(`Advertencia: No se pudo copiar ${file}:`, fileError.message);
        }
      }
      
      // Crear manifiesto de archivos
      const manifest = {
        backupDate: new Date().toISOString(),
        files: criticalFiles,
        version: require('../../package.json').version || '1.0.0'
      };
      
      await fs.writeFile(
        path.join(filesDir, 'manifest.json'), 
        JSON.stringify(manifest, null, 2)
      );
      
      console.log(`📁 Backup de archivos creado: ${filesDir}`);
      return filesDir;
      
    } catch (error) {
      console.error('Error creando backup de archivos:', error);
      throw error;
    }
  }

  // Comprimir backup
  async compressBackup(backupPath) {
    try {
      const compressedPath = `${backupPath}.tar.gz`;
      const command = `tar -czf "${compressedPath}" -C "${path.dirname(backupPath)}" "${path.basename(backupPath)}"`;
      
      await execAsync(command);
      
      console.log(`🗜️ Backup comprimido: ${compressedPath}`);
      return compressedPath;
      
    } catch (error) {
      console.error('Error comprimiendo backup:', error);
      throw error;
    }
  }

  // Restaurar backup
  async restoreBackup(backupId, options = {}) {
    try {
      console.log(`🔄 Iniciando restauración del backup: ${backupId}`);
      
      const backupInfo = await this.getBackupInfo(backupId);
      if (!backupInfo) {
        throw new Error('Backup no encontrado');
      }
      
      // Descomprimir backup
      const extractPath = path.join(this.backupDir, `restore_${Date.now()}`);
      await this.extractBackup(backupInfo.path, extractPath);
      
      // Restaurar base de datos
      if (!options.skipDatabase) {
        await this.restoreDatabase(extractPath);
      }
      
      // Restaurar archivos
      if (!options.skipFiles) {
        await this.restoreFiles(extractPath);
      }
      
      // Limpiar archivos temporales
      await this.cleanup(extractPath);
      
      console.log(`✅ Backup restaurado exitosamente: ${backupId}`);
      return { success: true, backupId, restoredAt: new Date().toISOString() };
      
    } catch (error) {
      console.error('❌ Error restaurando backup:', error);
      throw error;
    }
  }

  // Listar backups disponibles
  async listBackups(clientId = null) {
    try {
      const cacheKey = `backup_list_${clientId || 'all'}`;
      
      return await cache.getOrSet(cacheKey, async () => {
        let query = 'SELECT * FROM backups WHERE 1=1';
        const params = [];
        
        if (clientId) {
          query += ' AND client_id = $1';
          params.push(clientId);
        }
        
        query += ' ORDER BY created_at DESC';
        
        const result = await db.query(query, params);
        
        return result.rows.map(backup => ({
          ...backup,
          sizeFormatted: this.formatFileSize(backup.size),
          ageFormatted: this.formatAge(backup.created_at)
        }));
      }, 300); // Cache por 5 minutos
      
    } catch (error) {
      console.error('Error listando backups:', error);
      throw error;
    }
  }

  // Programar backups automáticos
  startAutomaticBackups() {
    console.log('🕒 Iniciando sistema de backups automáticos');
    
    // Backup completo diario a las 2 AM
    const dailyBackup = require('node-cron');
    dailyBackup.schedule('0 2 * * *', async () => {
      try {
        console.log('🔄 Ejecutando backup automático diario');
        await this.createFullBackup();
      } catch (error) {
        console.error('Error en backup automático diario:', error);
      }
    });
    
    // Backup incremental cada 6 horas
    dailyBackup.schedule('0 */6 * * *', async () => {
      try {
        console.log('🔄 Ejecutando backup automático incremental');
        await this.createIncrementalBackup();
      } catch (error) {
        console.error('Error en backup automático incremental:', error);
      }
    });
    
    console.log('✅ Backups automáticos programados');
  }

  // Métodos auxiliares
  async ensureBackupDirectory() {
    try {
      await fs.access(this.backupDir);
    } catch {
      await fs.mkdir(this.backupDir, { recursive: true });
      console.log(`📁 Directorio de backups creado: ${this.backupDir}`);
    }
  }

  async getFileSize(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  async cleanup(dirPath) {
    try {
      await execAsync(`rm -rf "${dirPath}"`);
      console.log(`🧹 Limpieza completada: ${dirPath}`);
    } catch (error) {
      console.warn('Advertencia en limpieza:', error.message);
    }
  }

  async cleanupOldBackups() {
    try {
      const files = await fs.readdir(this.backupDir);
      const backupFiles = files
        .filter(file => file.startsWith('backup_') && file.endsWith('.tar.gz'))
        .sort()
        .reverse();
      
      if (backupFiles.length > this.maxBackups) {
        const filesToDelete = backupFiles.slice(this.maxBackups);
        
        for (const file of filesToDelete) {
          const filePath = path.join(this.backupDir, file);
          await fs.unlink(filePath);
          console.log(`🗑️ Backup antiguo eliminado: ${file}`);
        }
      }
    } catch (error) {
      console.error('Error limpiando backups antiguos:', error);
    }
  }

  async saveBackupInfo(backupInfo) {
    try {
      await db.query(`
        INSERT INTO backups (id, client_id, type, path, size, created_at, status, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          size = EXCLUDED.size
      `, [
        backupInfo.id,
        backupInfo.clientId,
        backupInfo.type,
        backupInfo.path,
        backupInfo.size,
        backupInfo.createdAt,
        backupInfo.status,
        JSON.stringify({ since: backupInfo.since })
      ]);
    } catch (error) {
      console.warn('Advertencia guardando info de backup:', error.message);
    }
  }

  async getBackupInfo(backupId) {
    try {
      const result = await db.query('SELECT * FROM backups WHERE id = $1', [backupId]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error obteniendo info de backup:', error);
      return null;
    }
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatAge(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `${diffDays} días`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} semanas`;
    return `${Math.floor(diffDays / 30)} meses`;
  }

  // =====================================================
  // WEBSOCKET NOTIFICATION METHODS
  // =====================================================

  // Configurar servicio de notificaciones
  setNotificationService(notificationService) {
    this.notificationService = notificationService;
    console.log('🔗 NotificationService configurado en BackupService');
  }

  // Notificar inicio de backup
  async notifyBackupStart(backupId, type, automated = false) {
    try {
      if (!this.notificationService) return;

      const notification = {
        type: 'backup_started',
        title: '🗄️ Backup Iniciado',
        message: `Backup ${type} iniciado: ${backupId}`,
        level: 'info',
        data: {
          backupId,
          type,
          automated,
          startTime: new Date().toISOString()
        },
        duration: automated ? 3000 : 5000 // Menos duración para backups automáticos
      };

      if (automated) {
        // Para backups automáticos, solo notificar a dashboards
        await this.notificationService.broadcastToClients('dashboard', notification);
      } else {
        // Para backups manuales, notificar a todos
        await this.notificationService.broadcastNotification(notification);
      }

      console.log(`📡 Notificación de inicio de backup enviada: ${backupId}`);
    } catch (error) {
      console.error('❌ Error notificando inicio de backup:', error);
    }
  }

  // Notificar finalización exitosa de backup
  async notifyBackupComplete(backupId, metadata) {
    try {
      if (!this.notificationService) return;

      const notification = {
        type: 'backup_completed',
        title: '✅ Backup Completado',
        message: `Backup ${metadata.type} completado exitosamente`,
        level: 'success',
        data: {
          backupId: metadata.id,
          type: metadata.type,
          size: this.formatBytes(metadata.size),
          duration: this.formatDuration(metadata.duration),
          tables: metadata.tables?.length || 0,
          compressed: metadata.compressed || false,
          encrypted: metadata.encrypted || false
        },
        actions: [
          { 
            label: 'Ver Detalles', 
            action: 'navigate', 
            target: `/backups?backup=${metadata.id}` 
          },
          {
            label: 'Descargar',
            action: 'download',
            target: `/api/backups/${metadata.id}/download`
          }
        ],
        duration: metadata.automated ? 5000 : 10000
      };

      if (metadata.automated) {
        // Para backups automáticos, solo notificar a dashboards y administradores
        await this.notificationService.broadcastToClients('dashboard', notification);
        await this.notificationService.broadcastToClients('admin', notification);
      } else {
        // Para backups manuales, notificar a todos
        await this.notificationService.broadcastNotification(notification);
      }

      console.log(`📡 Notificación de backup completado enviada: ${backupId}`);
    } catch (error) {
      console.error('❌ Error notificando backup completado:', error);
    }
  }

  // Notificar error en backup
  async notifyBackupError(backupId, type, error) {
    try {
      if (!this.notificationService) return;

      const notification = {
        type: 'backup_error',
        title: '🚨 Error en Backup',
        message: `Falló el backup ${type}: ${error.message}`,
        level: 'error',
        data: {
          backupId,
          type,
          error: error.message,
          timestamp: new Date().toISOString()
        },
        actions: [
          {
            label: 'Ver Logs',
            action: 'navigate',
            target: '/auditoria?filter=backup_error'
          },
          {
            label: 'Reintentar',
            action: 'api_call',
            target: '/api/backups/retry',
            method: 'POST',
            data: { backupId }
          }
        ],
        duration: 15000, // Mantener errores visibles más tiempo
        priority: 'high'
      };

      // Los errores siempre se notifican a todos
      await this.notificationService.broadcastNotification(notification);

      console.log(`📡 Notificación de error de backup enviada: ${backupId}`);
    } catch (notificationError) {
      console.error('❌ Error notificando error de backup:', notificationError);
    }
  }

  // Notificar progreso de backup (para operaciones largas)
  async notifyBackupProgress(backupId, stage, progress) {
    try {
      if (!this.notificationService) return;

      const notification = {
        type: 'backup_progress',
        title: '⏳ Backup en Progreso',
        message: `${stage}: ${progress}% completado`,
        level: 'info',
        data: {
          backupId,
          stage,
          progress,
          timestamp: new Date().toISOString()
        },
        temporary: true, // Notificación temporal que se actualiza
        duration: 2000
      };

      // Solo enviar progreso a dashboards para evitar spam
      await this.notificationService.broadcastToClients('dashboard', notification);

    } catch (error) {
      console.error('❌ Error notificando progreso de backup:', error);
    }
  }

  // Notificar limpieza de backups antiguos
  async notifyBackupCleanup(deletedCount, totalSize) {
    try {
      if (!this.notificationService) return;

      if (deletedCount === 0) return; // No notificar si no se eliminó nada

      const notification = {
        type: 'backup_cleanup',
        title: '🧹 Limpieza de Backups',
        message: `Se eliminaron ${deletedCount} backups antiguos`,
        level: 'info',
        data: {
          deletedCount,
          freedSpace: this.formatBytes(totalSize),
          timestamp: new Date().toISOString()
        },
        duration: 3000
      };

      // Solo notificar limpieza a administradores
      await this.notificationService.broadcastToClients('admin', notification);
      await this.notificationService.broadcastToClients('dashboard', notification);

      console.log(`📡 Notificación de limpieza de backups enviada: ${deletedCount} eliminados`);
    } catch (error) {
      console.error('❌ Error notificando limpieza de backups:', error);
    }
  }

  // Método auxiliar para formatear duración
  formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  // Método para testing - enviar notificación de prueba
  async sendTestBackupNotification() {
    if (!this.notificationService) {
      throw new Error('NotificationService no configurado');
    }

    const testNotification = {
      type: 'backup_test',
      title: '🧪 Test de Backup',
      message: 'Sistema de backup WebSocket funcionando correctamente',
      level: 'info',
      data: {
        test: true,
        timestamp: new Date().toISOString()
      }
    };

    await this.notificationService.broadcastNotification(testNotification);
    console.log('✅ Notificación de prueba de backup enviada');
  }

  // Método faltante para cargar estadísticas
  async loadBackupStats() {
    try {
      // Cargar estadísticas básicas
      this.stats = {
        totalBackups: 0,
        successfulBackups: 0,
        failedBackups: 0,
        lastBackup: null,
        averageSize: 0
      };
      
      console.log('📊 Estadísticas de backup cargadas');
    } catch (error) {
      console.warn('Advertencia cargando estadísticas de backup:', error.message);
    }
  }
}

// Singleton instance
const backupService = new BackupService();

module.exports = backupService;