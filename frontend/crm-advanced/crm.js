// CRM Avanzado - Sistema de Gestión de Relaciones con Clientes
class CRMAdvanced {
    constructor() {
        this.clientes = [];
        this.campanias = [];
        this.segmentos = [];
        this.interacciones = [];
        this.apiUrl = '/api';
        this.init();
    }

    async init() {
        await this.loadData();
        this.setupEventListeners();
        this.renderDashboard();
        this.updateStats();
    }

    setupEventListeners() {
        // Navegación
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                this.switchSection(e.target.dataset.section);
            });
        });

        // Formularios
        document.getElementById('clienteForm')?.addEventListener('submit', (e) => this.handleClienteSubmit(e));
        document.getElementById('campaniaForm')?.addEventListener('submit', (e) => this.handleCampaniaSubmit(e));
        document.getElementById('segmentoForm')?.addEventListener('submit', (e) => this.handleSegmentoSubmit(e));

        // Filtros y búsqueda
        document.getElementById('searchClientes')?.addEventListener('input', (e) => this.filterClientes(e.target.value));
        document.getElementById('segmentoFilter')?.addEventListener('change', (e) => this.filterBySegmento(e.target.value));

        // Botones de acción
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-editar-cliente')) {
                this.editCliente(e.target.dataset.id);
            }
            if (e.target.classList.contains('btn-eliminar-cliente')) {
                this.deleteCliente(e.target.dataset.id);
            }
            if (e.target.classList.contains('btn-crear-campania')) {
                this.showCampaniaModal();
            }
            if (e.target.classList.contains('btn-activar-campania')) {
                this.activarCampania(e.target.dataset.id);
            }
        });
    }

    switchSection(section) {
        // Ocultar todas las secciones
        document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

        // Mostrar sección seleccionada
        document.getElementById(`${section}Section`).classList.remove('hidden');
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Cargar datos específicos de la sección
        switch(section) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'clientes':
                this.renderClientes();
                break;
            case 'campanias':
                this.renderCampanias();
                break;
            case 'segmentos':
                this.renderSegmentos();
                break;
            case 'reportes':
                this.renderReportes();
                break;
        }
    }

    async loadData() {
        try {
            const headers = {
                'X-Client-ID': 'pergola',
                'Content-Type': 'application/json'
            };
            
            const [clientesRes] = await Promise.all([
                fetch(`${this.apiUrl}/crm/33333333-3333-3333-3333-333333333331/customers`, { headers })
            ]);

            const clientesData = await clientesRes.json();
            this.clientes = clientesData.success ? clientesData.data.customers : [];
            this.campanias = []; // Por ahora vacío
            this.segmentos = []; // Por ahora vacío
            this.interacciones = []; // Por ahora vacío
            
            console.log('✅ CRM: Clientes cargados:', this.clientes.length);
        } catch (error) {
            console.error('Error cargando datos:', error);
            this.initDefaultData();
        }
    }

    initDefaultData() {
        this.clientes = [
            {
                id: 1,
                nombre: 'María González',
                email: 'maria@email.com',
                telefono: '+34123456789',
                fechaRegistro: '2024-01-15',
                ultimaVisita: '2024-08-28',
                totalGastado: 1250.50,
                frecuenciaVisitas: 12,
                segmento: 'VIP',
                preferencias: ['Comida italiana', 'Vinos tintos'],
                fechaNacimiento: '1985-05-20',
                estado: 'activo'
            },
            {
                id: 2,
                nombre: 'Carlos Rodríguez',
                email: 'carlos@email.com',
                telefono: '+34987654321',
                fechaRegistro: '2024-02-10',
                ultimaVisita: '2024-08-25',
                totalGastado: 680.30,
                frecuenciaVisitas: 8,
                segmento: 'Regular',
                preferencias: ['Comida mexicana', 'Cerveza'],
                fechaNacimiento: '1990-03-15',
                estado: 'activo'
            }
        ];

        this.campanias = [
            {
                id: 1,
                nombre: 'Promoción Verano 2024',
                tipo: 'promocional',
                estado: 'activa',
                fechaInicio: '2024-06-01',
                fechaFin: '2024-09-30',
                segmentoObjetivo: 'VIP',
                mensaje: 'Descuento especial del 20% en platos principales',
                alcance: 150,
                tasa_apertura: 85,
                tasa_conversion: 12
            }
        ];

        this.segmentos = [
            { id: 1, nombre: 'VIP', criterios: 'Gasto > 1000€ o Frecuencia > 10', clientes: 45 },
            { id: 2, nombre: 'Regular', criterios: 'Gasto 300-1000€ y Frecuencia 3-10', clientes: 128 },
            { id: 3, nombre: 'Ocasional', criterios: 'Gasto < 300€ o Frecuencia < 3', clientes: 89 }
        ];
    }

    renderDashboard() {
        this.updateStats();
        this.renderRecentInteractions();
        this.renderUpcomingTasks();
    }

    updateStats() {
        const stats = this.calculateStats();
        
        document.getElementById('totalClientes').textContent = stats.totalClientes;
        document.getElementById('clientesActivos').textContent = stats.clientesActivos;
        document.getElementById('campanasActivas').textContent = stats.campanasActivas;
        document.getElementById('conversionPromedio').textContent = stats.conversionPromedio + '%';

        // Actualizar gráficos
        this.renderClientesChart();
        this.renderCampaniasChart();
    }

    calculateStats() {
        return {
            totalClientes: this.clientes.length,
            clientesActivos: this.clientes.filter(c => c.estado === 'activo').length,
            campanasActivas: this.campanias.filter(c => c.estado === 'activa').length,
            conversionPromedio: this.campanias.reduce((acc, c) => acc + (c.tasa_conversion || 0), 0) / this.campanias.length || 0
        };
    }

    renderClientes() {
        const tbody = document.querySelector('#clientesTable tbody');
        if (!tbody) return;

        tbody.innerHTML = this.clientes.map(cliente => `
            <tr>
                <td>${cliente.nombre}</td>
                <td>${cliente.email}</td>
                <td>${cliente.telefono}</td>
                <td><span class="segmento segmento-${cliente.segmento.toLowerCase()}">${cliente.segmento}</span></td>
                <td>€${cliente.totalGastado.toFixed(2)}</td>
                <td>${cliente.frecuenciaVisitas}</td>
                <td>${this.formatDate(cliente.ultimaVisita)}</td>
                <td>
                    <button class="btn btn-secondary btn-editar-cliente" data-id="${cliente.id}">Editar</button>
                    <button class="btn btn-danger btn-eliminar-cliente" data-id="${cliente.id}">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    renderCampanias() {
        const container = document.getElementById('campaniasContainer');
        if (!container) return;

        container.innerHTML = this.campanias.map(campania => `
            <div class="campania-card">
                <div class="campania-header">
                    <h3>${campania.nombre}</h3>
                    <span class="estado estado-${campania.estado}">${campania.estado}</span>
                </div>
                <div class="campania-content">
                    <p><strong>Tipo:</strong> ${campania.tipo}</p>
                    <p><strong>Periodo:</strong> ${this.formatDate(campania.fechaInicio)} - ${this.formatDate(campania.fechaFin)}</p>
                    <p><strong>Segmento:</strong> ${campania.segmentoObjetivo}</p>
                    <p><strong>Mensaje:</strong> ${campania.mensaje}</p>
                </div>
                <div class="campania-stats">
                    <div class="stat">
                        <span class="stat-value">${campania.alcance}</span>
                        <span class="stat-label">Alcance</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value">${campania.tasa_apertura}%</span>
                        <span class="stat-label">Apertura</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value">${campania.tasa_conversion}%</span>
                        <span class="stat-label">Conversión</span>
                    </div>
                </div>
                <div class="campania-actions">
                    <button class="btn btn-primary btn-activar-campania" data-id="${campania.id}">
                        ${campania.estado === 'activa' ? 'Pausar' : 'Activar'}
                    </button>
                    <button class="btn btn-secondary">Editar</button>
                    <button class="btn btn-danger">Eliminar</button>
                </div>
            </div>
        `).join('');
    }

    renderSegmentos() {
        const container = document.getElementById('segmentosContainer');
        if (!container) return;

        container.innerHTML = this.segmentos.map(segmento => `
            <div class="segmento-card">
                <h3>${segmento.nombre}</h3>
                <p class="segmento-criterios">${segmento.criterios}</p>
                <div class="segmento-stats">
                    <span class="clientes-count">${segmento.clientes} clientes</span>
                </div>
                <div class="segmento-actions">
                    <button class="btn btn-primary">Ver Clientes</button>
                    <button class="btn btn-secondary">Editar</button>
                </div>
            </div>
        `).join('');
    }

    renderReportes() {
        this.renderClientesChart();
        this.renderCampaniasChart();
        this.renderSegmentosChart();
        this.renderRevenueChart();
    }

    renderClientesChart() {
        const ctx = document.getElementById('clientesChart');
        if (!ctx) return;

        const segmentosData = this.segmentos.map(s => s.clientes);
        const segmentosLabels = this.segmentos.map(s => s.nombre);

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: segmentosLabels,
                datasets: [{
                    data: segmentosData,
                    backgroundColor: ['#4F46E5', '#10B981', '#F59E0B']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Distribución por Segmentos'
                    }
                }
            }
        });
    }

    renderCampaniasChart() {
        const ctx = document.getElementById('campaniasChart');
        if (!ctx) return;

        const campaniasData = this.campanias.map(c => c.tasa_conversion);
        const campaniasLabels = this.campanias.map(c => c.nombre);

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: campaniasLabels,
                datasets: [{
                    label: 'Tasa de Conversión (%)',
                    data: campaniasData,
                    backgroundColor: '#4F46E5'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Rendimiento de Campañas'
                    }
                }
            }
        });
    }

    async handleClienteSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const cliente = {
            nombre: formData.get('nombre'),
            email: formData.get('email'),
            telefono: formData.get('telefono'),
            fechaNacimiento: formData.get('fechaNacimiento'),
            preferencias: formData.get('preferencias')?.split(',').map(p => p.trim()) || [],
            segmento: this.calculateSegmento(0, 0), // Se calculará basado en historial
            fechaRegistro: new Date().toISOString().split('T')[0],
            ultimaVisita: null,
            totalGastado: 0,
            frecuenciaVisitas: 0,
            estado: 'activo'
        };

        try {
            const response = await fetch(`${this.apiUrl}/crm/clientes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cliente)
            });

            if (response.ok) {
                const nuevoCliente = await response.json();
                this.clientes.push(nuevoCliente);
                this.renderClientes();
                this.updateStats();
                e.target.reset();
                this.showNotification('Cliente agregado exitosamente', 'success');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showNotification('Error al agregar cliente', 'error');
        }
    }

    async handleCampaniaSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const campania = {
            nombre: formData.get('nombre'),
            tipo: formData.get('tipo'),
            segmentoObjetivo: formData.get('segmentoObjetivo'),
            mensaje: formData.get('mensaje'),
            fechaInicio: formData.get('fechaInicio'),
            fechaFin: formData.get('fechaFin'),
            estado: 'borrador',
            alcance: 0,
            tasa_apertura: 0,
            tasa_conversion: 0
        };

        try {
            const response = await fetch(`${this.apiUrl}/crm/campanias`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(campania)
            });

            if (response.ok) {
                const nuevaCampania = await response.json();
                this.campanias.push(nuevaCampania);
                this.renderCampanias();
                this.updateStats();
                e.target.reset();
                this.showNotification('Campaña creada exitosamente', 'success');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showNotification('Error al crear campaña', 'error');
        }
    }

    calculateSegmento(totalGastado, frecuencia) {
        if (totalGastado > 1000 || frecuencia > 10) return 'VIP';
        if (totalGastado >= 300 && frecuencia >= 3) return 'Regular';
        return 'Ocasional';
    }

    filterClientes(searchTerm) {
        const filteredClientes = this.clientes.filter(cliente => 
            cliente.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            cliente.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
        this.renderFilteredClientes(filteredClientes);
    }

    renderFilteredClientes(clientes) {
        const tbody = document.querySelector('#clientesTable tbody');
        if (!tbody) return;

        tbody.innerHTML = clientes.map(cliente => `
            <tr>
                <td>${cliente.nombre}</td>
                <td>${cliente.email}</td>
                <td>${cliente.telefono}</td>
                <td><span class="segmento segmento-${cliente.segmento.toLowerCase()}">${cliente.segmento}</span></td>
                <td>€${cliente.totalGastado.toFixed(2)}</td>
                <td>${cliente.frecuenciaVisitas}</td>
                <td>${this.formatDate(cliente.ultimaVisita)}</td>
                <td>
                    <button class="btn btn-secondary btn-editar-cliente" data-id="${cliente.id}">Editar</button>
                    <button class="btn btn-danger btn-eliminar-cliente" data-id="${cliente.id}">Eliminar</button>
                </td>
            </tr>
        `).join('');
    }

    async exportData(format) {
        try {
            const data = {
                clientes: this.clientes,
                campanias: this.campanias,
                segmentos: this.segmentos
            };

            const response = await fetch(`${this.apiUrl}/crm/export`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data, format })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `crm_export_${new Date().toISOString().split('T')[0]}.${format}`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                this.showNotification('Datos exportados exitosamente', 'success');
            }
        } catch (error) {
            console.error('Error al exportar:', error);
            this.showNotification('Error al exportar datos', 'error');
        }
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('es-ES');
    }

    renderRecentInteractions() {
        const container = document.getElementById('recentInteractions');
        if (!container) return;

        const recentInteractions = [
            { cliente: 'María González', tipo: 'Email abierto', fecha: '2024-08-30', campania: 'Promoción Verano' },
            { cliente: 'Carlos Rodríguez', tipo: 'Visita restaurante', fecha: '2024-08-29', campania: null }
        ];

        container.innerHTML = recentInteractions.map(interaction => `
            <div class="interaction-item">
                <div class="interaction-info">
                    <span class="cliente-name">${interaction.cliente}</span>
                    <span class="interaction-type">${interaction.tipo}</span>
                    ${interaction.campania ? `<span class="campania-name">${interaction.campania}</span>` : ''}
                </div>
                <span class="interaction-date">${this.formatDate(interaction.fecha)}</span>
            </div>
        `).join('');
    }

    renderUpcomingTasks() {
        const container = document.getElementById('upcomingTasks');
        if (!container) return;

        const tasks = [
            { tarea: 'Revisar campaña de verano', fecha: '2024-09-02', prioridad: 'alta' },
            { tarea: 'Actualizar segmentación de clientes', fecha: '2024-09-05', prioridad: 'media' },
            { tarea: 'Preparar reporte mensual', fecha: '2024-09-10', prioridad: 'baja' }
        ];

        container.innerHTML = tasks.map(task => `
            <div class="task-item">
                <div class="task-info">
                    <span class="task-name">${task.tarea}</span>
                    <span class="priority priority-${task.prioridad}">${task.prioridad}</span>
                </div>
                <span class="task-date">${this.formatDate(task.fecha)}</span>
            </div>
        `).join('');
    }
}

// Inicializar CRM cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    window.crmSystem = new CRMAdvanced();
});

// Estilos adicionales para notificaciones
const style = document.createElement('style');
style.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    }
    
    .notification.success {
        background-color: #10B981;
    }
    
    .notification.error {
        background-color: #EF4444;
    }
    
    .notification.show {
        transform: translateX(0);
    }
`;
document.head.appendChild(style);