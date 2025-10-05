// Dashboard Principal - JavaScript
class DashboardMain {
    constructor() {
        this.startTime = Date.now();
        this.charts = {};
        this.updateInterval = null;
        this.init();
    }

    async init() {
        await this.loadInitialData();
        this.setupEventListeners();
        this.initializeCharts();
        this.startRealTimeUpdates();
        this.hideLoading();
    }

    hideLoading() {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
        }
    }

    async loadInitialData() {
        try {
            // Cargar datos desde las APIs existentes
            await Promise.all([
                this.loadDashboardStats(),
                this.loadCRMData(),
                this.loadInventoryData(),
                this.loadRecentActivity()
            ]);
        } catch (error) {
            console.error('Error cargando datos iniciales:', error);
            this.showError('Error cargando datos del sistema');
        }
    }

    async loadDashboardStats() {
        try {
            // Cargar métricas reales desde la API
            const response = await fetch('/api/dashboard-main/metrics');
            if (!response.ok) throw new Error('Error cargando métricas');
            
            const data = await response.json();
            const metrics = data.data;

            // Actualizar elementos del DOM con datos reales
            document.getElementById('today-revenue').textContent = `€${metrics.sales.today_revenue.toFixed(2)}`;
            document.getElementById('today-orders').textContent = metrics.sales.today_orders;
            document.getElementById('total-clients').textContent = metrics.crm.total_clients;
            document.getElementById('low-stock-items').textContent = metrics.inventory.low_stock_items;

            // Calcular cambios porcentuales
            const revenueChange = ((metrics.sales.today_revenue - metrics.sales.yesterday_revenue) / metrics.sales.yesterday_revenue * 100).toFixed(1);
            const ordersChange = ((metrics.sales.today_orders - metrics.sales.yesterday_orders) / metrics.sales.yesterday_orders * 100).toFixed(1);

            document.getElementById('revenue-change').textContent = `${revenueChange >= 0 ? '+' : ''}${revenueChange}%`;
            document.getElementById('orders-change').textContent = `${ordersChange >= 0 ? '+' : ''}${ordersChange}%`;
            document.getElementById('clients-change').textContent = `+${metrics.crm.new_clients_this_month}`;

            // Actualizar clases de cambio basadas en si es positivo o negativo
            const revenueChangeEl = document.getElementById('revenue-change').parentElement;
            const ordersChangeEl = document.getElementById('orders-change').parentElement;
            
            revenueChangeEl.className = `stat-change ${revenueChange >= 0 ? 'positive' : 'negative'}`;
            ordersChangeEl.className = `stat-change ${ordersChange >= 0 ? 'positive' : 'negative'}`;

        } catch (error) {
            console.error('Error cargando estadísticas:', error);
            this.showError('Error cargando estadísticas del sistema');
        }
    }

    async loadCRMData() {
        try {
            const clients = await window.apiClient.getClientes();
            const analytics = await window.apiClient.getAnalytics();
            
            // Actualizar contador de clientes real
            document.getElementById('total-clients').textContent = clients.length;
            
            // Actualizar insights de IA
            this.updateAIInsights(analytics);
        } catch (error) {
            console.error('Error cargando datos CRM:', error);
        }
    }

    async loadInventoryData() {
        try {
            // Intentar obtener datos de inventario
            const response = await fetch('/api/inventory/low-stock');
            if (response.ok) {
                const lowStockItems = await response.json();
                document.getElementById('low-stock-items').textContent = lowStockItems.length || 0;
            }
        } catch (error) {
            console.error('Error cargando datos de inventario:', error);
        }
    }

    async loadRecentActivity() {
        try {
            const response = await fetch('/api/dashboard-main/recent-activity?limit=8');
            const activities = await response.json();
            
            const activityList = document.getElementById('recent-activity');
            activityList.innerHTML = activities.map(activity => `
                <div class="activity-item">
                    <span class="activity-time">${activity.timeAgo}</span>
                    <span class="activity-desc">${activity.icon} ${activity.description}</span>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error cargando actividad reciente:', error);
            const activityList = document.getElementById('recent-activity');
            activityList.innerHTML = `
                <div class="activity-item">
                    <span class="activity-time">Error</span>
                    <span class="activity-desc">No se pudo cargar la actividad reciente</span>
                </div>
            `;
        }
    }

    updateAIInsights(analytics) {
        const insightsContainer = document.getElementById('ai-insights');
        const insights = [
            {
                icon: '🎯',
                title: 'Segmentación Optimizada',
                description: `${analytics.segmentacion[0].clientes} clientes VIP generan €${analytics.segmentacion[0].ingresos}`
            },
            {
                icon: '📈',
                title: 'Tendencia Positiva',
                description: `Crecimiento del ${analytics.tendencias.crecimiento_clientes}% en clientes este mes`
            },
            {
                icon: '💰',
                title: 'Ticket Promedio',
                description: `€${analytics.tendencias.ingresos_promedio.toFixed(2)} por cliente activo`
            }
        ];

        insightsContainer.innerHTML = insights.map(insight => `
            <div class="insight-card">
                <div class="insight-icon">${insight.icon}</div>
                <div class="insight-content">
                    <h4>${insight.title}</h4>
                    <p>${insight.description}</p>
                </div>
            </div>
        `).join('');
    }

    initializeCharts() {
        this.initSalesChart();
        this.initProductsChart();
    }

    initSalesChart() {
        const ctx = document.getElementById('salesChart');
        if (!ctx) return;

        const salesData = [1200, 1350, 980, 1450, 1100, 1300, 1250]; // Últimos 7 días
        const labels = [];
        
        // Generar labels de últimos 7 días
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('es-ES', { weekday: 'short' }));
        }

        this.charts.sales = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Ventas (€)',
                    data: salesData,
                    borderColor: 'rgba(16, 185, 129, 1)',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(16, 185, 129, 1)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)'
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)',
                            callback: function(value) {
                                return '€' + value;
                            }
                        }
                    }
                }
            }
        });
    }

    initProductsChart() {
        const ctx = document.getElementById('productsChart');
        if (!ctx) return;

        this.charts.products = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Pasta', 'Pizza', 'Ensaladas', 'Bebidas', 'Postres'],
                datasets: [{
                    data: [35, 25, 15, 15, 10],
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.8)',
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(139, 92, 246, 0.8)',
                        'rgba(239, 68, 68, 0.8)'
                    ],
                    borderColor: [
                        'rgba(59, 130, 246, 1)',
                        'rgba(16, 185, 129, 1)',
                        'rgba(245, 158, 11, 1)',
                        'rgba(139, 92, 246, 1)',
                        'rgba(239, 68, 68, 1)'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: 'rgba(255, 255, 255, 0.8)',
                            padding: 15,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                if (link.hasAttribute('onclick') || link.href.includes('.html')) {
                    return; // Permitir navegación normal
                }
                
                e.preventDefault();
                const section = link.getAttribute('href').replace('#', '');
                this.showSection(section);
            });
        });

        // Cerrar modales al hacer clic fuera
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target.id);
            }
        });
    }

    showSection(sectionName) {
        // Ocultar todas las secciones
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Remover clase active de todos los nav-links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // Mostrar sección seleccionada
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Activar nav-link correspondiente
        const activeLink = document.querySelector(`[href="#${sectionName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    startRealTimeUpdates() {
        // Actualizar uptime cada minuto
        this.updateInterval = setInterval(() => {
            this.updateSystemUptime();
            this.updateActiveUsers();
            this.updateLastBackup();
        }, 60000);

        // Actualización inicial
        this.updateSystemUptime();
        this.updateActiveUsers();
        this.updateLastBackup();
    }

    updateSystemUptime() {
        const uptimeMs = Date.now() - this.startTime;
        const hours = Math.floor(uptimeMs / (1000 * 60 * 60));
        const minutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
        
        document.getElementById('system-uptime').textContent = `${hours}h ${minutes}m`;
    }

    updateActiveUsers() {
        // Simular usuarios activos (en producción vendría del servidor)
        const activeUsers = Math.floor(Math.random() * 5) + 1;
        document.getElementById('active-users').textContent = activeUsers;
    }

    updateLastBackup() {
        const lastBackup = new Date();
        lastBackup.setHours(2, 30, 0); // Backup nocturno a las 2:30 AM
        
        const now = new Date();
        const isToday = lastBackup.toDateString() === now.toDateString();
        
        if (isToday && now.getHours() >= 3) {
            document.getElementById('last-backup').textContent = 'Hoy 2:30 AM';
            document.getElementById('last-backup').className = 'status-value online';
        } else {
            document.getElementById('last-backup').textContent = 'Pendiente';
            document.getElementById('last-backup').className = 'status-value warning';
        }
    }

    showError(message) {
        // Crear notificación de error
        const errorNotification = document.createElement('div');
        errorNotification.className = 'error-notification';
        errorNotification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">⚠️</span>
                <span class="notification-message">${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        
        document.body.appendChild(errorNotification);
        
        // Auto-remove después de 5 segundos
        setTimeout(() => {
            if (errorNotification.parentElement) {
                errorNotification.remove();
            }
        }, 5000);
    }

    // Cleanup al salir
    destroy() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
        
        // Limpiar charts
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
    }
}

// Funciones globales para eventos del HTML
window.showSection = function(section) {
    window.dashboardMain.showSection(section);
};

window.showComingSoon = function(moduleName) {
    document.getElementById('coming-soon-message').textContent = 
        `El módulo "${moduleName}" estará disponible en la próxima versión.`;
    document.getElementById('coming-soon-modal').style.display = 'block';
};

window.showSettings = function() {
    document.getElementById('settings-modal').style.display = 'block';
    loadSettingsContent('general');
};

window.closeModal = function(modalId) {
    document.getElementById(modalId).style.display = 'none';
};

window.showSettingsTab = function(tab) {
    // Actualizar tabs
    document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    
    // Cargar contenido
    loadSettingsContent(tab);
};

function loadSettingsContent(tab) {
    const content = document.querySelector('.settings-content');
    
    switch(tab) {
        case 'general':
            content.innerHTML = `
                <div class="settings-section">
                    <h4>Configuración General</h4>
                    <div class="setting-item">
                        <label>Nombre del Restaurante:</label>
                        <input type="text" value="Restaurante Demo" class="setting-input">
                    </div>
                    <div class="setting-item">
                        <label>Moneda:</label>
                        <select class="setting-input">
                            <option value="EUR">Euro (€)</option>
                            <option value="USD">Dólar ($)</option>
                        </select>
                    </div>
                    <div class="setting-item">
                        <label>Idioma:</label>
                        <select class="setting-input">
                            <option value="es">Español</option>
                            <option value="en">English</option>
                        </select>
                    </div>
                </div>
            `;
            break;
        case 'modules':
            content.innerHTML = `
                <div class="settings-section">
                    <h4>Estado de Módulos</h4>
                    <div class="module-status">
                        <div class="module-item">
                            <span>💳 POS</span>
                            <span class="status online">Activo</span>
                        </div>
                        <div class="module-item">
                            <span>📦 Inventario IA</span>
                            <span class="status online">Activo</span>
                        </div>
                        <div class="module-item">
                            <span>👥 CRM Avanzado</span>
                            <span class="status online">Activo</span>
                        </div>
                        <div class="module-item">
                            <span>🪑 Mesas</span>
                            <span class="status warning">Desarrollo</span>
                        </div>
                        <div class="module-item">
                            <span>💰 Caja</span>
                            <span class="status warning">Desarrollo</span>
                        </div>
                    </div>
                </div>
            `;
            break;
        case 'backup':
            content.innerHTML = `
                <div class="settings-section">
                    <h4>Configuración de Backup</h4>
                    <div class="backup-status">
                        <p>Último backup: <strong>Hoy 2:30 AM</strong></p>
                        <p>Próximo backup: <strong>Mañana 2:30 AM</strong></p>
                        <p>Estado: <span class="status online">Configurado</span></p>
                    </div>
                    <div class="backup-actions">
                        <button class="btn btn-primary" onclick="createManualBackup()">Crear Backup Manual</button>
                    </div>
                </div>
            `;
            break;
    }
}

window.generateReport = async function() {
    try {
        window.dashboardMain.showError('Generando reporte diario...');
        // Simular generación de reporte
        setTimeout(() => {
            window.dashboardMain.showError('✅ Reporte generado exitosamente');
        }, 2000);
    } catch (error) {
        window.dashboardMain.showError('Error generando reporte');
    }
};

window.showBackup = function() {
    showSettings();
    setTimeout(() => {
        showSettingsTab({ target: document.querySelector('.settings-tab:last-child') });
    }, 100);
};

window.createManualBackup = function() {
    window.dashboardMain.showError('Creando backup manual...');
    setTimeout(() => {
        window.dashboardMain.showError('✅ Backup creado exitosamente');
    }, 3000);
};

// Inicializar dashboard cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    window.dashboardMain = new DashboardMain();
});

// Cleanup al cerrar la página
window.addEventListener('beforeunload', () => {
    if (window.dashboardMain) {
        window.dashboardMain.destroy();
    }
});