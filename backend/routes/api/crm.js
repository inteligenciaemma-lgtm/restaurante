// Rutas API para CRM Avanzado
const express = require('express');
const { CRMService } = require('../../services/enhanced/crmService');

const router = express.Router();
const crmService = new CRMService();

// === RUTAS DE CLIENTES ===

// Obtener todos los clientes con filtros opcionales
router.get('/clientes', async (req, res) => {
    try {
        const filtros = {
            segmento_id: req.query.segmento_id,
            estado: req.query.estado,
            busqueda: req.query.busqueda
        };

        const clientes = await crmService.getClientes(filtros);
        res.json(clientes);
    } catch (error) {
        console.error('Error obteniendo clientes:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener un cliente específico
router.get('/clientes/:id', async (req, res) => {
    try {
        const cliente = await crmService.getCliente(req.params.id);
        res.json(cliente);
    } catch (error) {
        if (error.message === 'Cliente no encontrado') {
            res.status(404).json({ error: 'Cliente no encontrado' });
        } else {
            console.error('Error obteniendo cliente:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
});

// Crear nuevo cliente
router.post('/clientes', async (req, res) => {
    try {
        const { nombre, email, telefono, fecha_nacimiento, direccion, preferencias, notas } = req.body;

        // Validaciones básicas
        if (!nombre || !email) {
            return res.status(400).json({ error: 'Nombre y email son obligatorios' });
        }

        // Verificar email único
        const clientesExistentes = await crmService.getClientes({ busqueda: email });
        if (clientesExistentes.some(c => c.email === email)) {
            return res.status(400).json({ error: 'Ya existe un cliente con este email' });
        }

        const nuevoCliente = await crmService.createCliente({
            nombre,
            email,
            telefono,
            fecha_nacimiento,
            direccion,
            preferencias,
            notas
        });

        res.status(201).json(nuevoCliente);
    } catch (error) {
        console.error('Error creando cliente:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Actualizar cliente
router.put('/clientes/:id', async (req, res) => {
    try {
        const clienteActualizado = await crmService.updateCliente(req.params.id, req.body);
        res.json(clienteActualizado);
    } catch (error) {
        if (error.message === 'Cliente no encontrado') {
            res.status(404).json({ error: 'Cliente no encontrado' });
        } else {
            console.error('Error actualizando cliente:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
});

// Eliminar cliente (soft delete)
router.delete('/clientes/:id', async (req, res) => {
    try {
        await crmService.deleteCliente(req.params.id);
        res.json({ message: 'Cliente eliminado exitosamente' });
    } catch (error) {
        if (error.message === 'Cliente no encontrado') {
            res.status(404).json({ error: 'Cliente no encontrado' });
        } else {
            console.error('Error eliminando cliente:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
});

// === RUTAS DE CAMPAÑAS ===

// Obtener todas las campañas
router.get('/campanias', async (req, res) => {
    try {
        const filtros = {
            estado: req.query.estado,
            tipo: req.query.tipo
        };

        const campanias = await crmService.getCampanias(filtros);
        res.json(campanias);
    } catch (error) {
        console.error('Error obteniendo campañas:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Crear nueva campaña
router.post('/campanias', async (req, res) => {
    try {
        const {
            nombre,
            descripcion,
            tipo,
            fecha_inicio,
            fecha_fin,
            segmentos_objetivo,
            canales,
            contenido,
            configuracion
        } = req.body;

        // Validaciones básicas
        if (!nombre || !tipo || !fecha_inicio || !fecha_fin) {
            return res.status(400).json({ 
                error: 'Nombre, tipo, fecha de inicio y fecha de fin son obligatorios' 
            });
        }

        if (new Date(fecha_fin) <= new Date(fecha_inicio)) {
            return res.status(400).json({ 
                error: 'La fecha de fin debe ser posterior a la fecha de inicio' 
            });
        }

        const nuevaCampania = await crmService.createCampania({
            nombre,
            descripcion,
            tipo,
            fecha_inicio,
            fecha_fin,
            segmentos_objetivo,
            canales,
            contenido,
            configuracion
        });

        res.status(201).json(nuevaCampania);
    } catch (error) {
        console.error('Error creando campaña:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Activar campaña
router.post('/campanias/:id/activar', async (req, res) => {
    try {
        const campaniaActivada = await crmService.activarCampania(req.params.id);
        res.json(campaniaActivada);
    } catch (error) {
        if (error.message === 'Campaña no encontrada') {
            res.status(404).json({ error: 'Campaña no encontrada' });
        } else {
            console.error('Error activando campaña:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
});

// === RUTAS DE SEGMENTOS ===

// Obtener todos los segmentos
router.get('/segmentos', async (req, res) => {
    try {
        const segmentos = await crmService.getSegmentos();
        res.json(segmentos);
    } catch (error) {
        console.error('Error obteniendo segmentos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Recalcular segmentación de todos los clientes
router.post('/segmentos/recalcular', async (req, res) => {
    try {
        const resultado = await crmService.recalcularTodosLosSegmentos();
        res.json({
            message: 'Segmentación recalculada exitosamente',
            cambios: resultado.cambios
        });
    } catch (error) {
        console.error('Error recalculando segmentos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// === RUTAS DE INTERACCIONES ===

// Obtener interacciones de un cliente
router.get('/clientes/:id/interacciones', async (req, res) => {
    try {
        const limite = parseInt(req.query.limite) || 50;
        const interacciones = await crmService.getInteracciones(req.params.id, limite);
        res.json(interacciones);
    } catch (error) {
        console.error('Error obteniendo interacciones:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Registrar nueva interacción
router.post('/interacciones', async (req, res) => {
    try {
        const { cliente_id, tipo, campania_id, detalles } = req.body;

        if (!cliente_id || !tipo) {
            return res.status(400).json({ 
                error: 'Cliente ID y tipo de interacción son obligatorios' 
            });
        }

        const nuevaInteraccion = await crmService.registrarInteraccion({
            cliente_id,
            tipo,
            campania_id,
            detalles
        });

        res.status(201).json(nuevaInteraccion);
    } catch (error) {
        console.error('Error registrando interacción:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// === RUTAS DE ANALYTICS ===

// Obtener analytics del CRM
router.get('/analytics', async (req, res) => {
    try {
        const periodo = req.query.periodo || '30d';
        const analytics = await crmService.getAnalytics(periodo);
        res.json(analytics);
    } catch (error) {
        console.error('Error obteniendo analytics:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// === RUTAS DE EXPORTACIÓN ===

// Exportar datos del CRM
router.get('/export', async (req, res) => {
    try {
        const formato = req.query.formato || 'json';
        const datos = await crmService.exportarDatos(formato);
        
        const filename = `crm_export_${new Date().toISOString().split('T')[0]}.${formato}`;
        
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        
        if (formato.toLowerCase() === 'json') {
            res.setHeader('Content-Type', 'application/json');
        } else if (formato.toLowerCase() === 'csv') {
            res.setHeader('Content-Type', 'text/csv');
        }
        
        res.send(datos);
    } catch (error) {
        if (error.message === 'Formato no soportado') {
            res.status(400).json({ error: 'Formato no soportado. Use json o csv' });
        } else {
            console.error('Error exportando datos:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
});

// === RUTAS DE INTEGRACIÓN ===

// Sincronizar cliente con sistema POS (cuando se realiza una compra)
router.post('/sync/venta', async (req, res) => {
    try {
        const { email, telefono, total, productos, fecha } = req.body;

        if (!email && !telefono) {
            return res.status(400).json({ 
                error: 'Email o teléfono requerido para sincronización' 
            });
        }

        // Buscar cliente existente
        let clientesExistentes = await crmService.getClientes({ 
            busqueda: email || telefono 
        });
        
        let cliente = clientesExistentes.find(c => 
            c.email === email || c.telefono === telefono
        );

        if (!cliente) {
            // Crear cliente nuevo si no existe
            cliente = await crmService.createCliente({
                nombre: req.body.nombre || 'Cliente',
                email: email || '',
                telefono: telefono || '',
                notas: 'Cliente creado automáticamente desde POS'
            });
        }

        // Actualizar historial del cliente
        const nuevoHistorial = {
            total_gastado: cliente.historial.total_gastado + parseFloat(total),
            numero_visitas: cliente.historial.numero_visitas + 1,
            ultima_visita: fecha || new Date().toISOString().split('T')[0],
            ticket_promedio: 0
        };

        nuevoHistorial.ticket_promedio = nuevoHistorial.total_gastado / nuevoHistorial.numero_visitas;

        await crmService.updateCliente(cliente.id, {
            historial: nuevoHistorial
        });

        // Registrar interacción de compra
        await crmService.registrarInteraccion({
            cliente_id: cliente.id,
            tipo: 'compra',
            detalles: {
                total: parseFloat(total),
                productos: productos || [],
                canal: 'pos'
            }
        });

        res.json({
            message: 'Venta sincronizada exitosamente',
            cliente: await crmService.getCliente(cliente.id)
        });
    } catch (error) {
        console.error('Error sincronizando venta:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Middleware de manejo de errores específico para CRM
router.use((error, req, res, next) => {
    console.error('Error en CRM API:', error);
    
    if (error.type === 'validation') {
        return res.status(400).json({ error: error.message });
    }
    
    if (error.type === 'not_found') {
        return res.status(404).json({ error: error.message });
    }
    
    res.status(500).json({ 
        error: 'Error interno del servidor',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
});

module.exports = router;