// backend/services/userService.js
const { query } = require('../config/database');
const bcrypt = require('bcryptjs');
const auditService = require('./auditService');

/**
 * Lógica de negocio para la gestión de usuarios del restaurante.
 */

/**
 * Obtener todos los usuarios de un cliente
 * @param {string} clientId - ID del cliente/restaurante
 * @returns {Array} Lista de usuarios
 */
async function getAllUsers(clientId) {
    try {
        const result = await query(`
            SELECT 
                id,
                email,
                name,
                role,
                is_active,
                permissions,
                last_login_at,
                created_at,
                updated_at
            FROM restaurant.users 
            WHERE client_id = $1 
            ORDER BY name
        `, [clientId]);
        
        return result.rows;
    } catch (error) {
        console.error('Error fetching users:', error);
        throw new Error('Error al obtener usuarios');
    }
}

/**
 * Obtener un usuario específico
 * @param {string} clientId - ID del cliente/restaurante
 * @param {string} userId - ID del usuario
 * @returns {object} Datos del usuario
 */
async function getUserById(clientId, userId) {
    try {
        const result = await query(`
            SELECT 
                id,
                email,
                name,
                role,
                is_active,
                permissions,
                last_login_at,
                created_at,
                updated_at
            FROM restaurant.users 
            WHERE client_id = $1 AND id = $2
        `, [clientId, userId]);
        
        if (result.rows.length === 0) {
            throw new Error('Usuario no encontrado');
        }
        
        return result.rows[0];
    } catch (error) {
        console.error('Error fetching user:', error);
        throw error;
    }
}

/**
 * Crear un nuevo usuario
 * @param {string} clientId - ID del cliente/restaurante
 * @param {object} userData - Datos del usuario
 * @param {object} performingUser - Usuario que realiza la acción
 * @returns {object} Usuario creado
 */
async function createUser(clientId, userData, performingUser = null) {
    const { name, email, password, role, permissions } = userData;
    
    try {
        // Validar datos requeridos
        if (!name || !email || !password || !role) {
            throw new Error('Nombre, email, contraseña y rol son requeridos');
        }
        
        // Validar rol
        const validRoles = ['admin', 'cajero', 'mesero', 'cocinero', 'supervisor', 'empleado'];
        if (!validRoles.includes(role.toLowerCase())) {
            throw new Error('Rol no válido');
        }
        
        // Verificar si el email ya existe
        const existingUser = await query(`
            SELECT id FROM restaurant.users 
            WHERE client_id = $1 AND email = $2
        `, [clientId, email]);
        
        if (existingUser.rows.length > 0) {
            throw new Error('El email ya está en uso');
        }
        
        // Hash de la contraseña
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Crear usuario
        const result = await query(`
            INSERT INTO restaurant.users (
                client_id, email, password_hash, name, role, permissions, is_active, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, true, NOW(), NOW())
            RETURNING id, email, name, role, permissions, is_active, created_at
        `, [
            clientId, 
            email.toLowerCase(), 
            hashedPassword, 
            name, 
            role.toLowerCase(), 
            JSON.stringify(permissions || {})
        ]);
        
        const newUser = result.rows[0];
        
        // Auditoría (comentado temporalmente para debug)
        // if (performingUser && auditService.logAction) {
        //     auditService.logAction(
        //         performingUser.id, 
        //         'USER_CREATED', 
        //         { 
        //             createdUserId: newUser.id, 
        //             createdUserEmail: newUser.email,
        //             createdUserName: newUser.name,
        //             createdUserRole: newUser.role
        //         }
        //     );
        // }
        
        // No retornar el hash de contraseña
        delete newUser.password_hash;
        
        return newUser;
        
    } catch (error) {
        console.error('Error creating user:', error);
        throw error;
    }
}

/**
 * Actualizar un usuario
 * @param {string} clientId - ID del cliente/restaurante
 * @param {string} userId - ID del usuario a actualizar
 * @param {object} userData - Nuevos datos del usuario
 * @param {object} performingUser - Usuario que realiza la acción
 * @returns {object} Usuario actualizado
 */
