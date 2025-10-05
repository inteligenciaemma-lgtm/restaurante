const express = require('express');
const router = express.Router();
const userService = require('../services/userService');

// =====================================================
// RUTAS DE GESTIÓN DE USUARIOS
// =====================================================

/**
 * @route   GET /api/users/:clientId
 * @desc    Obtener todos los usuarios de un restaurante
 * @access  Private (Admin)
 */
router.get('/:clientId', async (req, res) => {
    try {
        const { clientId } = req.params;
        const users = await userService.getAllUsers(clientId);
        
        res.json({
            success: true,
            data: users
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener usuarios',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/users/:clientId/stats
 * @desc    Obtener estadísticas de usuarios
 * @access  Private (Admin)
 */
router.get('/:clientId/stats', async (req, res) => {
    try {
        const { clientId } = req.params;
        const stats = await userService.getUserStats(clientId);
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/users/:clientId/:userId
 * @desc    Obtener un usuario específico
 * @access  Private (Admin)
 */
router.get('/:clientId/:userId', async (req, res) => {
    try {
        const { clientId, userId } = req.params;
        const user = await userService.getUserById(clientId, userId);
        
        res.json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error('Error fetching user:', error);
        const statusCode = error.message === 'Usuario no encontrado' ? 404 : 500;
        res.status(statusCode).json({
            success: false,
            message: error.message
        });
    }
});

/**
 * @route   POST /api/users/:clientId
 * @desc    Crear un nuevo usuario (empleado)
 * @access  Private (Admin)
 */
router.post('/:clientId', async (req, res) => {
    try {
        const { clientId } = req.params;
        const performingUser = { id: 'admin' }; // TODO: obtener del middleware de auth
        
        const newUser = await userService.createUser(clientId, req.body, performingUser);
        
        res.status(201).json({
            success: true,
            message: 'Usuario creado exitosamente',
            data: newUser
        });
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(400).json({
            success: false,
            message: 'Error al crear usuario',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/users/:clientId/:userId
 * @desc    Actualizar un usuario
 * @access  Private (Admin)
 */
router.put('/:clientId/:userId', async (req, res) => {
    try {
        const { clientId, userId } = req.params;
        const performingUser = { id: 'admin' }; // TODO: obtener del middleware de auth
        
        const updatedUser = await userService.updateUser(clientId, userId, req.body, performingUser);
        
        res.json({
            success: true,
            message: 'Usuario actualizado exitosamente',
            data: updatedUser
        });
    } catch (error) {
        console.error('Error updating user:', error);
        const statusCode = error.message === 'Usuario no encontrado' ? 404 : 400;
        res.status(statusCode).json({
            success: false,
            message: 'Error al actualizar usuario',
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/users/:clientId/:userId
 * @desc    Eliminar (desactivar) un usuario
 * @access  Private (Admin)
 */
router.delete('/:clientId/:userId', async (req, res) => {
    try {
        const { clientId, userId } = req.params;
        const performingUser = { id: 'admin' }; // TODO: obtener del middleware de auth
        
        await userService.deleteUser(clientId, userId, performingUser);
        
        res.json({
            success: true,
            message: 'Usuario eliminado exitosamente'
        });
    } catch (error) {
        console.error('Error deleting user:', error);
        const statusCode = error.message === 'Usuario no encontrado' ? 404 : 500;
        res.status(statusCode).json({
            success: false,
            message: 'Error al eliminar usuario',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/users/:clientId/:userId/password
 * @desc    Cambiar contraseña de un usuario
 * @access  Private (Admin)
 */
router.put('/:clientId/:userId/password', async (req, res) => {
    try {
        const { clientId, userId } = req.params;
        const { newPassword } = req.body;
        const performingUser = { id: 'admin' }; // TODO: obtener del middleware de auth
        
        if (!newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Nueva contraseña es requerida'
            });
        }
        
        await userService.changePassword(clientId, userId, newPassword, performingUser);
        
        res.json({
            success: true,
            message: 'Contraseña cambiada exitosamente'
        });
    } catch (error) {
        console.error('Error changing password:', error);
        const statusCode = error.message === 'Usuario no encontrado' ? 404 : 400;
        res.status(statusCode).json({
            success: false,
            message: 'Error al cambiar contraseña',
            error: error.message
        });
    }
});

module.exports = router;
