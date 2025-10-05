// backend/services/auditService.js

/**
 * Lógica de negocio para Auditoría.
 */

/**
 * Registra una acción sensible en el log de auditoría.
 * @param {string} userId - ID del usuario que realiza la acción.
 * @param {string} action - Un código único para la acción (ej. 'USER_DELETE').
 * @param {object} details - Un objeto con detalles relevantes para la auditoría.
 */
function logAction(userId, action, details) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        userId,
        action,
        details,
    };

    // En una implementación real, esto guardaría la entrada en una tabla inmutable.
    console.log('AUDIT LOG:', logEntry);
}

module.exports = {
    logAction,
};
