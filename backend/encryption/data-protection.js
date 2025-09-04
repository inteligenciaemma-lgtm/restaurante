// ================================================
// GASTROPYME DATA PROTECTION - Encriptación Avanzada
// ================================================

const crypto = require('crypto');
const bcrypt = require('bcrypt');

// Configuración de encriptación
const ENCRYPTION_CONFIG = {
    algorithm: 'aes-256-gcm',
    keyLength: 32,
    ivLength: 16,
    tagLength: 16,
    saltRounds: 12
};

// Obtener clave de encriptación desde variables de entorno
const getEncryptionKey = () => {
    const key = process.env.ENCRYPTION_KEY || 'fallback-key-for-development-only-change-in-production';
    return crypto.scryptSync(key, 'gastropyme-salt', ENCRYPTION_CONFIG.keyLength);
};

/**
 * Encripta datos sensibles usando AES-256-GCM
 * @param {string} text - Texto a encriptar
 * @returns {string} - Texto encriptado en formato base64
 */
const encryptSensitiveData = (text) => {
    if (!text || typeof text !== 'string') return null;
    
    try {
        const key = getEncryptionKey();
        const iv = crypto.randomBytes(ENCRYPTION_CONFIG.ivLength);
        
        const cipher = crypto.createCipher(ENCRYPTION_CONFIG.algorithm, key);
        cipher.setAAD(Buffer.from('gastropyme-aad')); // Additional Authenticated Data
        
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        const authTag = cipher.getAuthTag();
        
        // Combinar IV + authTag + encrypted data
        const result = Buffer.concat([
            iv,
            authTag,
            Buffer.from(encrypted, 'hex')
        ]);
        
        return result.toString('base64');
    } catch (error) {
        console.error('Error encriptando datos:', error);
        return null;
    }
};

/**
 * Desencripta datos sensibles
 * @param {string} encryptedData - Datos encriptados en base64
 * @returns {string|null} - Texto desencriptado o null si falla
 */
const decryptSensitiveData = (encryptedData) => {
    if (!encryptedData || typeof encryptedData !== 'string') return null;
    
    try {
        const key = getEncryptionKey();
        const buffer = Buffer.from(encryptedData, 'base64');
        
        // Extraer componentes
        const iv = buffer.slice(0, ENCRYPTION_CONFIG.ivLength);
        const authTag = buffer.slice(ENCRYPTION_CONFIG.ivLength, ENCRYPTION_CONFIG.ivLength + ENCRYPTION_CONFIG.tagLength);
        const encrypted = buffer.slice(ENCRYPTION_CONFIG.ivLength + ENCRYPTION_CONFIG.tagLength);
        
        const decipher = crypto.createDecipher(ENCRYPTION_CONFIG.algorithm, key);
        decipher.setAuthTag(authTag);
        decipher.setAAD(Buffer.from('gastropyme-aad'));
        
        let decrypted = decipher.update(encrypted, null, 'utf8');
        decrypted += decipher.final('utf8');
        
        return decrypted;
    } catch (error) {
        console.error('Error desencriptando datos:', error);
        return null;
    }
};

/**
 * Hash seguro para contraseñas usando bcrypt
 * @param {string} password - Contraseña a hashear
 * @returns {Promise<string>} - Hash de la contraseña
 */
const hashPassword = async (password) => {
    if (!password || typeof password !== 'string') {
        throw new Error('Password debe ser una cadena válida');
    }
    
    return await bcrypt.hash(password, ENCRYPTION_CONFIG.saltRounds);
};

/**
 * Verificar contraseña contra hash
 * @param {string} password - Contraseña en texto plano
 * @param {string} hash - Hash almacenado
 * @returns {Promise<boolean>} - True si coincide
 */
const verifyPassword = async (password, hash) => {
    if (!password || !hash) return false;
    
    try {
        return await bcrypt.compare(password, hash);
    } catch (error) {
        console.error('Error verificando contraseña:', error);
        return false;
    }
};

/**
 * Generar token seguro para sesiones/API keys
 * @param {number} length - Longitud del token (default 32)
 * @returns {string} - Token hexadecimal
 */
const generateSecureToken = (length = 32) => {
    return crypto.randomBytes(length).toString('hex');
};

/**
 * Generar contraseña temporal segura
 * @param {number} length - Longitud de la contraseña
 * @returns {string} - Contraseña temporal
 */
