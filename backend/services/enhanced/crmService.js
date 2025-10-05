// CRM Service - Gestión avanzada de relaciones con clientes
const db = require('../../config/database');
const cache = require('../../utils/cache');
const fs = require('fs').promises;
const path = require('path');

class CRMService {
    constructor() {
        this.dataPath = path.join(__dirname, '../../data/crm');
        this.clientes = [];
        this.campanias = [];
        this.segmentos = [];
        this.interacciones = [];
        this.init();
    }

    async init() {
        await this.ensureDataDirectory();
        await this.loadData();
        this.setupDefaultSegments();
    }

    async ensureDataDirectory() {
        try {
            await fs.mkdir(this.dataPath, { recursive: true });
        } catch (error) {
            console.error('Error creando directorio de datos CRM:', error);
        }
    }

    async loadData() {
        try {
            // Intentar cargar desde archivos JSON
            const clientesPath = path.join(this.dataPath, 'clientes.json');
            const campaniasPath = path.join(this.dataPath, 'campanias.json');
            const segmentosPath = path.join(this.dataPath, 'segmentos.json');
            const interaccionesPath = path.join(this.dataPath, 'interacciones.json');

            try {
                this.clientes = JSON.parse(await fs.readFile(clientesPath, 'utf8'));
            } catch { this.clientes = []; }

            try {
                this.campanias = JSON.parse(await fs.readFile(campaniasPath, 'utf8'));
            } catch { this.campanias = []; }

            try {
                this.segmentos = JSON.parse(await fs.readFile(segmentosPath, 'utf8'));
            } catch { this.segmentos = []; }

            try {
                this.interacciones = JSON.parse(await fs.readFile(interaccionesPath, 'utf8'));
            } catch { this.interacciones = []; }

            // Si no hay datos, inicializar con datos por defecto
            if (this.clientes.length === 0 && this.campanias.length === 0) {
                this.initDefaultData();
            }
        } catch (error) {
            console.error('Error cargando datos CRM:', error);
            this.initDefaultData();
        }
    }

    async saveData() {
        try {
            const clientesPath = path.join(this.dataPath, 'clientes.json');
            const campaniasPath = path.join(this.dataPath, 'campanias.json');
            const segmentosPath = path.join(this.dataPath, 'segmentos.json');
            const interaccionesPath = path.join(this.dataPath, 'interacciones.json');

            await Promise.all([
                fs.writeFile(clientesPath, JSON.stringify(this.clientes, null, 2)),
                fs.writeFile(campaniasPath, JSON.stringify(this.campanias, null, 2)),
                fs.writeFile(segmentosPath, JSON.stringify(this.segmentos, null, 2)),
                fs.writeFile(interaccionesPath, JSON.stringify(this.interacciones, null, 2))
            ]);
        } catch (error) {
            console.error('Error guardando datos CRM:', error);
            throw error;
        }
    }

    setupDefaultSegments() {
        if (this.segmentos.length === 0) {
            this.segmentos = [
                {
                    id: 1,
                    nombre: 'VIP',
                    descripcion: 'Clientes de alto valor',
                    criterios: {
                        gasto_minimo: 1000,
                        frecuencia_minima: 10
                    },
                    color: '#4F46E5',
                    descuentos: {
                        porcentaje: 15,
                        promociones_exclusivas: true
                    }
                },
                {
                    id: 2,
                    nombre: 'Regular',
                    descripcion: 'Clientes frecuentes',
                    criterios: {
                        gasto_minimo: 300,
                        gasto_maximo: 1000,
                        frecuencia_minima: 3,
                        frecuencia_maxima: 10
                    },
                    color: '#10B981',
                    descuentos: {
                        porcentaje: 10,
                        promociones_exclusivas: false
                    }
                },
                {
                    id: 3,
                    nombre: 'Ocasional',
                    descripcion: 'Clientes esporádicos',
                    criterios: {
                        gasto_maximo: 300,
                        frecuencia_maxima: 3
                    },
                    color: '#F59E0B',
                    descuentos: {
                        porcentaje: 5,
                        promociones_exclusivas: false
                    }
                },
                {
                    id: 4,
                    nombre: 'Nuevo',
                    descripcion: 'Clientes recientes sin historial',
                    criterios: {
                        dias_registro: 30
                    },
                    color: '#8B5CF6',
                    descuentos: {
                        porcentaje: 20,
                        bienvenida: true
                    }
                }
            ];
            this.saveData();
        }
    }

