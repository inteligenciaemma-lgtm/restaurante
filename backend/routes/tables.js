const express = require('express');
const router = express.Router();

/**
 * @route   GET api/tables/map
 * @desc    Obtener la configuración actual del mapa de mesas
 * @access  Private
 */
router.get('/map', (req, res) => {
    // Lógica para obtener la posición y estado de todas las mesas
    res.json({ msg: 'Obtener mapa de mesas' });
});

/**
 * @route   POST api/tables/map
 * @desc    Guardar/actualizar la configuración del mapa de mesas
 * @access  Private (Admin)
 */
router.post('/map', (req, res) => {
    const { tables } = req.body; // tables es un array de objetos { id, x, y, shape }
    // Lógica para guardar la nueva disposición de las mesas
    res.json({ msg: 'Mapa de mesas guardado con éxito' });
});

/**
 * @route   PUT api/tables/:id/status
 * @desc    Actualizar el estado de una mesa
 * @access  Private
 */
router.put('/:id/status', (req, res) => {
    const { status } = req.body; // status puede ser 'libre', 'ocupada', 'pidiendo cuenta'
    // Lógica para actualizar el estado de la mesa en la base de datos
    // Esto podría emitir un evento de WebSocket para actualizar las vistas en tiempo real
    res.json({ msg: `Estado de la mesa ${req.params.id} actualizado a ${status}` });
});

module.exports = router;
