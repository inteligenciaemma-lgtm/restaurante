// ==========================================
// SUPERADMIN - GESTIÓN DE CLIENTES CON ESQUEMAS DEDICADOS
// ==========================================

const express = require('express');
const bcrypt = require('bcrypt');
const { query } = require('../config/database');
const { sendWelcomeEmail, sendAdminNotification } = require('../services/emailService');
const router = express.Router();

// POST /clients - Crear nuevo cliente restaurante con esquema dedicado
router.post('/clients', async (req, res) => {
  console.log('🚨🚨🚨 JORGE DEBUG - ENDPOINT LLAMADO!!! 🚨🚨🚨');
  console.log('🏪 Creando nuevo cliente con esquema dedicado...');
  console.log('📦 Datos recibidos:', req.body);

  try {
    const {
      business_name,
      business_type,
      subdomain,
      contact_name,
      contact_email,
      contact_phone,
      address,
      city,
      plan_type,
      selected_modules = ['pos', 'caja', 'inventario'],
      primary_color,
      auto_generate_password,
      admin_password,
      trial_days,
      referred_by_partner_code
    } = req.body;

    // Validar datos requeridos
    if (!business_name || !subdomain || !contact_name || !contact_email || !plan_type) {
      return res.status(400).json({
        success: false,
        message: 'Faltan datos requeridos para crear el cliente'
      });
    }

    console.log('🔄 Módulos seleccionados recibidos:', selected_modules);
    
    // Mapear IDs de módulos a códigos (manejando tanto IDs simples como UUIDs)
    let moduleCodes = [];
    if (selected_modules && selected_modules.length > 0) {
      // Si son números simples del frontend MOCK, mapear directamente
      const moduleCodeMapping = {
        '1': 'pos',
        '2': 'inventory', 
        '3': 'users_cash',
        '4': 'reports',
        '5': 'crm_loyalty',
        '6': 'ai_advisor',
        '7': 'tables',
        '8': 'audit'
      };
      
      // Intentar mapear como números simples primero
      const mappedFromNumbers = selected_modules
        .filter(id => moduleCodeMapping[id])
        .map(id => moduleCodeMapping[id]);
      
      if (mappedFromNumbers.length > 0) {
        moduleCodes = mappedFromNumbers;
        console.log('🔄 Códigos mapeados desde números:', moduleCodes);
      } else {
        // Si no son números, intentar como UUIDs
        const moduleMapping = await query(`
          SELECT code FROM platform.available_modules 
          WHERE id = ANY($1) AND is_active = true
        `, [selected_modules]);
        
        moduleCodes = moduleMapping.rows.map(row => row.code);
        console.log('🔄 Códigos mapeados desde UUIDs:', moduleCodes);
      }
    } else {
      // Módulos por defecto si no se especifica
      moduleCodes = ['pos'];
    }

    // Verificar subdominio único
    const subdomainCheck = await query('SELECT id FROM platform.clients WHERE subdomain = $1', [subdomain]);
    if (subdomainCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'El subdominio ya está en uso'
      });
    }

    // Generar contraseña
    let finalPassword = admin_password;
    if (auto_generate_password) {
      finalPassword = Math.random().toString(36).slice(-10) + Math.random().toString(36).slice(-2).toUpperCase() + '!';
    }

    // Buscar socio referidor si se proporciona código
    let referred_by_partner_id = null;
    if (referred_by_partner_code) {
      const partnerResult = await query(
        'SELECT id FROM platform.partners WHERE partner_code = $1 AND status = $2',
        [referred_by_partner_code, 'active']
      );
      
      if (partnerResult.rows.length > 0) {
        referred_by_partner_id = partnerResult.rows[0].id;
        console.log(`✅ Socio referidor encontrado: ${referred_by_partner_code} -> ${referred_by_partner_id}`);
      } else {
        console.warn(`⚠️ Código de socio no encontrado o inactivo: ${referred_by_partner_code}`);
      }
    }

    // Iniciar transacción
    const client = await require('../config/database').getClient();
    await client.query('BEGIN');

    try {
      console.log('🏪 Creando cliente en platform.clients...');
      
      // 1. Crear cliente en tabla principal
      const clientResult = await client.query(`
        INSERT INTO platform.clients (
          business_name, subdomain, contact_name, contact_email, 
          contact_phone, address, city, plan_type, status,
          primary_color, referred_by_partner_id, referral_code,
          referral_date, commission_eligible, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW(), NOW())
        RETURNING id
      `, [
        business_name, subdomain, contact_name, contact_email,
        contact_phone, address, city, plan_type, 'active',
        primary_color || '#4ECDC4', referred_by_partner_id,
        referred_by_partner_code || null,
        referred_by_partner_id ? new Date() : null,
        referred_by_partner_id ? true : false
      ]);

      const clientId = clientResult.rows[0].id;
      console.log(`✅ Cliente creado con ID: ${clientId}`);

      // 2. CREAR ESQUEMA DEDICADO CON FUNCIÓN PARA UUIDs
      console.log(`🛠️ Creando esquema para cliente UUID ${clientId} con módulos: ${moduleCodes.join(', ')}`);
      
      // Crear esquema completo usando la función UUID correcta
      console.log(`🛠️🛠️🛠️ JORGE LOGS - Creando esquema UUID completo para cliente ${clientId} con módulos: ${moduleCodes.join(', ')}`);
      
      const schemaResult = await client.query(
        'SELECT create_client_schema_uuid($1, $2) as result',
        [clientId, moduleCodes]
      );
      
      console.log(`🛠️🛠️🛠️ JORGE LOGS - Schema UUID result:`, schemaResult);
      
      const schemaResponse = schemaResult.rows[0].result;
      console.log('🏗️ Resultado creación esquema completo:', schemaResponse);
      
      let tablesCreated = schemaResponse.tables_created || 0;
      const createdModules = schemaResponse.modules_created || moduleCodes;
      
      const schemaCreation = {
        status: 'success',
        schema_name: `client_${clientId.replace(/-/g, '').substring(0, 8)}`,
        modules_created: createdModules,
        tables_created: tablesCreated,
        message: `Esquema creado con ${createdModules.length} módulos`
      };
      
      console.log('🏗️ Resultado creación esquema:', schemaCreation);

      if (schemaCreation.status === 'error') {
        throw new Error(`Error creando esquema: ${schemaCreation.error_message}`);
      }

      // 3. Crear/actualizar usuario admin en el esquema del cliente
      const hashedPassword = await bcrypt.hash(finalPassword, 10);
      const schemaName = schemaCreation.schema_name;
      
      // Insertar usuario admin completo con todos los campos necesarios
      await client.query(`
        INSERT INTO ${schemaName}.users (email, password_hash, full_name, role, permissions, is_active) 
        VALUES ($1, $2, $3, $4, $5, $6) 
        ON CONFLICT (email) DO UPDATE SET 
          password_hash = $2, 
          full_name = $3, 
          role = $4, 
          permissions = $5, 
          is_active = $6
      `, [contact_email, hashedPassword, contact_name, 'admin', JSON.stringify({"all": ["read", "write", "admin"]}), true]);
      
      console.log(`✅ Usuario admin creado: ${contact_email}`);

      // 4. Configurar datos iniciales del restaurante (crear tabla si no existe)
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${schemaName}.client_settings (
          id SERIAL PRIMARY KEY,
          key VARCHAR(100) UNIQUE NOT NULL,
          value JSONB NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      await client.query(`
        INSERT INTO ${schemaName}.client_settings (key, value) 
        VALUES ($1, $2)
        ON CONFLICT (key) DO UPDATE SET value = $2
      `, ['restaurant_name', JSON.stringify(business_name)]);
      
      await client.query(`
        INSERT INTO ${schemaName}.client_settings (key, value) 
        VALUES ($1, $2)
        ON CONFLICT (key) DO UPDATE SET value = $2
      `, ['active_modules', JSON.stringify(createdModules)]);
      
      console.log(`✅ Configuración inicial creada para ${business_name}`);

      await client.query('COMMIT');
      client.release();

      console.log(`🎉 Cliente ${business_name} creado exitosamente con esquema ${schemaCreation.schema_name}`);

      // Preparar datos para email
      const emailData = {
        client_id: clientId,
        business_name,
        contact_name,
        contact_email,
        subdomain,
        plan_type,
        credentials: auto_generate_password ? {
          email: contact_email,
          password: finalPassword
        } : null,
        modules_created: createdModules,
        tables_created: schemaCreation.tables_created,
        schema_name: schemaCreation.schema_name
      };

      // Enviar emails de forma asíncrona (no bloquear respuesta)
      setTimeout(async () => {
        try {
          console.log('📧 Enviando emails de bienvenida...');
          
          const welcomeResult = await sendWelcomeEmail(emailData);
          if (welcomeResult.success) {
            console.log(`✅ Email de bienvenida enviado a ${contact_email}`);
          } else {
            console.error(`❌ Error enviando email de bienvenida: ${welcomeResult.error}`);
          }
          
          await sendAdminNotification(emailData);
          
        } catch (error) {
          console.error('❌ Error enviando emails:', error);
        }
      }, 1000); // Enviar después de 1 segundo

      res.json({
        success: true,
        message: 'Cliente creado exitosamente con esquema dedicado',
        data: {
          client_id: clientId,
          business_name,
          subdomain,
          contact_email,
          schema_name: schemaCreation.schema_name,
          dashboard_url: `https://restaurante.agentesia.cloud/${subdomain}`,
          credentials: auto_generate_password ? {
            email: contact_email,
            password: finalPassword
          } : null,
          modules_created: createdModules,
          tables_created: schemaCreation.tables_created,
          status: 'active',
          email_status: 'sending' // Indica que se está enviando
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      client.release();
      throw error;
    }

  } catch (error) {
    console.error('❌ Error creando cliente:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al crear cliente',
      error: error.message
    });
  }
});

// GET /clients - Obtener todos los clientes
router.get('/clients', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        c.*,
        COUNT(DISTINCT t.table_name) as tables_count
      FROM platform.clients c
      LEFT JOIN information_schema.tables t ON t.table_schema = 'client_' || c.id::text
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching clients:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener clientes',
      error: error.message
    });
  }
});

module.exports = router;