// Test rápido del sistema de emails
const nodemailer = require('nodemailer');

const testEmail = async () => {
    console.log('🧪 Probando envío de email...');
    
    try {
        const transporter = nodemailer.createTransport({
            host: 'smtp.zoho.com',
            port: 587,
            secure: false,
            auth: {
                user: 'contacto@agentesia.cloud',
                pass: 'Emma#9396'
            }
        });
        
        const info = await transporter.sendMail({
            from: '"GastroPyme Test" <contacto@agentesia.cloud>',
            to: 'jelozanof@gmail.com',
            subject: '🧪 Test Email - Sistema MultiTenant',
            html: `
                <h2>¡Test de Email Exitoso!</h2>
                <p>Si recibes este email, el sistema de correos está funcionando correctamente.</p>
                <p><strong>Fecha:</strong> ${new Date().toLocaleString()}</p>
                <hr>
                <p><small>Test automático del sistema GastroPyme MultiTenant</small></p>
            `
        });
        
        console.log('✅ Email enviado exitosamente!');
        console.log('📧 Message ID:', info.messageId);
        console.log('📬 Preview URL:', nodemailer.getTestMessageUrl(info));
        
    } catch (error) {
        console.error('❌ Error enviando email:', error);
    }
};

testEmail();