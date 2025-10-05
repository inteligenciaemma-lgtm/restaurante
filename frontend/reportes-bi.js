// =====================================================
// REPORTES AVANZADOS BI - JAVASCRIPT COMPLETO
// =====================================================

class AdvancedReportsSystem {
    constructor() {
        this.clientId = '33333333-3333-3333-3333-333333333331';
        this.currentPeriod = 30;
        this.customStartDate = null;
        this.customEndDate = null;
        this.charts = {};
        this.reportData = {
            summary: null,
            financial: null,
            products: null,
            inventory: null,
            customers: null
        };
        
        this.init();
    }
    
    async init() {
        await this.showLoading();
        this.setupEventListeners();
        await this.loadAllReports();
        this.setupCharts();
        await this.hideLoading();
        
        // Auto-refresh every 5 minutes
        setInterval(() => {
            this.refreshAllReports();
        }, 300000);
    }
    
    async showLoading() {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.remove('hidden');
        }
        return new Promise(resolve => setTimeout(resolve, 1500));
    }
    
    async hideLoading() {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
        }
    }
    
    setupEventListeners() {
        // Modal close events
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal') || e.target.classList.contains('modal-close')) {
                this.closeModal(e.target.closest('.modal')?.id);
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.refreshAllReports();
            }
        });
        
        // Set default dates
        const today = new Date().toISOString().split('T')[0];
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            .toISOString().split('T')[0];
        
        document.getElementById('start-date').value = thirtyDaysAgo;
        document.getElementById('end-date').value = today;
    }
    
    async loadAllReports() {
        try {
            console.log('📊 Loading all BI reports...');
            
            // Load reports in parallel for better performance
            const promises = [
                this.loadExecutiveSummary(),
                this.loadFinancialReport(),
                this.loadProductsReport(),
                this.loadInventoryReport(),
                this.loadCustomersReport()
            ];
            
            await Promise.all(promises);
            
            console.log('✅ All BI reports loaded successfully');
            this.renderAllData();
            
        } catch (error) {
            console.error('❌ Error loading BI reports:', error);
            this.showToast('Error al cargar reportes - usando datos de ejemplo', 'warning');
            this.loadMockData();
            this.renderAllData();
        }
    }
    
    async loadExecutiveSummary() {
        try {
            const response = await fetch(`/api/reports/${this.clientId}/dashboard`, {
                headers: { 
                    'X-Client-ID': 'pergola',
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.reportData.summary = result.data;
                    console.log('✅ Executive summary loaded:', result.data);
                    this.updateExecutiveSummary();
                }
            }
        } catch (error) {
            console.error('Error loading executive summary:', error);
        }
    }
    
    async loadFinancialReport() {
        try {
            let url;
            if (this.customStartDate && this.customEndDate) {
                url = `/api/reports/financial/${this.clientId}?startDate=${this.customStartDate}&endDate=${this.customEndDate}`;
            } else {
                const endDate = new Date().toISOString().split('T')[0];
                const startDate = new Date(Date.now() - this.currentPeriod * 24 * 60 * 60 * 1000)
                    .toISOString().split('T')[0];
                url = `/api/reports/financial/${this.clientId}?startDate=${startDate}&endDate=${endDate}`;
            }
            
            const response = await fetch(url, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.reportData.financial = result.data;
                    console.log('✅ Financial report loaded');
                }
            }
        } catch (error) {
            console.error('Error loading financial report:', error);
        }
    }
    
    async loadProductsReport() {
        try {
            const response = await fetch(`/api/reports/products/${this.clientId}?days=${this.currentPeriod}`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.reportData.products = result.data;
                    console.log('✅ Products report loaded');
                }
            }
        } catch (error) {
            console.error('Error loading products report:', error);
        }
    }
    
    async loadInventoryReport() {
        try {
            const response = await fetch(`/api/reports/inventory/${this.clientId}`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.reportData.inventory = result.data;
                    console.log('✅ Inventory report loaded');
                }
            }
        } catch (error) {
            console.error('Error loading inventory report:', error);
        }
    }
    
    async loadCustomersReport() {
        try {
            const response = await fetch(`/api/reports/customers/${this.clientId}`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.reportData.customers = result.data;
                    console.log('✅ Customers report loaded');
                }
            }
        } catch (error) {
            console.error('Error loading customers report:', error);
        }
    }
    
    loadMockData() {
        // Fallback mock data for demonstration
        this.reportData = {
            summary: {
                period: `${this.currentPeriod} días`,
                overview: {
                    totalRevenue: 125000,
                    totalOrders: 485,
                    averageOrderValue: 257.73,
                    profitMargin: 24.5,
                    inventoryValue: 45000,
                    lowStockItems: 3,
                    bestSellingProduct: 'Pizza Margherita',
                    peakHour: '20:00',
                    bestDay: 'Viernes'
                },
                trends: {
                    dailyAverageRevenue: 4167,
                    inventoryTurnover: 0.75,
                    orderGrowth: 15.2
                },
                recommendations: this.generateMockRecommendations()
            },
            financial: {
                summary: {
                    totalRevenue: 125000,
                    totalOrders: 485,
                    averageOrderValue: 257.73,
                    profitMargin: 24.5
                },
                dailySales: this.generateMockDailySales()
            },
            products: {
                topPerformers: this.generateMockTopProducts(),
                noSalesProducts: [],
                summary: {
                    productsWithSales: 28,
                    totalProductsTracked: 35
                }
            },
            inventory: {
                summary: {
                    totalValue: 45000,
                    lowStockCount: 3,
                    turnoverRate: 75
                }
            },
            customers: {
                insights: {
                    peakHour: '20:00',
                    bestDay: 'Viernes'
                }
            }
        };
    }
    
    generateMockRecommendations() {
        return [
            {
                type: 'financial',
                priority: 'medium',
                title: 'Optimizar costos de ingredientes',
                message: 'Se detectó un aumento del 8% en costos. Revisa proveedores alternativos.',
                action: 'Analizar estructura de costos'
            },
            {
                type: 'inventory',
                priority: 'high',
                title: 'Reabastecer productos críticos',
                message: '3 productos están por debajo del stock mínimo.',
                action: 'Revisar alertas de inventario'
            },
            {
                type: 'operations',
                priority: 'low',
                title: 'Aprovechar horarios pico',
                message: 'Los viernes a las 20:00 muestran la mayor demanda.',
                action: 'Ajustar personal y promociones'
            }
        ];
    }
    
    generateMockDailySales() {
        const sales = [];
        for (let i = this.currentPeriod - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            
            sales.push({
                date: date.toISOString().split('T')[0],
                daily_revenue: 3000 + Math.random() * 2000,
                orders: 15 + Math.floor(Math.random() * 10)
            });
        }
        return sales;
    }
    
    generateMockTopProducts() {
        return [
            { name: 'Pizza Margherita', sales: 145, revenue: 2175 },
            { name: 'Lasagna Bolognesa', sales: 98, revenue: 1960 },
            { name: 'Pasta Carbonara', sales: 87, revenue: 1305 },
            { name: 'Risotto Funghi', sales: 76, revenue: 1520 },
            { name: 'Tiramisu', sales: 54, revenue: 540 }
        ];
    }
    
    renderAllData() {
        this.updateExecutiveSummary();
        this.updateFinancialMetrics();
        this.updateProductsData();
        this.updateInventoryData();
        this.updateCustomersData();
        this.updateRecommendations();
    }
    
    updateExecutiveSummary() {
        if (!this.reportData.summary) return;
        
        // Adaptar a estructura real del API: { today: {orders, sales, averageTicket}, month: {...} }
        const today = this.reportData.summary.today || {orders: 0, sales: 0, averageTicket: 0};
        const month = this.reportData.summary.month || {orders: 0, sales: 0, activeDays: 0};
        
        // Update summary cards con datos reales
        document.getElementById('total-revenue').textContent = 
            this.formatCurrency(today.sales);
        document.getElementById('total-orders').textContent = 
            today.orders.toLocaleString();
        document.getElementById('profit-margin').textContent = 
            `${month.sales > 0 ? ((month.sales * 0.25) / month.sales * 100).toFixed(1) : 0}%`;
        document.getElementById('performance-score').textContent = 
            this.calculatePerformanceScore({totalOrders: today.orders, totalRevenue: today.sales}).toString();
        
        // Update details con datos reales
        document.getElementById('daily-average').textContent = 
            `Promedio: ${this.formatCurrency(month.activeDays > 0 ? month.sales / month.activeDays : 0)}/día`;
        document.getElementById('avg-order-value').textContent = 
            `Ticket promedio: ${this.formatCurrency(today.averageTicket)}`;
        // Calcular ganancia estimada (25% del total de ventas)
        const estimatedProfit = today.sales * 0.25;
        document.getElementById('profit-amount').textContent = 
            `${this.formatCurrency(estimatedProfit)} ganancia neta`;
        
        // Update trend indicators (por ahora usar datos ficticios)
        const orderGrowth = 0;
        const revenueGrowthElement = document.getElementById('revenue-trend');
        const ordersGrowthElement = document.getElementById('orders-trend');
        
        if (revenueGrowthElement) {
            revenueGrowthElement.textContent = `${orderGrowth > 0 ? '+' : ''}${orderGrowth.toFixed(1)}%`;
            revenueGrowthElement.className = `trend-indicator ${orderGrowth >= 0 ? '' : 'negative'}`;
        }
        
        if (ordersGrowthElement) {
            ordersGrowthElement.textContent = `${orderGrowth > 0 ? '+' : ''}${orderGrowth.toFixed(1)}%`;
            ordersGrowthElement.className = `trend-indicator ${orderGrowth >= 0 ? '' : 'negative'}`;
        }
        
        // Update profit status
        const profitStatus = document.getElementById('profit-status');
        if (profitStatus) {
            if (overview.profitMargin >= 25) {
                profitStatus.textContent = 'Excelente';
                profitStatus.className = 'profit-status';
            } else if (overview.profitMargin >= 20) {
                profitStatus.textContent = 'Bueno';
                profitStatus.className = 'profit-status';
            } else {
                profitStatus.textContent = 'Mejorar';
                profitStatus.className = 'profit-status warning';
            }
        }
        
        // Update performance grade
        const performanceGrade = document.getElementById('performance-grade');
        const score = this.calculatePerformanceScore(overview);
        if (performanceGrade) {
            if (score >= 90) performanceGrade.textContent = 'A+';
            else if (score >= 85) performanceGrade.textContent = 'A';
            else if (score >= 80) performanceGrade.textContent = 'B+';
            else if (score >= 75) performanceGrade.textContent = 'B';
            else if (score >= 70) performanceGrade.textContent = 'C+';
            else performanceGrade.textContent = 'C';
        }
    }
    
    updateFinancialMetrics() {
        if (!this.reportData.financial) return;
        
        const financial = this.reportData.financial;
        const totalRevenue = financial.summary.totalRevenue;
        const estimatedExpenses = totalRevenue * (1 - financial.summary.profitMargin / 100);
        
        // Update revenue vs expenses bar
        const revenueBar = document.getElementById('revenue-bar');
        const expensesBar = document.getElementById('expenses-bar');
        const revenueValue = document.getElementById('bar-revenue-value');
        const expensesValue = document.getElementById('bar-expenses-value');
        
        if (revenueBar && expensesBar) {
            const revenuePercentage = (totalRevenue / (totalRevenue + estimatedExpenses)) * 100;
            const expensesPercentage = (estimatedExpenses / (totalRevenue + estimatedExpenses)) * 100;
            
            revenueBar.style.width = `${revenuePercentage}%`;
            expensesBar.style.width = `${expensesPercentage}%`;
        }
        
        if (revenueValue) revenueValue.textContent = this.formatCurrency(totalRevenue);
        if (expensesValue) expensesValue.textContent = this.formatCurrency(estimatedExpenses);
    }
    
    updateProductsData() {
        if (!this.reportData.products) return;
        
        const topProductsList = document.getElementById('top-products-list');
        if (!topProductsList) return;
        
        const topProducts = this.reportData.products.topPerformers || [];
        
        topProductsList.innerHTML = topProducts.slice(0, 5).map(product => `
            <div class="product-item">
                <div class="product-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-sales">${product.sales} ventas</div>
                </div>
                <div class="product-revenue">${this.formatCurrency(product.revenue)}</div>
            </div>
        `).join('');
    }
    
    updateInventoryData() {
        if (!this.reportData.inventory) return;
        
        const inventory = this.reportData.inventory;
        
        document.getElementById('inventory-value').textContent = 
            this.formatCurrency(inventory.summary.totalValue);
        document.getElementById('low-stock-count').textContent = 
            inventory.summary.lowStockCount.toString();
        document.getElementById('turnover-rate').textContent = 
            `${inventory.summary.turnoverRate || 0}%`;
    }
    
    updateCustomersData() {
        if (!this.reportData.customers) return;
        
        const customers = this.reportData.customers;
        
        document.getElementById('peak-hour').textContent = 
            customers.insights.peakHour || '--:--';
        document.getElementById('best-day').textContent = 
            customers.insights.bestDay || '--';
        
        if (this.reportData.products && this.reportData.products.topPerformers.length > 0) {
            document.getElementById('top-product').textContent = 
                this.reportData.products.topPerformers[0].name;
        }
    }
    
    updateRecommendations() {
        if (!this.reportData.summary || !this.reportData.summary.recommendations) return;
        
        const recommendationsContent = document.getElementById('recommendations-content');
        const recommendations = this.reportData.summary.recommendations;
        
        document.getElementById('recommendations-count').textContent = 
            `${recommendations.length} recomendación${recommendations.length !== 1 ? 'es' : ''}`;
        
        if (recommendations.length === 0) {
            recommendationsContent.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🎉</div>
                    <p>¡Excelente! No hay recomendaciones críticas en este momento.</p>
                </div>
            `;
            return;
        }
        
        recommendationsContent.innerHTML = recommendations.map(rec => `
            <div class="recommendation-item ${rec.priority}">
                <div class="rec-priority ${rec.priority}">${rec.priority}</div>
                <div class="rec-content">
                    <div class="rec-title">${rec.title}</div>
                    <div class="rec-message">${rec.message}</div>
                    <div class="rec-action">💡 ${rec.action}</div>
                </div>
            </div>
        `).join('');
    }
    
    setupCharts() {
        this.setupRevenueChart();
        this.setupProductsChart();
        this.setupInventoryChart();
        this.setupCustomerChart();
    }
    
    setupRevenueChart() {
        const ctx = document.getElementById('revenue-chart');
        if (!ctx || !this.reportData.financial) return;
        
        const dailySales = this.reportData.financial.dailySales || [];
        
        if (this.charts.revenue) {
            this.charts.revenue.destroy();
        }
        
        this.charts.revenue = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dailySales.map(sale => {
                    const date = new Date(sale.date);
                    return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
                }),
                datasets: [{
                    label: 'Ingresos Diarios',
                    data: dailySales.map(sale => sale.daily_revenue),
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3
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
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    }
    
    setupProductsChart() {
        const ctx = document.getElementById('products-chart');
        if (!ctx || !this.reportData.products) return;
        
        const topProducts = this.reportData.products.topPerformers || [];
        
        if (this.charts.products) {
            this.charts.products.destroy();
        }
        
        this.charts.products = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: topProducts.slice(0, 5).map(p => p.name),
                datasets: [{
                    data: topProducts.slice(0, 5).map(p => p.revenue),
                    backgroundColor: [
                        '#3b82f6',
                        '#10b981',
                        '#f59e0b',
                        '#ef4444',
                        '#8b5cf6'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    setupInventoryChart() {
        const ctx = document.getElementById('inventory-chart');
        if (!ctx || !this.reportData.inventory) return;
        
        if (this.charts.inventory) {
            this.charts.inventory.destroy();
        }
        
        const inventory = this.reportData.inventory.summary;
        const inStock = 100 - (inventory.lowStockCount / 35 * 100); // Assuming 35 total products
        
        this.charts.inventory = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['En Stock', 'Stock Bajo'],
                datasets: [{
                    data: [inStock, 100 - inStock],
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    setupCustomerChart() {
        const ctx = document.getElementById('customer-chart');
        if (!ctx) return;
        
        if (this.charts.customer) {
            this.charts.customer.destroy();
        }
        
        // Mock hourly data
        const hourlyData = [
            { hour: '08:00', orders: 12 },
            { hour: '12:00', orders: 45 },
            { hour: '14:00', orders: 38 },
            { hour: '18:00', orders: 52 },
            { hour: '20:00', orders: 68 },
            { hour: '22:00', orders: 34 }
        ];
        
        this.charts.customer = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: hourlyData.map(d => d.hour),
                datasets: [{
                    label: 'Órdenes por Hora',
                    data: hourlyData.map(d => d.orders),
                    backgroundColor: '#8b5cf6',
                    borderRadius: 4,
                    borderSkipped: false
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
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
    
    async changePeriod() {
        const periodSelect = document.getElementById('period-select');
        const selectedPeriod = periodSelect.value;
        
        if (selectedPeriod === 'custom') {
            this.showCustomDateRange();
            return;
        }
        
        this.currentPeriod = parseInt(selectedPeriod);
        this.customStartDate = null;
        this.customEndDate = null;
        this.hideCustomDateRange();
        
        await this.refreshAllReports();
    }
    
    showCustomDateRange() {
        const dateRangePanel = document.getElementById('date-range-panel');
        if (dateRangePanel) {
            dateRangePanel.classList.remove('hidden');
        }
    }
    
    hideCustomDateRange() {
        const dateRangePanel = document.getElementById('date-range-panel');
        if (dateRangePanel) {
            dateRangePanel.classList.add('hidden');
        }
    }
    
    async applyCustomDateRange() {
        const startDate = document.getElementById('start-date').value;
        const endDate = document.getElementById('end-date').value;
        
        if (!startDate || !endDate) return;
        
        if (new Date(startDate) > new Date(endDate)) {
            this.showToast('La fecha de inicio no puede ser posterior a la fecha fin', 'warning');
            return;
        }
        
        this.customStartDate = startDate;
        this.customEndDate = endDate;
        
        await this.refreshAllReports();
    }
    
    async refreshAllReports() {
        await this.showLoading();
        await this.loadAllReports();
        this.setupCharts();
        await this.hideLoading();
        this.showToast('Reportes actualizados exitosamente', 'success');
    }
    
    async exportReport(reportType) {
        try {
            this.showToast('Preparando exportación...', 'info');
            
            let url = `/api/reports/export/${this.clientId}/${reportType}`;
            
            // Add query parameters based on report type
            const params = new URLSearchParams();
            if (reportType === 'financial') {
                if (this.customStartDate && this.customEndDate) {
                    params.append('startDate', this.customStartDate);
                    params.append('endDate', this.customEndDate);
                } else {
                    const endDate = new Date().toISOString().split('T')[0];
                    const startDate = new Date(Date.now() - this.currentPeriod * 24 * 60 * 60 * 1000)
                        .toISOString().split('T')[0];
                    params.append('startDate', startDate);
                    params.append('endDate', endDate);
                }
            } else if (['products', 'customers'].includes(reportType)) {
                params.append('days', this.currentPeriod.toString());
            }
            
            if (params.toString()) {
                url += '?' + params.toString();
            }
            
            // Create download link
            const a = document.createElement('a');
            a.href = url;
            a.download = '';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            this.showToast('Reporte exportado exitosamente', 'success');
            
        } catch (error) {
            console.error('Error exporting report:', error);
            this.showToast('Error al exportar reporte', 'error');
        }
    }
    
    async exportDashboard() {
        try {
            this.showToast('Generando dashboard completo...', 'info');
            
            const dashboardData = {
                generatedAt: new Date().toISOString(),
                period: `${this.currentPeriod} días`,
                customPeriod: this.customStartDate && this.customEndDate ? 
                    `${this.customStartDate} al ${this.customEndDate}` : null,
                ...this.reportData
            };
            
            const blob = new Blob([JSON.stringify(dashboardData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `dashboard-bi-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('Dashboard exportado exitosamente', 'success');
            
        } catch (error) {
            console.error('Error exporting dashboard:', error);
            this.showToast('Error al exportar dashboard', 'error');
        }
    }
    
    showReportBuilder() {
        const modal = document.getElementById('report-builder-modal');
        if (modal) {
            modal.classList.add('show');
            this.updateBuilderOptions();
        }
    }
    
    updateBuilderOptions() {
        const reportType = document.getElementById('report-type').value;
        const preview = document.getElementById('builder-preview');
        
        const descriptions = {
            financial: 'Análisis financiero completo con ingresos, gastos y rentabilidad.',
            products: 'Rendimiento detallado de productos con ventas y tendencias.',
            inventory: 'Estado actual del inventario con alertas y valoraciones.',
            customers: 'Patrones de comportamiento y análisis de clientes.',
            custom: 'Reporte personalizado con métricas específicas.'
        };
        
        preview.innerHTML = `
            <div class="preview-item">
                <h5>📊 ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}</h5>
                <p>${descriptions[reportType]}</p>
                <div class="preview-metrics">
                    <span class="metric-tag">Gráficos interactivos</span>
                    <span class="metric-tag">Exportación multi-formato</span>
                    <span class="metric-tag">Filtros avanzados</span>
                </div>
            </div>
        `;
    }
    
    async previewCustomReport() {
        const reportType = document.getElementById('report-type').value;
        const period = document.getElementById('builder-period').value;
        const includeCharts = document.getElementById('include-charts').checked;
        
        this.showToast(`Vista previa: ${reportType} (${period} días)${includeCharts ? ' con gráficos' : ''}`, 'info');
    }
    
    async generateCustomReport() {
        const reportType = document.getElementById('report-type').value;
        const period = document.getElementById('builder-period').value;
        const format = document.getElementById('output-format').value;
        const includeCharts = document.getElementById('include-charts').checked;
        
        this.closeModal('report-builder-modal');
        
        // Use existing export functionality
        await this.exportReport(reportType);
        
        this.showToast(`Reporte personalizado generado en formato ${format.toUpperCase()}`, 'success');
    }
    
    togglePanel(panelId) {
        const panel = document.querySelector(`.${panelId}`);
        if (panel) {
            panel.classList.toggle('maximized');
        }
    }
    
    // Utility functions
    calculatePerformanceScore(overview) {
        let score = 0;
        
        // Revenue score (40%)
        if (overview.totalRevenue >= 100000) score += 40;
        else score += (overview.totalRevenue / 100000) * 40;
        
        // Profit margin score (30%)
        if (overview.profitMargin >= 25) score += 30;
        else score += (overview.profitMargin / 25) * 30;
        
        // Order efficiency score (30%)
        if (overview.averageOrderValue >= 250) score += 30;
        else score += (overview.averageOrderValue / 250) * 30;
        
        return Math.min(Math.round(score), 100);
    }
    
    formatCurrency(amount) {
        return new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'EUR'
        }).format(amount);
    }
    
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
        }
    }
    
    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
    }
    
    showToast(message, type = 'success') {
        // Create toast element if it doesn't exist
        let toast = document.getElementById('toast-notification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast-notification';
            toast.className = 'toast-notification';
            document.body.appendChild(toast);
        }
        
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        
        toast.innerHTML = `
            <div class="toast-content">
                <span class="toast-icon">${icons[type] || icons.success}</span>
                <span class="toast-message">${message}</span>
            </div>
        `;
        
        toast.className = `toast-notification ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }
}

// Global object for easy access
const reportes = {
    init: function() {
        window.reportsSystem = new AdvancedReportsSystem();
    },
    
    // Delegate methods
    changePeriod: () => window.reportsSystem?.changePeriod(),
    showCustomDateRange: () => window.reportsSystem?.showCustomDateRange(),
    hideCustomDateRange: () => window.reportsSystem?.hideCustomDateRange(),
    applyCustomDateRange: () => window.reportsSystem?.applyCustomDateRange(),
    refreshAllReports: () => window.reportsSystem?.refreshAllReports(),
    exportReport: (type) => window.reportsSystem?.exportReport(type),
    exportDashboard: () => window.reportsSystem?.exportDashboard(),
    showReportBuilder: () => window.reportsSystem?.showReportBuilder(),
    updateBuilderOptions: () => window.reportsSystem?.updateBuilderOptions(),
    previewCustomReport: () => window.reportsSystem?.previewCustomReport(),
    generateCustomReport: () => window.reportsSystem?.generateCustomReport(),
    togglePanel: (panelId) => window.reportsSystem?.togglePanel(panelId),
    closeModal: (modalId) => window.reportsSystem?.closeModal(modalId)
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing Advanced BI Reports System...');
    reportes.init();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AdvancedReportsSystem;
}