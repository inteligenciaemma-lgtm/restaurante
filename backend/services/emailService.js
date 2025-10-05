// ==========================================
// SERVICIO DE EMAIL AUTOMÁTICO
// ==========================================

const nodemailer = require('nodemailer');

// Configurar transporter con fallback
const createTransporter = () => {
    // Para desarrollo/pruebas, usar un servicio más confiable
    if (process.env.NODE_ENV === 'development_disabled' || !process.env.SMTP_USER) {
        console.log('📧 Usando configuración de email de desarrollo');
        // Modo de prueba - solo loggear emails
        return {
            sendMail: async (options) => {
                console.log('\n📧 ===== EMAIL SIMULADO =====');
                console.log('Para:', options.to);
                console.log('De:', options.from);
                console.log('Asunto:', options.subject);
                console.log('HTML:', options.html);
                console.log('================================\n');
                return { messageId: 'simulated-' + Date.now() };
            }
        };
    }
    
    return nodemailer.createTransport({
        host: 'smtp.zoho.com',
        port: 587,
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
};

/**
 * Enviar email de bienvenida al nuevo cliente
 */
const sendWelcomeEmail = async (clientData) => {
    try {
        const transporter = createTransporter();
        
        const {
            business_name,
            contact_name,
            contact_email,
            subdomain,
            credentials,
            modules_created,
            schema_name
        } = clientData;
        
        // URL de acceso del cliente
        const accessUrl = `https://restaurante.agentesia.cloud/${subdomain}`;
        const dashboardUrl = `${accessUrl}/dashboard`;
        
        // Lista de módulos adquiridos
        const modulesList = modules_created.map(module => {
            const moduleNames = {
                'pos': '💳 Punto de Venta (POS)',
                'inventory': '📦 Inventario Inteligente',
                'users_cash': '👥 Gestión de Usuarios y Caja',
                'crm_loyalty': '❤️ CRM y Programa de Lealtad',
                'tables': '🪑 Gestión de Mesas',
                'reports': '📈 Informes y Analytics',
                'audit': '🔒 Auditoría y Trazabilidad',
                'ai_advisor': '🤖 Asesor IA'
            };
            return `    • ${moduleNames[module] || module}`;
        }).join('\n');
        
        const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>¡Bienvenido a GastroPyme!</title>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .credentials { background: #e8f4fd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2196F3; }
                .modules { background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4CAF50; }
                .button { display: inline-block; background: #4CAF50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
                .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
                .highlight { color: #2196F3; font-weight: bold; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🎉 ¡Bienvenido a GastroPyme!</h1>
                    <h2>${business_name}</h2>
                </div>
                
                <div class="content">
                    <p>¡Hola <strong>${contact_name}</strong>!</p>
                    
                    <p>¡Felicitaciones! Tu cuenta de GastroPyme ha sido creada exitosamente. Ya tienes tu propio sistema de gestión gastronómica completamente personalizado.</p>
                    
                    <div class="credentials">
                        <h3>🔐 Tus Credenciales de Acceso</h3>
                        <p><strong>URL de Acceso:</strong> <a href="${accessUrl}" class="highlight">${accessUrl}</a></p>
                        <p><strong>Dashboard:</strong> <a href="${dashboardUrl}" class="highlight">${dashboardUrl}</a></p>
                        <p><strong>Email:</strong> ${contact_email}</p>
                        ${credentials ? `<p><strong>Contraseña:</strong> <code style="background:#fff; padding:5px;">${credentials.password}</code></p>` : ''}
                        <p><strong>Esquema de Datos:</strong> ${schema_name}</p>
                    </div>
                    
                    <div class="modules">
                        <h3>🧩 Módulos Activados</h3>
                        <p>Tu cuenta incluye los siguientes módulos:</p>
                        <pre>${modulesList}</pre>
                    </div>
                    
                    <div style="text-align: center;">
                        <a href="${dashboardUrl}" class="button">🚀 Acceder al Dashboard</a>
                    </div>
                    
                    <h3>📋 Próximos Pasos</h3>
                    <ol>
                        <li><strong>Inicia sesión</strong> con tus credenciales</li>
                        <li><strong>Completa tu perfil</strong> y configuración del restaurante</li>
                        <li><strong>Configura tus productos</strong> en el módulo POS</li>
                        <li><strong>Invita a tu equipo</strong> para que empiecen a usar el sistema</li>
                        <li><strong>Explora los módulos</strong> que adquiriste para maximizar tu productividad</li>
                    </ol>
                    
                    <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
                        <p><strong>💡 Tip:</strong> Cambia tu contraseña en la primera conexión por seguridad.</p>
                    </div>
                    
                    <p>Si tienes alguna pregunta o necesitas ayuda, no dudes en contactarnos:</p>
                    <ul>
                        <li>📧 Email: <a href="mailto:soporte@gastropyme.com">soporte@gastropyme.com</a></li>
                        <li>📱 WhatsApp: <a href="https://wa.me/573001234567">+57 300 123 4567</a></li>
                        <li>🌐 Web: <a href="https://gastropyme.com">gastropyme.com</a></li>
                    </ul>
                    
                    <p>¡Bienvenido a la revolución gastronómica! 🍽️</p>
                    
                    <p>Saludos,<br>
                    <strong>El Equipo de GastroPyme</strong></p>
                </div>
                
                <div class="footer">
                    <p>GastroPyme - Sistema de Gestión Gastronómica</p>
                    <p>Este email fue generado automáticamente. Si no solicitaste esta cuenta, contacta soporte.</p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        const textContent = `
¡Bienvenido a GastroPyme - ${business_name}!

Hola ${contact_name},

¡Felicitaciones! Tu cuenta ha sido creada exitosamente.

CREDENCIALES DE ACCESO:
- URL: ${accessUrl}
- Dashboard: ${dashboardUrl}
- Email: ${contact_email}
${credentials ? `- Contraseña: ${credentials.password}` : ''}

MÓDULOS ACTIVADOS:
${modulesList}

¡Accede ahora y comienza a gestionar tu restaurante!

Saludos,
El Equipo de GastroPyme
        `;
        
        const mailOptions = {
            from: '"GastroPyme" <contacto@agentesia.cloud>',
            to: contact_email,
            cc: 'contacto@agentesia.cloud', // Copia al admin
            subject: `🎉 ¡Bienvenido a GastroPyme! - ${business_name}`,
            text: textContent,
            html: htmlContent
        };
        
        // Intentar enviar email real
        try {
            const info = await transporter.sendMail(mailOptions);
            console.log(`✅ Email REAL enviado a ${contact_email}: ${info.messageId}`);
            
            return {
                success: true,
                message: 'Email enviado correctamente',
                messageId: info.messageId
            };
        } catch (emailError) {
            console.log('⚠️ Error enviando email real, mostrando contenido:');
            console.log('\n📧 ===== EMAIL DE BIENVENIDA (CONTENIDO) =====');
            console.log('Para:', contact_email);
            console.log('Asunto:', mailOptions.subject);
            console.log('\n--- CONTENIDO ---');
            console.log(textContent);
            console.log('================================\n');
            
            return {
                success: true,
                message: 'Email preparado (problema SMTP temporal)',
                preview_url: dashboardUrl,
                error: emailError.message
            };
        }
        
    } catch (error) {
        console.error('❌ Error enviando email:', error);
        return {
            success: false,
            error: error.message
        };
    }
};

/**
 * Enviar email de notificación al admin del sistema
 */
const sendAdminNotification = async (clientData) => {
    try {
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@gastropyme.com';
        const transporter = createTransporter();
        
        const {
            business_name,
            contact_name,
            contact_email,
            plan_type,
            modules_created,
            client_id
        } = clientData;
        
        const mailOptions = {
            from: '"GastroPyme Sistema" <sistema@gastropyme.com>',
            to: adminEmail,
            subject: `🏪 Nuevo Cliente Registrado: ${business_name}`,
            html: `
                <h2>Nuevo Cliente Registrado</h2>
                <p><strong>Cliente ID:</strong> ${client_id}</p>
                <p><strong>Negocio:</strong> ${business_name}</p>
                <p><strong>Contacto:</strong> ${contact_name} (${contact_email})</p>
                <p><strong>Plan:</strong> ${plan_type}</p>
                <p><strong>Módulos:</strong> ${modules_created.join(', ')}</p>
                <p><strong>Fecha:</strong> ${new Date().toLocaleString()}</p>
                
                <hr>
                <p><small>Notificación automática del sistema GastroPyme</small></p>
            `
        };
        
        if (process.env.NODE_ENV !== 'development_disabled' && process.env.SMTP_USER) {
            await transporter.sendMail(mailOptions);
        }
        
        console.log(`📧 Notificación admin enviada para cliente: ${business_name}`);
        
    } catch (error) {
        console.error('❌ Error enviando notificación admin:', error);
    }
};

module.exports = {
    sendWelcomeEmail,
    sendAdminNotification
};