async function updateUser(clientId, userId, userData, performingUser = null) {
    const { name, email, role, permissions, is_active } = userData;
    
    try {
        // Verificar que el usuario existe
        const existingUser = await getUserById(clientId, userId);
        
        // Verificar email único si se está cambiando
        if (email && email !== existingUser.email) {
            const emailCheck = await query(`
                SELECT id FROM restaurant.users 
                WHERE client_id = $1 AND email = $2 AND id != $3
            `, [clientId, email, userId]);
            
            if (emailCheck.rows.length > 0) {
                throw new Error('El email ya está en uso por otro usuario');
            }
        }
        
        // Construir query de actualización dinámico
        const updateFields = [];
        const updateValues = [clientId, userId];
        let paramIndex = 3;
        
        if (name !== undefined) {
            updateFields.push(`name = $${paramIndex}`);
            updateValues.push(name);
            paramIndex++;
        }
        
        if (email !== undefined) {
            updateFields.push(`email = $${paramIndex}`);
            updateValues.push(email.toLowerCase());
            paramIndex++;
        }
        
        if (role !== undefined) {
            const validRoles = ['admin', 'cajero', 'mesero', 'cocinero', 'supervisor', 'empleado'];
            if (!validRoles.includes(role.toLowerCase())) {
                throw new Error('Rol no válido');
            }
            updateFields.push(`role = $${paramIndex}`);
            updateValues.push(role.toLowerCase());
            paramIndex++;
        }
        
        if (permissions !== undefined) {
            updateFields.push(`permissions = $${paramIndex}`);
            updateValues.push(JSON.stringify(permissions));
            paramIndex++;
        }
        
        if (is_active !== undefined) {
            updateFields.push(`is_active = $${paramIndex}`);
            updateValues.push(is_active);
            paramIndex++;
        }
        
        if (updateFields.length === 0) {
            throw new Error('No hay campos para actualizar');
        }
        
        updateFields.push(`updated_at = NOW()`);
        
        const result = await query(`
            UPDATE restaurant.users 
            SET ${updateFields.join(', ')}
            WHERE client_id = $1 AND id = $2
            RETURNING id, email, name, role, permissions, is_active, updated_at
        `, updateValues);
        
        const updatedUser = result.rows[0];
        
        // Auditoría (comentado temporalmente)
        // if (performingUser && auditService.logAction) {
        //     auditService.logAction(
        //         performingUser.id, 
        //         'USER_UPDATED', 
        //         { 
        //             updatedUserId: updatedUser.id, 
        //             updatedUserEmail: updatedUser.email,
        //             updatedFields: Object.keys(userData).filter(key => userData[key] !== undefined)
        //         }
        //     );
        // }
        
        return updatedUser;
        
    } catch (error) {
        console.error('Error updating user:', error);
        throw error;
    }
}

/**
 * Eliminar (desactivar) un usuario
 * @param {string} clientId - ID del cliente/restaurante
 * @param {string} userId - ID del usuario a eliminar
 * @param {object} performingUser - Usuario que realiza la acción
 * @returns {boolean} Éxito de la operación
 */
async function deleteUser(clientId, userId, performingUser = null) {
    try {
        // Verificar que el usuario existe
        const existingUser = await getUserById(clientId, userId);
        
        // Desactivar en lugar de eliminar para mantener integridad referencial
        await query(`
            UPDATE restaurant.users 
            SET is_active = false, updated_at = NOW()
            WHERE client_id = $1 AND id = $2
        `, [clientId, userId]);
        
        // Auditoría (comentado temporalmente)
        // if (performingUser && auditService.logAction) {
        //     auditService.logAction(
        //         performingUser.id, 
        //         'USER_DELETED', 
        //         { 
        //             deletedUserId: existingUser.id, 
        //             deletedUserEmail: existingUser.email,
        //             deletedUserName: existingUser.name
        //         }
        //     );
        // }
        
        return true;
        
    } catch (error) {
        console.error('Error deleting user:', error);
        throw error;
    }
}

/**
 * Cambiar contraseña de un usuario
 * @param {string} clientId - ID del cliente/restaurante
 * @param {string} userId - ID del usuario
 * @param {string} newPassword - Nueva contraseña
 * @param {object} performingUser - Usuario que realiza la acción
 * @returns {boolean} Éxito de la operación
 */
async function changePassword(clientId, userId, newPassword, performingUser = null) {
    try {
        if (!newPassword || newPassword.length < 6) {
            throw new Error('La contraseña debe tener al menos 6 caracteres');
        }
        
        // Verificar que el usuario existe
        await getUserById(clientId, userId);
        
        // Hash de la nueva contraseña
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        await query(`
            UPDATE restaurant.users 
            SET password_hash = $1, updated_at = NOW()
            WHERE client_id = $2 AND id = $3
        `, [hashedPassword, clientId, userId]);
        
        // Auditoría (comentado temporalmente)
        // if (performingUser && auditService.logAction) {
        //     auditService.logAction(
        //         performingUser.id, 
        //         'PASSWORD_CHANGED', 
        //         { targetUserId: userId }
        //     );
        // }
        
        return true;
        
    } catch (error) {
        console.error('Error changing password:', error);
        throw error;
    }
}

/**
 * Obtener estadísticas de usuarios
 * @param {string} clientId - ID del cliente/restaurante
 * @returns {object} Estadísticas de usuarios
 */
async function getUserStats(clientId) {
    try {
        const result = await query(`
            SELECT 
                COUNT(*) as total_users,
                COUNT(CASE WHEN is_active = true THEN 1 END) as active_users,
                COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_users,
                COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins,
                COUNT(CASE WHEN role = 'cajero' THEN 1 END) as cashiers,
                COUNT(CASE WHEN role = 'mesero' THEN 1 END) as waiters,
                COUNT(CASE WHEN role = 'cocinero' THEN 1 END) as cooks,
                COUNT(CASE WHEN last_login_at > NOW() - INTERVAL '30 days' THEN 1 END) as recent_logins
            FROM restaurant.users 
            WHERE client_id = $1
        `, [clientId]);
        
        return result.rows[0];
        
    } catch (error) {
        console.error('Error getting user stats:', error);
        throw new Error('Error al obtener estadísticas de usuarios');
    }
}

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    changePassword,
    getUserStats
};
