// Reportes Avanzados JavaScript
class ReportsManager {
    constructor() {
        this.charts = {};
        this.currentTab = 'sales';
        this.currentPeriod = 'week';
        this.exportData = null;
        this.refreshInterval = null;
        this.exportManager = new ExportManager();
        
        this.init();
    }

    async init() {
        console.log('🚀 Inicializando Reportes Avanzados...');
        
        this.updateModeIndicator();
        await this.loadReportsData();
        this.setupEventListeners();
        
        console.log('✅ Reportes inicializados correctamente');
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

    setupEventListeners() {
        // Period selector change
        const periodSelector = document.getElementById('periodSelector');
        periodSelector.addEventListener('change', () => {
            this.changePeriod();
        });
    }

    async loadReportsData() {
        this.showLoading(true);
        
        try {
            // Generar datos mock para reportes avanzados
            const reportsData = this.generateMockReportsData();
            
            // Actualizar estadísticas rápidas
            this.updateQuickStats(reportsData.quickStats);
            
            // Cargar datos por pestaña
            this.loadSalesData(reportsData.sales);
            this.loadInventoryData(reportsData.inventory);
            this.loadFinancialData(reportsData.financial);
            this.loadCustomersData(reportsData.customers);
            this.loadProductsData(reportsData.products);

            console.log('✅ Datos de reportes cargados correctamente');
            
        } catch (error) {
            console.error('❌ Error cargando reportes:', error);
            this.showError('Error al cargar los reportes');
        } finally {
            this.showLoading(false);
        }
    }

    generateMockReportsData() {
        return {
            quickStats: {
                periodRevenue: 125450.75,
                periodOrders: 487,
                averageTicket: 257.62,
                profitMargin: 34.5,
                changes: {
                    revenue: 12.3,
                    orders: 8.7,
                    ticket: -2.1,
                    margin: 5.2
                }
            },
            sales: {
                trend: [
                    { date: '2024-01-01', sales: 3250 },
                    { date: '2024-01-02', sales: 4100 },
                    { date: '2024-01-03', sales: 2950 },
                    { date: '2024-01-04', sales: 5200 },
                    { date: '2024-01-05', sales: 4750 },
                    { date: '2024-01-06', sales: 6100 },
                    { date: '2024-01-07', sales: 3800 }
                ],
                hourly: [
                    { hour: '08:00', sales: 150 },
                    { hour: '09:00', sales: 280 },
                    { hour: '10:00', sales: 420 },
                    { hour: '11:00', sales: 580 },
                    { hour: '12:00', sales: 950 },
                    { hour: '13:00', sales: 1200 },
                    { hour: '14:00', sales: 980 },
                    { hour: '15:00', sales: 650 },
                    { hour: '16:00', sales: 420 },
                    { hour: '17:00', sales: 380 },
                    { hour: '18:00', sales: 720 },
                    { hour: '19:00', sales: 1100 },
                    { hour: '20:00', sales: 1350 },
                    { hour: '21:00', sales: 890 },
                    { hour: '22:00', sales: 450 }
                ],
                sellers: [
                    { name: 'María González', sales: 45200, orders: 156, average: 289.74 },
                    { name: 'Carlos Ruiz', sales: 38750, orders: 142, average: 272.89 },
                    { name: 'Ana López', sales: 34100, orders: 128, average: 266.41 },
                    { name: 'Luis Torres', sales: 29800, orders: 98, average: 304.08 },
                    { name: 'Sofia Chen', sales: 27300, orders: 89, average: 306.74 }
                ],
                paymentMethods: [
                    { method: 'Tarjeta', amount: 68500, percentage: 54.6 },
                    { method: 'Efectivo', amount: 35200, percentage: 28.1 },
                    { method: 'Transferencia', amount: 15750, percentage: 12.5 },
                    { method: 'Wompi', amount: 6000, percentage: 4.8 }
                ]
            },
            inventory: {
                rotation: [
                    { product: 'Pizza Margarita', rotation: 8.5 },
                    { product: 'Hamburguesa Clásica', rotation: 6.2 },
                    { product: 'Pasta Carbonara', rotation: 4.8 },
                    { product: 'Ensalada César', rotation: 3.9 },
                    { product: 'Tacos al Pastor', rotation: 7.1 }
                ],
                alerts: [
                    { type: 'Crítico', count: 5 },
                    { type: 'Bajo', count: 12 },
                    { type: 'Normal', count: 87 },
                    { type: 'Exceso', count: 3 }
                ],
                analysis: [
                    { 
                        product: 'Pizza Margarita', 
                        sold: 145, 
                        revenue: 36250, 
                        margin: 42, 
                        stock: 25, 
                        rotation: 8.5,
                        status: 'excellent'
                    },
                    { 
                        product: 'Hamburguesa Clásica', 
                        sold: 120, 
                        revenue: 28800, 
                        margin: 38, 
                        stock: 35, 
                        rotation: 6.2,
                        status: 'good'
                    },
                    { 
                        product: 'Pasta Carbonara', 
                        sold: 95, 
                        revenue: 21850, 
                        margin: 35, 
                        stock: 18, 
                        rotation: 4.8,
                        status: 'average'
                    }
                ]
            },
            financial: {
                cashflow: [
                    { date: '2024-01-01', income: 3250, expenses: 1950 },
                    { date: '2024-01-02', income: 4100, expenses: 2200 },
                    { date: '2024-01-03', income: 2950, expenses: 1800 },
                    { date: '2024-01-04', income: 5200, expenses: 2800 },
                    { date: '2024-01-05', income: 4750, expenses: 2650 },
                    { date: '2024-01-06', income: 6100, expenses: 3200 },
                    { date: '2024-01-07', income: 3800, expenses: 2100 }
                ],
                metrics: {
                    roi: 28.5,
                    grossMargin: 42.3,
                    costPerOrder: 45.80,
                    profitability: 34.7
                },
                costs: [
                    { category: 'Ingredientes', amount: 45200, percentage: 36.2, trend: 'up' },
                    { category: 'Personal', amount: 28500, percentage: 22.8, trend: 'stable' },
                    { category: 'Alquiler', amount: 15000, percentage: 12.0, trend: 'stable' },
                    { category: 'Servicios', amount: 8750, percentage: 7.0, trend: 'down' },
                    { category: 'Marketing', amount: 5500, percentage: 4.4, trend: 'up' },
                    { category: 'Otros', amount: 22050, percentage: 17.6, trend: 'stable' }
                ]
            },
            customers: {
                segments: [
                    { segment: 'VIP', count: 25, revenue: 35200 },
                    { segment: 'Frecuentes', count: 78, revenue: 45800 },
                    { segment: 'Ocasionales', count: 156, revenue: 28900 },
                    { segment: 'Nuevos', count: 89, revenue: 15550 }
                ],
                frequency: [
                    { visits: '1 vez', customers: 89 },
                    { visits: '2-5 veces', customers: 156 },
                    { visits: '6-10 veces', customers: 78 },
                    { visits: '11+ veces', customers: 25 }
                ],
                best: [
                    { 
                        name: 'Roberto Silva', 
                        spent: 8950, 
                        orders: 28, 
                        average: 319.64, 
                        lastVisit: '2024-01-07', 
                        segment: 'VIP' 
                    },
                    { 
                        name: 'Carmen Díaz', 
                        spent: 7200, 
                        orders: 22, 
                        average: 327.27, 
                        lastVisit: '2024-01-06', 
                        segment: 'VIP' 
                    },
                    { 
                        name: 'José Martín', 
                        spent: 6850, 
                        orders: 25, 
                        average: 274.00, 
                        lastVisit: '2024-01-05', 
                        segment: 'Frecuente' 
                    }
                ]
            },
            products: {
                performance: [
                    { product: 'Pizza Margarita', revenue: 36250, margin: 42, classification: 'A' },
                    { product: 'Hamburguesa Clásica', revenue: 28800, margin: 38, classification: 'A' },
                    { product: 'Pasta Carbonara', revenue: 21850, margin: 35, classification: 'B' },
                    { product: 'Ensalada César', revenue: 15200, margin: 45, classification: 'B' },
                    { product: 'Tacos al Pastor', revenue: 12750, margin: 32, classification: 'C' }
                ],
                abc: [
                    { class: 'A', products: 8, revenue: 85200, percentage: 68.1 },
                    { class: 'B', products: 15, revenue: 28750, percentage: 23.0 },
                    { class: 'C', products: 27, revenue: 11050, percentage: 8.9 }
                ],
                full: [
                    {
                        product: 'Pizza Margarita',
                        category: 'Pizzas',
                        sold: 145,
                        revenue: 36250,
                        margin: 42,
                        stock: 25,
                        classification: 'A',
                        trend: 'up'
                    },
                    {
                        product: 'Hamburguesa Clásica',
                        category: 'Hamburguesas',
                        sold: 120,
                        revenue: 28800,
                        margin: 38,
                        stock: 35,
                        classification: 'A',
                        trend: 'up'
                    }
                ]
            }
        };
    }

    updateQuickStats(data) {
        // Actualizar valores con animación
        this.animateValue('periodRevenue', 0, data.periodRevenue, true);
        this.animateValue('periodOrders', 0, data.periodOrders);
        this.animateValue('averageTicket', 0, data.averageTicket, true);
        this.animateValue('profitMargin', 0, data.profitMargin, false, '%');

        // Actualizar cambios
        this.updateChange('revenueChange', data.changes.revenue);
        this.updateChange('ordersChange', data.changes.orders);
        this.updateChange('ticketChange', data.changes.ticket);
        this.updateChange('marginChange', data.changes.margin);
    }

    animateValue(elementId, start, end, isCurrency = false, suffix = '') {
        const element = document.getElementById(elementId);
        const duration = 1500;
        const increment = (end - start) / (duration / 16);
        let current = start;

        const animate = () => {
            current += increment;
            
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
            }

            let displayValue;
            if (isCurrency) {
                displayValue = APIClient.formatCurrency(current);
            } else {
                displayValue = Math.floor(current) + suffix;
            }

            element.textContent = displayValue;

            if (current !== end) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    updateChange(elementId, changeValue) {
        const element = document.getElementById(elementId);
        const isPositive = changeValue >= 0;
        
        element.className = `stat-change ${isPositive ? 'positive' : 'negative'}`;
        element.textContent = `${isPositive ? '+' : ''}${changeValue}%`;
    }

    loadSalesData(data) {
        this.createSalesTrendChart(data.trend);
        this.createHourlyChart(data.hourly);
        this.createPaymentMethodsChart(data.paymentMethods);
        this.updateSellersTable(data.sellers);
    }

    loadInventoryData(data) {
        this.createInventoryRotationChart(data.rotation);
        this.createStockAlertsChart(data.alerts);
        this.updateProductAnalysisTable(data.analysis);
    }

    loadFinancialData(data) {
        this.createCashflowChart(data.cashflow);
        this.createExpenseChart(data.costs);
        this.updateFinancialMetrics(data.metrics);
        this.updateCostsTable(data.costs);
    }

    loadCustomersData(data) {
        this.createCustomerSegmentChart(data.segments);
        this.createVisitFrequencyChart(data.frequency);
        this.updateBestCustomersTable(data.best);
    }

    loadProductsData(data) {
        this.createProductPerformanceChart(data.performance);
        this.createABCMatrixChart(data.abc);
        this.updateFullProductsTable(data.full);
    }

    // Chart Creation Methods
    createSalesTrendChart(data) {
        const ctx = document.getElementById('salesTrendChart').getContext('2d');
        
        if (this.charts.salesTrend) {
            this.charts.salesTrend.destroy();
        }

        this.charts.salesTrend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(item => new Date(item.date).toLocaleDateString('es-MX', { month: 'short', day: 'numeric' })),
                datasets: [{
                    label: 'Ventas Diarias',
                    data: data.map(item => item.sales),
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => APIClient.formatCurrency(value)
                        }
                    }
                }
            }
        });
    }

    createHourlyChart(data) {
        const ctx = document.getElementById('hourlyChart').getContext('2d');
        
        if (this.charts.hourly) {
            this.charts.hourly.destroy();
        }

        this.charts.hourly = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(item => item.hour),
                datasets: [{
                    label: 'Ventas por Hora',
                    data: data.map(item => item.sales),
                    backgroundColor: 'rgba(59, 130, 246, 0.8)',
                    borderColor: '#3b82f6',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => APIClient.formatCurrency(value)
                        }
                    }
                }
            }
        });
    }

    createPaymentMethodsChart(data) {
        const ctx = document.getElementById('paymentMethodsChart').getContext('2d');
        
        if (this.charts.paymentMethods) {
            this.charts.paymentMethods.destroy();
        }

        this.charts.paymentMethods = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.map(item => item.method),
                datasets: [{
                    data: data.map(item => item.amount),
                    backgroundColor: ['#667eea', '#764ba2', '#f093fb', '#f5576c'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            usePointStyle: true,
                            padding: 20
                        }
                    }
                }
            }
        });
    }

    createInventoryRotationChart(data) {
        const ctx = document.getElementById('inventoryRotationChart').getContext('2d');
        
        if (this.charts.inventoryRotation) {
            this.charts.inventoryRotation.destroy();
        }

        this.charts.inventoryRotation = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(item => item.product),
                datasets: [{
                    label: 'Rotación',
                    data: data.map(item => item.rotation),
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderColor: '#10b981',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    createStockAlertsChart(data) {
        const ctx = document.getElementById('stockAlertsChart').getContext('2d');
        
        if (this.charts.stockAlerts) {
            this.charts.stockAlerts.destroy();
        }

        this.charts.stockAlerts = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: data.map(item => item.type),
                datasets: [{
                    data: data.map(item => item.count),
                    backgroundColor: ['#ef4444', '#f59e0b', '#10b981', '#6b7280'],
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

    createCashflowChart(data) {
        const ctx = document.getElementById('cashflowChart').getContext('2d');
        
        if (this.charts.cashflow) {
            this.charts.cashflow.destroy();
        }

        this.charts.cashflow = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(item => new Date(item.date).toLocaleDateString('es-MX', { month: 'short', day: 'numeric' })),
                datasets: [{
                    label: 'Ingresos',
                    data: data.map(item => item.income),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    fill: false
                }, {
                    label: 'Gastos',
                    data: data.map(item => item.expenses),
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 2,
                    fill: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => APIClient.formatCurrency(value)
                        }
                    }
                }
            }
        });
    }

    createExpenseChart(data) {
        const ctx = document.getElementById('expenseChart').getContext('2d');
        
        if (this.charts.expense) {
            this.charts.expense.destroy();
        }

        this.charts.expense = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.map(item => item.category),
                datasets: [{
                    data: data.map(item => item.amount),
                    backgroundColor: [
                        '#667eea', '#764ba2', '#f093fb', 
                        '#f5576c', '#4facfe', '#00f2fe'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            usePointStyle: true,
                            padding: 15
                        }
                    }
                }
            }
        });
    }

    createCustomerSegmentChart(data) {
        const ctx = document.getElementById('customerSegmentChart').getContext('2d');
        
        if (this.charts.customerSegment) {
            this.charts.customerSegment.destroy();
        }

        this.charts.customerSegment = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(item => item.segment),
                datasets: [{
                    label: 'Clientes',
                    data: data.map(item => item.count),
                    backgroundColor: 'rgba(139, 92, 246, 0.8)',
                    borderColor: '#8b5cf6',
                    borderWidth: 1,
                    yAxisID: 'y'
                }, {
                    label: 'Ingresos',
                    data: data.map(item => item.revenue),
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderColor: '#10b981',
                    borderWidth: 1,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left'
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        grid: {
                            drawOnChartArea: false
                        },
                        ticks: {
                            callback: (value) => APIClient.formatCurrency(value)
                        }
                    }
                }
            }
        });
    }

    createVisitFrequencyChart(data) {
        const ctx = document.getElementById('visitFrequencyChart').getContext('2d');
        
        if (this.charts.visitFrequency) {
            this.charts.visitFrequency.destroy();
        }

        this.charts.visitFrequency = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: data.map(item => item.visits),
                datasets: [{
                    data: data.map(item => item.customers),
                    backgroundColor: ['#667eea', '#764ba2', '#f093fb', '#f5576c'],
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

    createProductPerformanceChart(data) {
        const ctx = document.getElementById('productPerformanceChart').getContext('2d');
        
        if (this.charts.productPerformance) {
            this.charts.productPerformance.destroy();
        }

        this.charts.productPerformance = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Performance',
                    data: data.map(item => ({
                        x: item.revenue,
                        y: item.margin
                    })),
                    backgroundColor: 'rgba(102, 126, 234, 0.6)',
                    borderColor: '#667eea',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Ingresos'
                        },
                        ticks: {
                            callback: (value) => APIClient.formatCurrency(value)
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Margen (%)'
                        }
                    }
                }
            }
        });
    }

    createABCMatrixChart(data) {
        const ctx = document.getElementById('abcMatrixChart').getContext('2d');
        
        if (this.charts.abcMatrix) {
            this.charts.abcMatrix.destroy();
        }

        this.charts.abcMatrix = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(item => `Clase ${item.class}`),
                datasets: [{
                    label: 'Productos',
                    data: data.map(item => item.products),
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    // Table Update Methods
    updateSellersTable(data) {
        const tbody = document.getElementById('topSellersBody');
        tbody.innerHTML = '';

        data.forEach(seller => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${seller.name}</strong></td>
                <td>${APIClient.formatCurrency(seller.sales)}</td>
                <td>${seller.orders}</td>
                <td>${APIClient.formatCurrency(seller.average)}</td>
            `;
            tbody.appendChild(row);
        });
    }

    updateProductAnalysisTable(data) {
        const tbody = document.getElementById('productAnalysisBody');
        tbody.innerHTML = '';

        data.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${product.product}</strong></td>
                <td>${product.sold}</td>
                <td>${APIClient.formatCurrency(product.revenue)}</td>
                <td>${product.margin}%</td>
                <td>${product.stock}</td>
                <td>${product.rotation}x</td>
                <td><span class="status-badge status-${product.status}">${this.getStatusText(product.status)}</span></td>
            `;
            tbody.appendChild(row);
        });
    }

    updateFinancialMetrics(data) {
        document.getElementById('roiValue').textContent = `${data.roi}%`;
        document.getElementById('grossMargin').textContent = `${data.grossMargin}%`;
        document.getElementById('costPerOrder').textContent = APIClient.formatCurrency(data.costPerOrder);
        document.getElementById('profitability').textContent = `${data.profitability}%`;
    }

    updateCostsTable(data) {
        const tbody = document.getElementById('costsBody');
        tbody.innerHTML = '';

        data.forEach(cost => {
            const row = document.createElement('tr');
            const trendIcon = this.getTrendIcon(cost.trend);
            row.innerHTML = `
                <td><strong>${cost.category}</strong></td>
                <td>${APIClient.formatCurrency(cost.amount)}</td>
                <td>${cost.percentage}%</td>
                <td>${trendIcon}</td>
            `;
            tbody.appendChild(row);
        });
    }

    updateBestCustomersTable(data) {
        const tbody = document.getElementById('bestCustomersBody');
        tbody.innerHTML = '';

        data.forEach(customer => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${customer.name}</strong></td>
                <td>${APIClient.formatCurrency(customer.spent)}</td>
                <td>${customer.orders}</td>
                <td>${APIClient.formatCurrency(customer.average)}</td>
                <td>${APIClient.formatDate(customer.lastVisit)}</td>
                <td><span class="status-badge status-${customer.segment.toLowerCase()}">${customer.segment}</span></td>
            `;
            tbody.appendChild(row);
        });
    }

    updateFullProductsTable(data) {
        const tbody = document.getElementById('fullProductsBody');
        tbody.innerHTML = '';

        data.forEach(product => {
            const row = document.createElement('tr');
            const trendIcon = this.getTrendIcon(product.trend);
            row.innerHTML = `
                <td><strong>${product.product}</strong></td>
                <td>${product.category}</td>
                <td>${product.sold}</td>
                <td>${APIClient.formatCurrency(product.revenue)}</td>
                <td>${product.margin}%</td>
                <td>${product.stock}</td>
                <td><span class="status-badge status-${product.classification.toLowerCase()}">${product.classification}</span></td>
                <td>${trendIcon}</td>
            `;
            tbody.appendChild(row);
        });
    }

    // Tab Management
    switchTab(tabName) {
        // Update active tab
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });

        document.getElementById(`${tabName}Tab`).classList.add('active');
        document.getElementById(`${tabName}Content`).classList.add('active');

        this.currentTab = tabName;
    }

    // Period Management
    changePeriod() {
        const periodSelector = document.getElementById('periodSelector');
        const dateRange = document.getElementById('dateRange');
        this.currentPeriod = periodSelector.value;

        if (this.currentPeriod === 'custom') {
            dateRange.style.display = 'flex';
        } else {
            dateRange.style.display = 'none';
            this.updateData();
        }
    }

    updateData() {
        this.loadReportsData();
    }

    // Export Functions
    exportChart(chartType) {
        const modal = document.getElementById('exportModal');
        modal.classList.add('active');
        this.exportData = { type: 'chart', chartType };
    }

    exportTable(tableType) {
        const modal = document.getElementById('exportModal');
        modal.classList.add('active');
        this.exportData = { type: 'table', tableType };
    }

    closeExportModal() {
        document.getElementById('exportModal').classList.remove('active');
        this.exportData = null;
    }

    async exportAs(format) {
        if (!this.exportData) return;

        this.showLoading(true);

        try {
            let success = false;
            
            if (this.exportData.type === 'chart') {
                success = await this.exportChartAs(this.exportData.chartType, format);
            } else {
                success = await this.exportTableAs(this.exportData.tableType, format);
            }
            
            if (success) {
                console.log(`✅ Exportación completada en formato ${format}`);
            } else {
                this.showError(`Error al exportar en formato ${format}`);
            }
            
        } catch (error) {
            console.error('Error durante la exportación:', error);
            this.showError(`Error al exportar: ${error.message}`);
        } finally {
            this.showLoading(false);
            this.closeExportModal();
        }
    }

    async exportChartAs(chartType, format) {
        const chart = this.charts[chartType];
        if (!chart) {
            console.error(`Gráfico ${chartType} no encontrado`);
            return false;
        }

        const exportData = this.exportManager.prepareChartForExport(chart, chartType);
        return await this.exportManager.exportData(exportData, format);
    }

    async exportTableAs(tableType, format) {
        const tableData = this.getTableDataForExport(tableType);
        if (!tableData || tableData.length === 0) {
            console.error(`Datos de tabla ${tableType} no encontrados`);
            return false;
        }

        const exportData = this.exportManager.prepareTableForExport(tableData, tableType);
        return await this.exportManager.exportData(exportData, format);
    }

    async generatePDFReport() {
        this.showLoading(true);
        
        try {
            // Preparar datos completos del reporte
            const reportData = {
                stats: this.getCurrentStats(),
                tables: this.getAllTablesData(),
                charts: this.getAllChartsData(),
                name: `Reporte-Completo-${this.currentTab}`
            };
            
            const exportData = this.exportManager.prepareFullReportForExport(
                reportData, 
                `Reporte Completo - ${this.currentTab.toUpperCase()}`
            );
            
            const success = await this.exportManager.exportData(exportData, 'pdf');
            
            if (success) {
                console.log('✅ Reporte PDF generado exitosamente');
            } else {
                this.showError('Error generando el reporte PDF');
            }
            
        } catch (error) {
            console.error('Error generando PDF:', error);
            this.showError(`Error generando PDF: ${error.message}`);
        } finally {
            this.showLoading(false);
        }
    }

    // Métodos auxiliares para exportación
    getTableDataForExport(tableType) {
        const mockData = this.generateMockReportsData();
        
        switch (tableType) {
            case 'sellers':
                return mockData.sales.sellers;
            case 'products':
                return mockData.inventory.analysis;
            case 'payment':
                return mockData.sales.paymentMethods;
            case 'costs':
                return mockData.financial.costs;
            case 'bestCustomers':
                return mockData.customers.best;
            case 'fullProducts':
                return mockData.products.full;
            default:
                console.warn(`Tipo de tabla no reconocido: ${tableType}`);
                return [];
        }
    }

    getCurrentStats() {
        return {
            periodRevenue: parseFloat(document.getElementById('periodRevenue')?.textContent?.replace(/[$,]/g, '') || 0),
            periodOrders: parseInt(document.getElementById('periodOrders')?.textContent || 0),
            averageTicket: parseFloat(document.getElementById('averageTicket')?.textContent?.replace(/[$,]/g, '') || 0),
            profitMargin: parseFloat(document.getElementById('profitMargin')?.textContent?.replace('%', '') || 0)
        };
    }

    getAllTablesData() {
        const mockData = this.generateMockReportsData();
        return [
            { title: 'Top Vendedores', data: mockData.sales.sellers },
            { title: 'Análisis de Productos', data: mockData.inventory.analysis },
            { title: 'Métodos de Pago', data: mockData.sales.paymentMethods },
            { title: 'Análisis de Costos', data: mockData.financial.costs },
            { title: 'Mejores Clientes', data: mockData.customers.best }
        ];
    }

    getAllChartsData() {
        return Object.values(this.charts).filter(chart => chart && chart.canvas);
    }

    // Utility Methods
    getStatusText(status) {
        const statusTexts = {
            'excellent': 'Excelente',
            'good': 'Bueno',
            'average': 'Promedio',
            'poor': 'Bajo'
        };
        return statusTexts[status] || status;
    }

    getTrendIcon(trend) {
        const trendIcons = {
            'up': '📈',
            'down': '📉',
            'stable': '➡️'
        };
        return trendIcons[trend] || '➡️';
    }

    showLoading(show) {
        document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
    }

    showError(message) {
        console.error(message);
        alert(message);
    }

    async refresh() {
        console.log('🔄 Actualizando reportes...');
        await this.loadReportsData();
    }

    // Navigation
    goToDashboard() {
        window.location.href = '../dashboard/dashboard.html';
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
let reports;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    reports = new ReportsManager();
});

// Cleanup al salir de la página
window.addEventListener('beforeunload', () => {
    if (reports) {
        reports.destroy();
    }
});