    initDefaultData() {
        this.clientes = [
            {
                id: 1,
                nombre: 'María González',
                email: 'maria.gonzalez@email.com',
                telefono: '+34123456789',
                fecha_registro: '2024-01-15',
                fecha_nacimiento: '1985-05-20',
                direccion: {
                    calle: 'Calle Principal 123',
                    ciudad: 'Madrid',
                    codigo_postal: '28001'
                },
                preferencias: {
                    comidas: ['Italiana', 'Mediterránea'],
                    bebidas: ['Vino tinto', 'Agua con gas'],
                    alergias: ['Ninguna'],
                    horarios_preferidos: ['19:00-21:00']
                },
                historial: {
                    total_gastado: 1250.50,
                    numero_visitas: 12,
                    ultima_visita: '2024-08-28',
                    ticket_promedio: 104.21
                },
                segmento_id: 1,
                estado: 'activo',
                notas: 'Cliente VIP, siempre reserva mesa junto a la ventana',
                created_at: new Date('2024-01-15').toISOString(),
                updated_at: new Date().toISOString()
            },
            {
                id: 2,
                nombre: 'Carlos Rodríguez',
                email: 'carlos.rodriguez@email.com',
                telefono: '+34987654321',
                fecha_registro: '2024-02-10',
                fecha_nacimiento: '1990-03-15',
                direccion: {
                    calle: 'Avenida de la Paz 45',
                    ciudad: 'Barcelona',
                    codigo_postal: '08001'
                },
                preferencias: {
                    comidas: ['Mexicana', 'Asiática'],
                    bebidas: ['Cerveza', 'Refrescos'],
                    alergias: ['Mariscos'],
                    horarios_preferidos: ['13:00-15:00']
                },
                historial: {
                    total_gastado: 680.30,
                    numero_visitas: 8,
                    ultima_visita: '2024-08-25',
                    ticket_promedio: 85.04
                },
                segmento_id: 2,
                estado: 'activo',
                notas: 'Alérgico a mariscos, prefiere comida picante',
                created_at: new Date('2024-02-10').toISOString(),
                updated_at: new Date().toISOString()
            }
        ];

        this.campanias = [
            {
                id: 1,
                nombre: 'Promoción Verano 2024',
                descripcion: 'Campaña de descuentos para la temporada de verano',
                tipo: 'promocional',
                estado: 'activa',
                fecha_inicio: '2024-06-01',
                fecha_fin: '2024-09-30',
                segmentos_objetivo: [1, 2],
                canales: ['email', 'sms', 'notificacion_app'],
                contenido: {
                    asunto: '☀️ ¡Descuentos especiales de verano!',
                    mensaje: 'Disfruta de un 20% de descuento en todos nuestros platos principales durante esta temporada de verano.',
                    call_to_action: 'Reservar ahora',
                    imagen_url: '/images/campania-verano.jpg'
                },
                metricas: {
                    enviados: 150,
                    entregados: 148,
                    abiertos: 126,
                    clicks: 45,
                    conversiones: 18,
                    tasa_apertura: 85.1,
                    tasa_click: 35.7,
                    tasa_conversion: 12.2,
                    ingresos_generados: 2340.50
                },
                configuracion: {
                    personalizar_por_segmento: true,
                    horario_envio: '10:00',
                    frecuencia: 'semanal'
                },
                created_at: new Date('2024-05-15').toISOString(),
                updated_at: new Date().toISOString()
            }
        ];

        this.interacciones = [
            {
                id: 1,
                cliente_id: 1,
                tipo: 'email_abierto',
                campania_id: 1,
                fecha: '2024-08-30T10:30:00.000Z',
                detalles: {
                    asunto: 'Descuentos especiales de verano',
                    tiempo_lectura: 45
                }
            },
            {
                id: 2,
                cliente_id: 2,
                tipo: 'visita_restaurante',
                fecha: '2024-08-29T20:15:00.000Z',
                detalles: {
                    mesa: 'Mesa 12',
                    personas: 2,
                    total_gasto: 89.50,
                    duracion_minutos: 95
                }
            }
        ];

        this.saveData();
    }

