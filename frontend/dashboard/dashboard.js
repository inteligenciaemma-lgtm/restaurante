// Dashboard JavaScript
class Dashboard {
    constructor() {
        this.charts = {};
        this.refreshInterval = null;
        this.init();
    }

    async init() {
        console.log('🚀 Inicializando Dashboard...');
        
        this.updateModeIndicator();
        await this.loadDashboardData();
        this.setupRefreshInterval();
        
        console.log('✅ Dashboard inicializado correctamente');
    }

    updateModeIndicator() {
        const indicator = document.getElementById('modeIndicator');
        const text = document.getElementById('modeText');
        
        if (APIClient.MOCK_MODE) {
            indicator.className = 'mode-indicator mock';
            text.textContent = 'MODO MOCK';
        } else {
            indicator.className = 'mode-indicator live';
            text.textContent = 'DATOS REALES';
        }
    }

    async loadDashboardData() {
        this.showLoading(true);
        
        try {
            // Cargar datos en paralelo
            const [statsData, chartsData] = await Promise.all([
                APIClient.get('/api/dashboard/stats'),
                APIClient.get('/api/dashboard/charts')
            ]);

            // Actualizar estadísticas
            this.updateStats(statsData);
            
            // Actualizar tablas
            this.updateTopProducts(statsData.topProducts);
            this.updateLowStock(statsData.lowStock);
            this.updateRecentActivity(statsData.recentActivity);
            
            // Actualizar gráficos
            this.updateCharts(chartsData);

            console.log('✅ Datos del dashboard cargados correctamente');
            
        } catch (error) {
            console.error('❌ Error cargando datos del dashboard:', error);
            this.showError('Error al cargar los datos del dashboard');
        } finally {
            this.showLoading(false);
        }
    }

    updateStats(data) {
        // Actualizar valores con animación
        this.animateValue('totalRevenue', 0, data.totalRevenue, true);
        this.animateValue('todayRevenue', 0, data.todayRevenue, true);
        this.animateValue('inventoryAlerts', 0, data.inventoryAlerts);
        this.animateValue('ordersToday', 0, data.ordersToday);
    }