const generateTempPassword = (length = 12) => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*';
    let password = '';
    
    // Asegurar al menos un carácter de cada tipo
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; // minúscula
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]; // mayúscula
    password += '0123456789'[Math.floor(Math.random() * 10)]; // número
    password += '!@#$%&*'[Math.floor(Math.random() * 7)]; // símbolo
    
    // Completar con caracteres aleatorios
    for (let i = password.length; i < length; i++) {
        password += chars[Math.floor(Math.random() * chars.length)];
    }
    
    // Mezclar caracteres
    return password.split('').sort(() => Math.random() - 0.5).join('');
};

/**
 * Hash para datos no sensibles pero que requieren verificación
 * @param {string} data - Datos a hashear
 * @returns {string} - Hash SHA-256
 */
const hashData = (data) => {
    if (!data) return null;
    
    return crypto.createHash('sha256').update(data).digest('hex');
};

/**
 * Generar HMAC para verificar integridad de datos
 * @param {string} data - Datos a firmar
 * @param {string} secret - Clave secreta (opcional, usa clave del sistema)
 * @returns {string} - HMAC en hexadecimal
 */
const generateHMAC = (data, secret = null) => {
    const key = secret || process.env.HMAC_SECRET || 'gastropyme-hmac-secret';
    return crypto.createHmac('sha256', key).update(data).digest('hex');
};

/**
 * Verificar HMAC
 * @param {string} data - Datos originales
 * @param {string} signature - HMAC a verificar
 * @param {string} secret - Clave secreta (opcional)
 * @returns {boolean} - True si es válido
 */
const verifyHMAC = (data, signature, secret = null) => {
    const expectedSignature = generateHMAC(data, secret);
    return crypto.timingSafeEqual(
        Buffer.from(expectedSignature, 'hex'),
        Buffer.from(signature, 'hex')
    );
};

/**
 * Encriptar datos de cliente (emails, teléfonos, etc.)
 * @param {Object} clientData - Datos del cliente
 * @returns {Object} - Datos con campos sensibles encriptados
 */
const encryptClientData = (clientData) => {
    if (!clientData || typeof clientData !== 'object') return clientData;
    
    const sensitiveFields = ['contact_email', 'contact_phone', 'address', 'contact_document'];
    const encrypted = { ...clientData };
    
    sensitiveFields.forEach(field => {
        if (encrypted[field]) {
            encrypted[field] = encryptSensitiveData(encrypted[field]);
        }
    });
    
    return encrypted;
};

/**
 * Desencriptar datos de cliente
 * @param {Object} encryptedData - Datos encriptados
 * @returns {Object} - Datos desencriptados
 */
const decryptClientData = (encryptedData) => {
    if (!encryptedData || typeof encryptedData !== 'object') return encryptedData;
    
    const sensitiveFields = ['contact_email', 'contact_phone', 'address', 'contact_document'];
    const decrypted = { ...encryptedData };
    
    sensitiveFields.forEach(field => {
        if (decrypted[field]) {
            const decryptedValue = decryptSensitiveData(decrypted[field]);
            if (decryptedValue !== null) {
                decrypted[field] = decryptedValue;
            }
        }
    });
    
    return decrypted;
};

/**
 * Función para limpiar logs de información sensible antes de escribir
 * @param {Object} logData - Datos del log
 * @returns {Object} - Datos limpiados
 */
const sanitizeLogData = (logData) => {
    if (!logData || typeof logData !== 'object') return logData;
    
    const sensitiveFields = [
        'password', 'password_hash', 'token', 'secret', 'key',
        'email', 'phone', 'document', 'address', 'credit_card'
    ];
    
    const sanitized = { ...logData };
    
    const sanitizeRecursive = (obj) => {
        Object.keys(obj).forEach(key => {
            const lowerKey = key.toLowerCase();
            if (sensitiveFields.some(field => lowerKey.includes(field))) {
                obj[key] = '[REDACTED]';
            } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                sanitizeRecursive(obj[key]);
            }
        });
    };
    
    sanitizeRecursive(sanitized);
    return sanitized;
};

/**
 * Generar ID único para auditoría
 * @returns {string} - UUID v4
 */
const generateAuditId = () => {
    return crypto.randomUUID();
};

module.exports = {
    // Encriptación de datos sensibles
    encryptSensitiveData,
    decryptSensitiveData,
    
    // Manejo de contraseñas
    hashPassword,
    verifyPassword,
    generateTempPassword,
    
    // Tokens y claves
    generateSecureToken,
    generateAuditId,
    
    // Hash y HMAC
    hashData,
    generateHMAC,
    verifyHMAC,
    
    // Utilidades para clientes
    encryptClientData,
    decryptClientData,
    
    // Limpieza y sanitización
    sanitizeLogData,
    
    // Configuración
    ENCRYPTION_CONFIG
};