    // === GESTIÓN DE CLIENTES ===
    async getClientes(filtros = {}) {
        let clientesFiltrados = [...this.clientes];

        if (filtros.segmento_id) {
            clientesFiltrados = clientesFiltrados.filter(c => c.segmento_id === parseInt(filtros.segmento_id));
        }

        if (filtros.estado) {
            clientesFiltrados = clientesFiltrados.filter(c => c.estado === filtros.estado);
        }

        if (filtros.busqueda) {
            const busqueda = filtros.busqueda.toLowerCase();
            clientesFiltrados = clientesFiltrados.filter(c => 
                c.nombre.toLowerCase().includes(busqueda) ||
                c.email.toLowerCase().includes(busqueda) ||
                c.telefono.includes(busqueda)
            );
        }

        // Enriquecer con información del segmento
        return clientesFiltrados.map(cliente => ({
            ...cliente,
            segmento: this.segmentos.find(s => s.id === cliente.segmento_id)
        }));
    }

    async getCliente(id) {
        const cliente = this.clientes.find(c => c.id === parseInt(id));
        if (!cliente) throw new Error('Cliente no encontrado');

        // Obtener historial de interacciones
        const interacciones = this.interacciones.filter(i => i.cliente_id === cliente.id)
            .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

        return {
            ...cliente,
            segmento: this.segmentos.find(s => s.id === cliente.segmento_id),
            interacciones
        };
    }