    animateValue(elementId, start, end, isCurrency = false) {
        const element = document.getElementById(elementId);
        const duration = 1000; // 1 segundo
        const increment = (end - start) / (duration / 16); // 60 FPS
        let current = start;

        const animate = () => {
            current += increment;
            
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
            }

            if (isCurrency) {
                element.textContent = APIClient.formatCurrency(current);
            } else {
                element.textContent = Math.floor(current);
            }

            if (current !== end) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    updateTopProducts(products) {
        const tbody = document.getElementById('topProductsBody');
        tbody.innerHTML = '';

        products.forEach((product, index) => {
            const row = document.createElement('tr');
            const trend = this.getTrendIcon(index);
            
            row.innerHTML = `
                <td>
                    <strong>${product.item_name}</strong>
                </td>
                <td>
                    <span style="font-weight: 600; color: #2d3748;">
                        ${product.total_sold}
                    </span>
                </td>
                <td>${trend}</td>
            `;
            
            tbody.appendChild(row);
        });
    }

    updateLowStock(lowStockItems) {
        const tbody = document.getElementById('lowStockBody');
        tbody.innerHTML = '';

        lowStockItems.forEach(item => {
            const row = document.createElement('tr');
            const status = this.getStockStatus(item.quantity, item.min_stock);
            
            row.innerHTML = `
                <td>
                    <strong>${item.name}</strong>
                </td>
                <td style="font-weight: 600;">
                    ${item.quantity}
                </td>
                <td style="color: #718096;">
                    ${item.min_stock}
                </td>
                <td>
                    <span class="status-badge ${status.class}">
                        ${status.text}
                    </span>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    updateRecentActivity(activities) {
        const tbody = document.getElementById('recentActivityBody');
        tbody.innerHTML = '';

        activities.forEach(activity => {
            const row = document.createElement('tr');
            const activityClass = activity.type === 'order' ? 'activity-order' : 'activity-inventory';
            const amountDisplay = activity.type === 'order' 
                ? APIClient.formatCurrency(activity.amount)
                : activity.amount;
            
            row.innerHTML = `
                <td>
                    <span class="activity-type ${activityClass}">
                        ${activity.type === 'order' ? '🛒 Orden' : '📦 Inventario'}
                    </span>
                </td>
                <td style="font-weight: 600; color: #4a5568;">
                    #${activity.id}
                </td>
                <td style="font-weight: 600;">
                    ${amountDisplay}
                </td>
                <td style="color: #718096;">
                    ${APIClient.formatDate(activity.created_at)}
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    updateCharts(chartsData) {
        // Destruir gráficos existentes
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });

        // Crear gráfico de ventas
        this.createSalesChart(chartsData.salesChart);
        
        // Crear gráfico de inventario
        this.createInventoryChart(chartsData.inventoryChart);
    }

    createSalesChart(salesData) {
        const ctx = document.getElementById('salesChart').getContext('2d');
        
        const labels = salesData.map(item => {
            const date = new Date(item.date);
            return date.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
        });
        
        const data = salesData.map(item => parseFloat(item.daily_sales));

        this.charts.sales = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Ventas Diarias',
                    data: data,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(45, 55, 72, 0.9)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#667eea',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                return `Ventas: ${APIClient.formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            callback: function(value) {
                                return APIClient.formatCurrency(value);
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    createInventoryChart(inventoryData) {
        const ctx = document.getElementById('inventoryChart').getContext('2d');
        
        const labels = inventoryData.map(item => item.category);
        const data = inventoryData.map(item => parseFloat(item.value));
        
        // Colores dinámicos
        const colors = [
            '#667eea', '#764ba2', '#f093fb', '#f5576c',
            '#4facfe', '#00f2fe', '#43e97b', '#38f9d7'
        ];

        this.charts.inventory = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Valor de Inventario',
                    data: data,
                    backgroundColor: colors.slice(0, labels.length),
                    borderWidth: 0,
                    hoverBorderWidth: 2,
                    hoverBorderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '50%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(45, 55, 72, 0.9)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#667eea',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const category = context.label;
                                const value = APIClient.formatCurrency(context.parsed);
                                const dataset = context.dataset.data;
                                const total = dataset.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                
                                return `${category}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Utilidades
    getTrendIcon(index) {
        const trends = ['🔥', '⬆️', '➡️', '⬇️', '📉'];
        return trends[index] || '➡️';
    }

    getStockStatus(quantity, minStock) {
        if (quantity <= 0) {
            return { class: 'status-out', text: 'Sin Stock' };
        } else if (quantity <= minStock) {
            return { class: 'status-critical', text: 'Crítico' };
        } else if (quantity <= minStock * 1.5) {
            return { class: 'status-low', text: 'Bajo' };
        }
        return { class: 'status-ok', text: 'Normal' };
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        overlay.style.display = show ? 'flex' : 'none';
    }

    showError(message) {
        // Implementar notificación de error
        console.error(message);
        alert(message); // Temporal - implementar toast notifications
    }

    setupRefreshInterval() {
        // Auto-refresh cada 5 minutos
        this.refreshInterval = setInterval(() => {
            this.loadDashboardData();
        }, 300000);
    }

    // Métodos públicos para el HTML
    async refresh() {
        console.log('🔄 Actualizando dashboard...');
        await this.loadDashboardData();
    }

    exportChart(chartType) {
        const chart = this.charts[chartType];
        if (chart) {
            const link = document.createElement('a');
            link.download = `${chartType}-chart-${new Date().toISOString().split('T')[0]}.png`;
            link.href = chart.toBase64Image();
            link.click();
            
            console.log(`📊 Gráfico ${chartType} exportado`);
        }
    }

    // Navegación
    goToPos() {
        window.location.href = '../pos.html';
    }

    goToInventory() {
        window.location.href = '../inventario-enhanced/inventario.html';
    }

    goToReports() {
        window.location.href = '../reportes-advanced/reportes.html';
    }

    goToCRM() {
        window.location.href = '../crm.html';
    }

    // Cleanup
    destroy() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
        
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
    }
}

// Instancia global
let dashboard;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new Dashboard();
});

// Cleanup al salir de la página
window.addEventListener('beforeunload', () => {
    if (dashboard) {
        dashboard.destroy();
    }
});