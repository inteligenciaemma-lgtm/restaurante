class ReportsManager {
    constructor() {
        this.clientId = this.getClientId();
        this.apiBase = '/api/reports';
        this.currentTab = 'dashboard';
        this.init();
    }

    getClientId() {
        // For demo purposes, using a default client ID
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('clientId') || 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
    }

    async init() {
        this.setupEventListeners();
        this.setDefaultDates();
        await this.loadDashboard();
        this.hideLoading();
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Date filter
        document.getElementById('apply-filter')?.addEventListener('click', () => {
            this.loadFinancialData();
        });

        // Insights controls
        document.getElementById('generate-insights')?.addEventListener('click', () => {
            this.generateInsights();
        });

        document.getElementById('refresh-insights')?.addEventListener('click', () => {
            this.loadInsights();
        });

        // Products filter
        document.getElementById('period-filter')?.addEventListener('change', () => {
            this.loadProductsData();
        });

        document.getElementById('category-filter')?.addEventListener('change', () => {
            this.loadProductsData();
        });
    }

    setDefaultDates() {
        const today = new Date();
        const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
        
        const startDate = document.getElementById('start-date');
        const endDate = document.getElementById('end-date');
        
        if (startDate) startDate.value = this.formatDate(thirtyDaysAgo);
        if (endDate) endDate.value = this.formatDate(today);
    }

    formatDate(date) {
        return date.toISOString().split('T')[0];
    }

    switchTab(tabName) {
        // Update active tab
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update active content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        this.currentTab = tabName;

        // Load tab-specific data
        this.loadTabData(tabName);
    }

    async loadTabData(tabName) {
        this.showLoading();
        
        try {
            switch(tabName) {
                case 'dashboard':
                    await this.loadDashboard();
                    break;
                case 'financial':
                    await this.loadFinancialData();
                    break;
                case 'products':
                    await this.loadProductsData();
                    break;
                case 'hours':
                    await this.loadPeakHoursData();
                    break;
                case 'insights':
                    await this.loadInsights();
                    break;
            }
        } catch (error) {
            console.error(`Error loading ${tabName} data:`, error);
            this.showError(`Error cargando datos de ${tabName}`);
        }
        
        this.hideLoading();
    }

    async apiCall(endpoint, options = {}) {
        const url = `${this.apiBase}/${this.clientId}${endpoint}`;
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options
        });

        if (!response.ok) {
            throw new Error(`API call failed: ${response.statusText}`);
        }

        return await response.json();
    }

    async loadDashboard() {
        try {
            const response = await this.apiCall('/dashboard');
            const data = response.data;

            // Update summary cards
            document.getElementById('daily-sales').textContent = 
                new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(data.dailySales || 0);
            document.getElementById('daily-orders').textContent = data.dailyOrders || 0;
            document.getElementById('avg-ticket').textContent = 
                new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(data.avgTicket || 0);
            document.getElementById('top-product').textContent = data.topProduct || 'N/A';

            // Load recent orders
            this.renderRecentOrders(data.recentOrders || []);

            // Create sales chart
            this.createSalesChart(data.salesChart || []);

        } catch (error) {
            console.error('Error loading dashboard:', error);
            this.showError('Error cargando dashboard');
        }
    }

    async loadFinancialData() {
        try {
            const startDate = document.getElementById('start-date').value;
            const endDate = document.getElementById('end-date').value;
            
            const response = await this.apiCall(`/financial?startDate=${startDate}&endDate=${endDate}`);
            const data = response.data;

            // Update financial summary
            document.getElementById('total-revenue').textContent = 
                new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(data.totalRevenue || 0);
            document.getElementById('total-costs').textContent = 
                new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(data.totalCosts || 0);
            document.getElementById('gross-profit').textContent = 
                new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(data.grossProfit || 0);
            document.getElementById('profit-margin').textContent = `${data.profitMargin || 0}%`;

            // Create financial chart
            this.createFinancialChart(data.chartData || []);

        } catch (error) {
            console.error('Error loading financial data:', error);
            this.showError('Error cargando datos financieros');
        }
    }

    async loadProductsData() {
        try {
            const period = document.getElementById('period-filter').value;
            const category = document.getElementById('category-filter').value;
            
            let endpoint = `/sales-by-product?days=${period}`;
            if (category) endpoint += `&categoryId=${category}`;
            
            const response = await this.apiCall(endpoint);
            const data = response.data;

            this.renderProductsTable(data.products || []);

        } catch (error) {
            console.error('Error loading products data:', error);
            this.showError('Error cargando datos de productos');
        }
    }

    async loadPeakHoursData() {
        try {
            const response = await this.apiCall('/peak-hours');
            const data = response.data;

            // Update peak hours summary
            document.getElementById('peak-hour').textContent = data.peakHour || 'N/A';
            document.getElementById('peak-day').textContent = data.peakDay || 'N/A';

            // Create charts
            this.createHoursChart(data.hourlyData || []);
            this.createDaysChart(data.dailyData || []);

        } catch (error) {
            console.error('Error loading peak hours data:', error);
            this.showError('Error cargando datos de horas pico');
        }
    }

    async loadInsights() {
        try {
            const response = await this.apiCall('/insights');
            const data = response.data;

            this.renderInsights(data.insights || []);

        } catch (error) {
            console.error('Error loading insights:', error);
            this.showError('Error cargando insights');
        }
    }

    async generateInsights() {
        try {
            this.showLoading();
            await this.apiCall('/insights/generate', { method: 'POST' });
            await this.loadInsights();
            this.showSuccess('Nuevos insights generados exitosamente');
        } catch (error) {
            console.error('Error generating insights:', error);
            this.showError('Error generando insights');
        } finally {
            this.hideLoading();
        }
    }

    renderRecentOrders(orders) {
        const container = document.getElementById('recent-orders-list');
        
        if (orders.length === 0) {
            container.innerHTML = '<p>No hay órdenes recientes</p>';
            return;
        }

        const ordersHtml = orders.map(order => `
            <div class="order-item">
                <div>
                    <span class="order-number">#${order.orderNumber}</span>
                    <span class="order-time">${this.formatTime(order.createdAt)}</span>
                </div>
                <div class="order-amount">
                    ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(order.totalAmount)}
                </div>
            </div>
        `).join('');

        container.innerHTML = ordersHtml;
    }

    renderProductsTable(products) {
        const tbody = document.querySelector('#products-performance-table tbody');
        
        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5">No hay datos de productos</td></tr>';
            return;
        }

        const productsHtml = products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.quantitySold}</td>
                <td>${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(product.revenue)}</td>
                <td>${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(product.profit)}</td>
                <td>${product.margin}%</td>
            </tr>
        `).join('');

        tbody.innerHTML = productsHtml;
    }

    renderInsights(insights) {
        const container = document.getElementById('insights-list');
        
        if (insights.length === 0) {
            container.innerHTML = '<p>No hay insights disponibles</p>';
            return;
        }

        const insightsHtml = insights.map(insight => `
            <div class="insight-item">
                <span class="insight-priority ${insight.priority}">${insight.priority}</span>
                <div class="insight-text">${insight.text}</div>
            </div>
        `).join('');

        container.innerHTML = insightsHtml;
    }

    // Simple chart implementation using Canvas
    createSalesChart(data) {
        const canvas = document.getElementById('sales-chart');
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (data.length === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '16px Arial';
            ctx.fillText('No hay datos para mostrar', canvas.width / 2 - 80, canvas.height / 2);
            return;
        }

        this.drawLineChart(ctx, canvas, data, '#667eea');
    }

    createFinancialChart(data) {
        const canvas = document.getElementById('financial-chart');
        const ctx = canvas.getContext('2d');
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (data.length === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '16px Arial';
            ctx.fillText('No hay datos para mostrar', canvas.width / 2 - 80, canvas.height / 2);
            return;
        }

        this.drawBarChart(ctx, canvas, data);
    }

    createHoursChart(data) {
        const canvas = document.getElementById('hours-chart');
        const ctx = canvas.getContext('2d');
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (data.length === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '16px Arial';
            ctx.fillText('No hay datos para mostrar', canvas.width / 2 - 80, canvas.height / 2);
            return;
        }

        this.drawBarChart(ctx, canvas, data, '#28a745');
    }

    createDaysChart(data) {
        const canvas = document.getElementById('days-chart');
        const ctx = canvas.getContext('2d');
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (data.length === 0) {
            ctx.fillStyle = '#666';
            ctx.font = '16px Arial';
            ctx.fillText('No hay datos para mostrar', canvas.width / 2 - 80, canvas.height / 2);
            return;
        }

        this.drawBarChart(ctx, canvas, data, '#dc3545');
    }

    drawLineChart(ctx, canvas, data, color) {
        const padding = 50;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;
        
        // Find max value
        const maxValue = Math.max(...data.map(d => d.value));
        
        // Draw axes
        ctx.strokeStyle = '#ddd';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, canvas.height - padding);
        ctx.lineTo(canvas.width - padding, canvas.height - padding);
        ctx.stroke();
        
        // Draw line
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        data.forEach((point, index) => {
            const x = padding + (index / (data.length - 1)) * chartWidth;
            const y = canvas.height - padding - (point.value / maxValue) * chartHeight;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();
    }

    drawBarChart(ctx, canvas, data, color = '#667eea') {
        const padding = 50;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;
        
        // Find max value
        const maxValue = Math.max(...data.map(d => d.value));
        const barWidth = chartWidth / data.length - 10;
        
        // Draw axes
        ctx.strokeStyle = '#ddd';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, canvas.height - padding);
        ctx.lineTo(canvas.width - padding, canvas.height - padding);
        ctx.stroke();
        
        // Draw bars
        ctx.fillStyle = color;
        
        data.forEach((bar, index) => {
            const x = padding + index * (chartWidth / data.length) + 5;
            const barHeight = (bar.value / maxValue) * chartHeight;
            const y = canvas.height - padding - barHeight;
            
            ctx.fillRect(x, y, barWidth, barHeight);
            
            // Draw labels
            ctx.fillStyle = '#666';
            ctx.font = '12px Arial';
            ctx.fillText(bar.label, x, canvas.height - padding + 20);
            ctx.fillStyle = color;
        });
    }

    formatTime(dateString) {
        return new Date(dateString).toLocaleTimeString('es-CO', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
    }

    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
    }

    showError(message) {
        alert(`Error: ${message}`);
    }

    showSuccess(message) {
        alert(`Éxito: ${message}`);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ReportsManager();
});