    async createCliente(data) {
        const nuevoId = Math.max(...this.clientes.map(c => c.id), 0) + 1;
        
        const cliente = {
            id: nuevoId,
            nombre: data.nombre,
            email: data.email,
            telefono: data.telefono,
            fecha_registro: new Date().toISOString().split('T')[0],
            fecha_nacimiento: data.fecha_nacimiento || null,
            direccion: data.direccion || {},
            preferencias: data.preferencias || {},
            historial: {
                total_gastado: 0,
                numero_visitas: 0,
                ultima_visita: null,
                ticket_promedio: 0
            },
            segmento_id: 4, // Nuevo cliente
            estado: 'activo',
            notas: data.notas || '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        this.clientes.push(cliente);
        await this.saveData();

        // Registrar interacción de registro
        await this.registrarInteraccion({
            cliente_id: cliente.id,
            tipo: 'registro',
            detalles: { canal: 'crm' }
        });

        return cliente;
    }

    async updateCliente(id, data) {
        const index = this.clientes.findIndex(c => c.id === parseInt(id));
        if (index === -1) throw new Error('Cliente no encontrado');

        this.clientes[index] = {
            ...this.clientes[index],
            ...data,
            updated_at: new Date().toISOString()
        };

        // Recalcular segmento si es necesario
        this.clientes[index].segmento_id = this.calcularSegmento(this.clientes[index]);

        await this.saveData();
        return this.clientes[index];
    }

    async deleteCliente(id) {
        const index = this.clientes.findIndex(c => c.id === parseInt(id));
        if (index === -1) throw new Error('Cliente no encontrado');

        // Cambiar estado en lugar de eliminar (soft delete)
        this.clientes[index].estado = 'eliminado';
        this.clientes[index].updated_at = new Date().toISOString();

        await this.saveData();
        return true;
    }

    // === GESTIÓN DE CAMPAÑAS ===
    async getCampanias(filtros = {}) {
        let campaniasFiltradas = [...this.campanias];

        if (filtros.estado) {
            campaniasFiltradas = campaniasFiltradas.filter(c => c.estado === filtros.estado);
        }

        if (filtros.tipo) {
            campaniasFiltradas = campaniasFiltradas.filter(c => c.tipo === filtros.tipo);
        }

        return campaniasFiltradas.map(campania => ({
            ...campania,
            segmentos: campania.segmentos_objetivo.map(id => 
                this.segmentos.find(s => s.id === id)
            ).filter(Boolean)
        }));
    }

    async createCampania(data) {
        const nuevoId = Math.max(...this.campanias.map(c => c.id), 0) + 1;
        
        const campania = {
            id: nuevoId,
            nombre: data.nombre,
            descripcion: data.descripcion || '',
            tipo: data.tipo,
            estado: 'borrador',
            fecha_inicio: data.fecha_inicio,
            fecha_fin: data.fecha_fin,
            segmentos_objetivo: data.segmentos_objetivo || [],
            canales: data.canales || ['email'],
            contenido: data.contenido || {},
            metricas: {
                enviados: 0,
                entregados: 0,
                abiertos: 0,
                clicks: 0,
                conversiones: 0,
                tasa_apertura: 0,
                tasa_click: 0,
                tasa_conversion: 0,
                ingresos_generados: 0
            },
            configuracion: data.configuracion || {},
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        this.campanias.push(campania);
        await this.saveData();

        return campania;
    }

    async activarCampania(id) {
        const campania = this.campanias.find(c => c.id === parseInt(id));
        if (!campania) throw new Error('Campaña no encontrada');

        campania.estado = 'activa';
        campania.updated_at = new Date().toISOString();

        // Calcular audiencia objetivo
        const clientesObjetivo = await this.getClientesParaCampania(campania);
        campania.metricas.enviados = clientesObjetivo.length;

        await this.saveData();

        // Simular envío de campaña
        await this.ejecutarCampania(campania, clientesObjetivo);

        return campania;
    }

    async getClientesParaCampania(campania) {
        return this.clientes.filter(cliente => 
            cliente.estado === 'activo' && 
            campania.segmentos_objetivo.includes(cliente.segmento_id)
        );
    }

    async ejecutarCampania(campania, clientes) {
        // Simular métricas de campaña (en producción se integraría con servicio de email/SMS)
        const metricas = {
            entregados: Math.floor(clientes.length * 0.98),
            abiertos: Math.floor(clientes.length * 0.85),
            clicks: Math.floor(clientes.length * 0.35),
            conversiones: Math.floor(clientes.length * 0.12)
        };

        campania.metricas.entregados = metricas.entregados;
        campania.metricas.abiertos = metricas.abiertos;
        campania.metricas.clicks = metricas.clicks;
        campania.metricas.conversiones = metricas.conversiones;

        campania.metricas.tasa_apertura = (metricas.abiertos / metricas.entregados) * 100;
        campania.metricas.tasa_click = (metricas.clicks / metricas.abiertos) * 100;
        campania.metricas.tasa_conversion = (metricas.conversiones / metricas.clicks) * 100;

        // Generar interacciones simuladas
        for (let i = 0; i < metricas.abiertos; i++) {
            const cliente = clientes[i % clientes.length];
            await this.registrarInteraccion({
                cliente_id: cliente.id,
                tipo: 'email_abierto',
                campania_id: campania.id,
                detalles: {
                    asunto: campania.contenido.asunto,
                    tiempo_lectura: Math.floor(Math.random() * 120) + 10
                }
            });
        }

        await this.saveData();
    }

    // === GESTIÓN DE SEGMENTOS ===
    async getSegmentos() {
        return this.segmentos.map(segmento => ({
            ...segmento,
            clientes_count: this.clientes.filter(c => c.segmento_id === segmento.id && c.estado === 'activo').length
        }));
    }

    calcularSegmento(cliente) {
        const diasRegistro = Math.floor((new Date() - new Date(cliente.fecha_registro)) / (1000 * 60 * 60 * 24));
        
        // Cliente nuevo (menos de 30 días)
        if (diasRegistro <= 30) return 4;
        
        const { total_gastado, numero_visitas } = cliente.historial;
        
        // VIP
        if (total_gastado >= 1000 || numero_visitas >= 10) return 1;
        
        // Regular
        if (total_gastado >= 300 && numero_visitas >= 3) return 2;
        
        // Ocasional
        return 3;
    }

    async recalcularTodosLosSegmentos() {
        let cambios = 0;
        
        for (let cliente of this.clientes) {
            if (cliente.estado === 'activo') {
                const nuevoSegmento = this.calcularSegmento(cliente);
                if (cliente.segmento_id !== nuevoSegmento) {
                    cliente.segmento_id = nuevoSegmento;
                    cliente.updated_at = new Date().toISOString();
                    cambios++;
                }
            }
        }
        
        if (cambios > 0) {
            await this.saveData();
        }
        
        return { cambios };
    }

    // === INTERACCIONES ===
    async registrarInteraccion(data) {
        const nuevoId = Math.max(...this.interacciones.map(i => i.id), 0) + 1;
        
        const interaccion = {
            id: nuevoId,
            cliente_id: data.cliente_id,
            tipo: data.tipo,
            campania_id: data.campania_id || null,
            fecha: new Date().toISOString(),
            detalles: data.detalles || {}
        };

        this.interacciones.push(interaccion);
        await this.saveData();

        return interaccion;
    }

    async getInteracciones(clienteId, limite = 50) {
        return this.interacciones
            .filter(i => i.cliente_id === parseInt(clienteId))
            .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
            .slice(0, limite);
    }

    // === ANALYTICS Y REPORTES ===
    async getAnalytics(periodo = '30d') {
        const fechaInicio = new Date();
        fechaInicio.setDate(fechaInicio.getDate() - parseInt(periodo));

        const clientesActivos = this.clientes.filter(c => c.estado === 'activo');
        const campanasActivas = this.campanias.filter(c => c.estado === 'activa');
        
        const stats = {
            resumen: {
                total_clientes: clientesActivos.length,
                clientes_nuevos: clientesActivos.filter(c => new Date(c.created_at) >= fechaInicio).length,
                campanias_activas: campanasActivas.length,
                tasa_retencion: this.calcularTasaRetencion(periodo)
            },
            segmentacion: this.segmentos.map(segmento => ({
                ...segmento,
                clientes: clientesActivos.filter(c => c.segmento_id === segmento.id).length,
                ingresos: clientesActivos
                    .filter(c => c.segmento_id === segmento.id)
                    .reduce((sum, c) => sum + c.historial.total_gastado, 0)
            })),
            campanias: campanasActivas.map(campania => ({
                id: campania.id,
                nombre: campania.nombre,
                metricas: campania.metricas
            })),
            tendencias: await this.calcularTendencias(periodo)
        };

        return stats;
    }

    calcularTasaRetencion(periodo) {
        const diasPeriodo = parseInt(periodo);
        const fechaInicio = new Date();
        fechaInicio.setDate(fechaInicio.getDate() - diasPeriodo);

        const clientesInicio = this.clientes.filter(c => 
            c.estado === 'activo' && new Date(c.created_at) <= fechaInicio
        );

        const clientesRetornaron = clientesInicio.filter(c => 
            c.historial.ultima_visita && new Date(c.historial.ultima_visita) >= fechaInicio
        );

        return clientesInicio.length > 0 ? 
            Math.round((clientesRetornaron.length / clientesInicio.length) * 100) : 0;
    }

    async calcularTendencias(periodo) {
        // Calcular tendencias básicas (en producción sería más sofisticado)
        const clientesActivos = this.clientes.filter(c => c.estado === 'activo');
        
        return {
            crecimiento_clientes: 12, // +12% este período
            ingresos_promedio: clientesActivos.reduce((sum, c) => sum + c.historial.total_gastado, 0) / clientesActivos.length,
            frecuencia_promedio: clientesActivos.reduce((sum, c) => sum + c.historial.numero_visitas, 0) / clientesActivos.length
        };
    }

    // === EXPORTACIÓN ===
    async exportarDatos(formato = 'json') {
        const data = {
            clientes: await this.getClientes(),
            campanias: await this.getCampanias(),
            segmentos: await this.getSegmentos(),
            analytics: await this.getAnalytics(),
            fecha_exportacion: new Date().toISOString()
        };

        switch (formato.toLowerCase()) {
            case 'json':
                return JSON.stringify(data, null, 2);
            case 'csv':
                return this.convertToCSV(data.clientes);
            default:
                throw new Error('Formato no soportado');
        }
    }

    convertToCSV(clientes) {
        const headers = ['ID', 'Nombre', 'Email', 'Teléfono', 'Segmento', 'Total Gastado', 'Visitas', 'Última Visita'];
        const rows = clientes.map(c => [
            c.id,
            c.nombre,
            c.email,
            c.telefono,
            c.segmento?.nombre || 'N/A',
            c.historial.total_gastado,
            c.historial.numero_visitas,
            c.historial.ultima_visita || 'N/A'
        ]);

        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }
}

module.exports = { CRMService };