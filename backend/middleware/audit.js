/**
 * Middleware de Auditoría
 *
 * Este middleware se puede añadir a rutas específicas para registrar
 * acciones sensibles en un log de auditoría inmutable.
 */

function auditAction(action, details) {
    return (req, res, next) => {
        // La función `next()` pasa el control al siguiente middleware o al manejador de la ruta.
        // La envolvemos para poder ejecutar nuestra lógica de auditoría *después* de que la acción se complete.
        const originalSend = res.send;
        res.send = function (body) {
            // Solo registramos la auditoría si la respuesta fue exitosa (ej. status 2xx)
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const userId = req.user ? req.user.id : 'Sistema'; // Asumimos que hay un usuario autenticado en req.user
                const logEntry = {
                    timestamp: new Date().toISOString(),
                    user: userId,
                    action: action,
                    details: details(req, res, body) // Función para formatear los detalles
                };

                // En un caso real, esto guardaría la entrada en una tabla de auditoría en la base de datos.
                console.log('AUDIT LOG:', logEntry);
            }
            originalSend.apply(res, arguments);
        };
        next();
    };
}

// Ejemplo de cómo se podría usar en una ruta de `users.js`:
//
// const audit = require('../middleware/audit');
//
// router.delete(
//   '/:id',
//   audit('USER_DELETE', (req) => `Usuario con ID ${req.params.id} fue eliminado.`),
//   (req, res) => {
//     // ...lógica para eliminar usuario...
//     res.json({ msg: 'Usuario eliminado' });
//   }
// );

module.exports = auditAction;
