// ===================================
// GASTROPYME INTELLIGENCE DASHBOARD
// Main dashboard logic and UI management
// ===================================

class IntelligenceDashboard {
    constructor() {
        this.api = window.intelligenceAPI;
        this.charts = {};
        this.updateInterval = null;
        this.isConnected = false;
        this.mockMode = true; // Set to false when backend is available
        
        this.init();
    }

    async init() {
        console.log('🧠 Initializing Intelligence Dashboard...');
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Setup WebSocket connection
        this.setupWebSocketConnection();
        
        // Load initial data
        await this.loadInitialData();
        
        // Setup auto-refresh
        this.setupAutoRefresh();
        
        console.log('✅ Intelligence Dashboard initialized');
    }

    setupEventListeners() {
        // Navigation tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const targetTab = tab.dataset.tab;
                this.switchTab(targetTab);
            });
        });

        // Refresh buttons
        document.getElementById('refreshAlerts')?.addEventListener('click', () => {
            this.loadCriticalAlerts();
        });

        // Chart period selector
        document.getElementById('chartPeriod')?.addEventListener('change', (e) => {
            this.updatePredictionChart(e.target.value);
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const parent = e.target.closest('.urgency-filters');
                parent.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filterInventoryPredictions(e.target.dataset.urgency);
            });
        });

        // Time selector buttons
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const parent = e.target.closest('.time-selector');
                parent.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.updateSalesPredictions(e.target.dataset.period);
            });
        });

        // Insight filters
        document.getElementById('insightCategory')?.addEventListener('change', () => {
            this.loadInsights();
        });

        document.getElementById('insightPriority')?.addEventListener('change', () => {
            this.loadInsights();
        });
    }

    setupWebSocketConnection() {
        // Subscribe to WebSocket events
        this.api.subscribe('connection', (data) => {
            this.updateConnectionStatus(data.status);
        });

        this.api.subscribe('dashboard_update', (data) => {
            this.handleDashboardUpdate(data);
        });

        this.api.subscribe('inventory_alert', (data) => {
            this.handleInventoryAlert(data);
        });

        this.api.subscribe('staff_prediction_update', (data) => {
            this.handleStaffPredictionUpdate(data);
        });

        this.api.subscribe('strategic_insight_new', (data) => {
            this.handleNewInsight(data);
        });

        // Connect WebSocket
        this.api.connectWebSocket();
    }

    async loadInitialData() {
        this.showLoading(true);
        
        try {
            // Load all dashboard sections in parallel
            await Promise.all([
                this.loadKPICards(),
                this.loadCriticalAlerts(),
                this.loadPredictions(),
                this.loadInsights(),
                this.loadActions()
            ]);

            // Initialize charts
            this.initializeCharts();
            
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showNotification('Error cargando datos iniciales', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async loadKPICards() {
        try {
            const data = this.mockMode ? 
                this.api.getMockDashboardStats() : 
                await this.api.getDashboardStats();

            if (data.success) {
                this.updateKPICards(data.data);
            }
        } catch (error) {
            console.error('Error loading KPI cards:', error);
        }
    }

    updateKPICards(data) {
        // Staff prediction confidence
        const staffConfidence = document.getElementById('staffConfidence');
        const staffDetails = document.getElementById('staffDetails');
        if (staffConfidence && data.staffing_confidence) {
            staffConfidence.textContent = this.api.formatPercentage(data.staffing_confidence * 100, 0);
            staffDetails.textContent = 'Confianza promedio';
        }

        // Critical inventory items
        const inventoryAlerts = document.getElementById('inventoryAlerts');
        const inventoryDetails = document.getElementById('inventoryDetails');
        if (inventoryAlerts && data.critical_inventory_items !== undefined) {
            inventoryAlerts.textContent = data.critical_inventory_items;
            inventoryDetails.textContent = 'Items críticos';
            
            // Update trend indicator
            const inventoryTrend = document.getElementById('inventoryTrend');
            if (inventoryTrend) {
                inventoryTrend.className = data.critical_inventory_items > 0 ? 'kpi-trend critical' : 'kpi-trend';
            }
        }

        // Sales growth
        const salesGrowth = document.getElementById('salesGrowth');
        const salesDetails = document.getElementById('salesDetails');
        const salesTrend = document.getElementById('salesTrend');
        if (salesGrowth && data.sales_growth_weekly !== undefined) {
            salesGrowth.textContent = this.api.formatPercentage(data.sales_growth_weekly);
            salesDetails.textContent = 'vs semana anterior';
            
            if (salesTrend) {
                if (data.sales_growth_weekly > 0) {
                    salesTrend.innerHTML = '<i class="fas fa-arrow-up"></i>';
                    salesTrend.className = 'kpi-trend';
                } else {
                    salesTrend.innerHTML = '<i class="fas fa-arrow-down"></i>';
                    salesTrend.className = 'kpi-trend critical';
                }
            }
        }

        // Insights count
        const insightsCount = document.getElementById('insightsCount');
        const insightsDetails = document.getElementById('insightsDetails');
        if (insightsCount && data.insights_generated_today !== undefined) {
            insightsCount.textContent = data.insights_generated_today;
            insightsDetails.textContent = 'Generados hoy';
        }

        // Update last update time
        this.updateLastUpdateTime();
    }

    async loadCriticalAlerts() {
        try {
            const inventoryData = this.mockMode ?
                this.api.getMockInventorySuggestions() :
                await this.api.getInventorySuggestions();

            const alertsContainer = document.getElementById('criticalAlerts');
            if (!alertsContainer) return;

            if (inventoryData.success && inventoryData.data) {
                const criticalAlerts = inventoryData.data.filter(item => 
                    item.urgency === 'critical' || item.urgency === 'high'
                );

                if (criticalAlerts.length > 0) {
                    alertsContainer.innerHTML = criticalAlerts.map(alert => `
                        <div class="alert-item ${alert.urgency}" data-alert-id="${alert.id}">
                            <div class="alert-icon">
                                <i class="fas fa-exclamation-triangle"></i>
                            </div>
                            <div class="alert-content">
                                <div class="alert-title">
                                    ${alert.ingredient_name}: Stock crítico
                                </div>
                                <div class="alert-description">
                                    ${alert.days_remaining.toFixed(1)} días restantes • 
                                    Sugerido: ${alert.suggested_quantity} unidades • 
                                    Costo: ${this.api.formatCurrency(alert.estimated_cost)}
                                </div>
                            </div>
                            <div class="alert-time">
                                ${this.getTimeAgo(new Date())}
                            </div>
                        </div>
                    `).join('');
                } else {
                    alertsContainer.innerHTML = `
                        <div class="alert-placeholder">
                            <i class="fas fa-check-circle" style="color: var(--success-ai);"></i>
                            No hay alertas críticas
                        </div>
                    `;
                }
            }
        } catch (error) {
            console.error('Error loading critical alerts:', error);
        }
    }

    async loadPredictions() {
        await Promise.all([
            this.loadStaffPredictions(),
            this.loadInventoryPredictions()
        ]);
    }

    async loadStaffPredictions() {
        try {
            const data = this.mockMode ?
                this.api.getMockStaffPredictions() :
                await this.api.getStaffingPredictions();

            if (data.success && data.data) {
                this.updateStaffCalendar(data.data);
                this.updateStaffSummary(data.data);
            }
        } catch (error) {
            console.error('Error loading staff predictions:', error);
        }
    }

    updateStaffCalendar(data) {
        const calendar = document.getElementById('staffCalendar');
        if (!calendar || !data.weekly_predictions) return;

        const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
        const calendarHTML = `
            <div class="calendar-grid">
                <div class="calendar-header">
                    ${days.map(day => `<div class="day-header">${day}</div>`).join('')}
                </div>
                <div class="calendar-predictions">
                    ${data.weekly_predictions.map((prediction, index) => `
                        <div class="day-prediction">
                            <div class="predicted-staff">${prediction.predicted_staff}</div>
                            <div class="historical-staff">${prediction.historical_avg}</div>
                            <div class="confidence-indicator" style="width: ${prediction.confidence * 100}%"></div>
                        </div>
                    `).join('')}
                </div>
                <div class="calendar-legend">
                    <div class="legend-item">
                        <div class="legend-color predicted"></div>
                        <span>IA Predicción</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color historical"></div>
                        <span>Histórico</span>
                    </div>
                </div>
            </div>
        `;

        calendar.innerHTML = calendarHTML;

        // Update confidence badge
        const confidenceBadge = document.getElementById('staffConfidenceBadge');
        if (confidenceBadge && data.summary) {
            confidenceBadge.textContent = this.api.formatPercentage(data.summary.average_confidence * 100, 0);
        }
    }

    updateStaffSummary(data) {
        const summary = document.getElementById('staffSummary');
        if (!summary || !data.summary) return;

        const avgStaff = data.weekly_predictions.reduce((sum, pred) => sum + pred.predicted_staff, 0) / data.weekly_predictions.length;
        
        summary.innerHTML = `
            <p>Personal promedio recomendado: <strong>${avgStaff.toFixed(1)} personas/turno</strong></p>
            <p>Día con mayor demanda: <strong>${data.summary.peak_day} (+${this.api.formatPercentage(data.summary.peak_demand_increase * 100, 0)})</strong></p>
        `;
    }

    async loadInventoryPredictions() {
        try {
            const data = this.mockMode ?
                this.api.getMockInventorySuggestions() :
                await this.api.getInventoryPredictions();

            if (data.success && data.data) {
                this.updateInventoryPredictions(data.data);
            }
        } catch (error) {
            console.error('Error loading inventory predictions:', error);
        }
    }

    updateInventoryPredictions(predictions) {
        const container = document.getElementById('inventoryPredictions');
        if (!container) return;

        const predictionsHTML = predictions.map(prediction => `
            <div class="prediction-item ${prediction.urgency}" data-prediction-id="${prediction.id}">
                <div class="prediction-header">
                    <div class="ingredient-info">
                        <span class="ingredient-name">${prediction.ingredient_name}</span>
                        <span class="stock-info">${prediction.current_stock}kg • ${prediction.days_remaining.toFixed(1)} días</span>
                    </div>
                    <div class="urgency-badge ${prediction.urgency}">
                        ${prediction.urgency.toUpperCase()}
                    </div>
                </div>
                <div class="prediction-details">
                    <div class="suggestion-info">
                        <strong>Sugerencia:</strong> ${prediction.suggested_quantity}kg • 
                        ${this.api.formatCurrency(prediction.estimated_cost)} • 
                        Conf: ${this.api.formatPercentage(prediction.confidence * 100, 0)}
                    </div>
                    <div class="prediction-reason">${prediction.reason}</div>
                </div>
                <div class="prediction-actions">
                    <button class="action-btn approve" onclick="dashboard.approveSuggestion('${prediction.id}')">
                        <i class="fas fa-check"></i> Aprobar
                    </button>
                    <button class="action-btn reject" onclick="dashboard.rejectSuggestion('${prediction.id}')">
                        <i class="fas fa-times"></i> Rechazar
                    </button>
                    <button class="action-btn adjust" onclick="dashboard.adjustSuggestion('${prediction.id}')">
                        <i class="fas fa-edit"></i> Ajustar
                    </button>
                </div>
            </div>
        `).join('');

        container.innerHTML = predictionsHTML;
    }

    filterInventoryPredictions(urgency) {
        const predictions = document.querySelectorAll('#inventoryPredictions .prediction-item');
        predictions.forEach(prediction => {
            if (urgency === 'all' || prediction.classList.contains(urgency)) {
                prediction.style.display = 'block';
            } else {
                prediction.style.display = 'none';
            }
        });
    }

    async loadInsights() {
        try {
            const category = document.getElementById('insightCategory')?.value || 'all';
            const priority = document.getElementById('insightPriority')?.value || 'all';
            
            const data = this.mockMode ?
                this.api.getMockDailyInsights() :
                await this.api.getDailyInsights(category, priority);

            if (data.success && data.data) {
                this.updateInsightsList(data.data);
            }
        } catch (error) {
            console.error('Error loading insights:', error);
        }
    }

    updateInsightsList(insights) {
        const container = document.getElementById('insightsList');
        if (!container) return;

        if (insights.length === 0) {
            container.innerHTML = `
                <div class="insights-placeholder">
                    <i class="fas fa-lightbulb"></i>
                    No hay insights para los filtros seleccionados
                </div>
            `;
            return;
        }

        const insightsHTML = insights.map(insight => `
            <div class="insight-item ${insight.priority}" data-insight-id="${insight.id}">
                <div class="insight-header">
                    <div class="insight-category">
                        <i class="fas fa-${this.getInsightIcon(insight.category)}"></i>
                        ${insight.category.toUpperCase()}
                    </div>
                    <div class="insight-priority ${insight.priority}">
                        ${insight.priority.toUpperCase()}
                    </div>
                </div>
                <div class="insight-content">
                    <h4 class="insight-title">${insight.title}</h4>
                    <p class="insight-description">${insight.description}</p>
                </div>
                <div class="insight-meta">
                    <span class="insight-time">${this.api.formatDate(insight.created_at)}</span>
                    ${insight.is_actionable ? '<span class="actionable-badge">Accionable</span>' : ''}
                </div>
            </div>
        `).join('');

        container.innerHTML = insightsHTML;
    }

    async loadActions() {
        // This would load pending actions from the backend
        // For now, we'll use placeholder data
        this.updateActionCounts({ pending: 8, completed: 23 });
        this.loadActionsByCategory();
    }

    updateActionCounts(counts) {
        const pendingActions = document.getElementById('pendingActions');
        const completedActions = document.getElementById('completedActions');
        
        if (pendingActions) pendingActions.textContent = counts.pending;
        if (completedActions) completedActions.textContent = counts.completed;
    }

    loadActionsByCategory() {
        // Mock action data
        const actions = {
            inventory: [
                { id: 'inv_act_1', title: 'Reponer Tomates (15kg)', urgent: true },
                { id: 'inv_act_2', title: 'Revisar Ajo (8kg)', urgent: false }
            ],
            staff: [
                { id: 'staff_act_1', title: 'Programar personal extra sábado', urgent: true }
            ],
            strategic: [
                { id: 'strat_act_1', title: 'Implementar promoción fin de semana', urgent: false },
                { id: 'strat_act_2', title: 'Revisar precios productos baja rotación', urgent: true }
            ],
            crm: [
                { id: 'crm_act_1', title: 'Enviar campaña clientes VIP (12 clientes)', urgent: false }
            ]
        };

        Object.keys(actions).forEach(category => {
            this.updateActionCategory(category, actions[category]);
        });
    }

    updateActionCategory(category, actions) {
        const container = document.getElementById(`${category}Actions`);
        if (!container) return;

        const actionsHTML = actions.map(action => `
            <div class="action-item ${action.urgent ? 'urgent' : ''}" data-action-id="${action.id}">
                <div class="action-content">
                    <span class="action-title">${action.title}</span>
                    ${action.urgent ? '<span class="urgent-badge">Urgente</span>' : ''}
                </div>
                <div class="action-buttons">
                    <button class="action-btn approve" onclick="dashboard.executeAction('${action.id}')">
                        <i class="fas fa-play"></i>
                    </button>
                </div>
            </div>
        `).join('');

        container.innerHTML = actionsHTML;
    }

    initializeCharts() {
        this.initializePredictionChart();
        this.initializeAccuracyChart();
        this.initializeSalesPredictionChart();
    }

    initializePredictionChart() {
        const canvas = document.getElementById('predictionChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        this.charts.prediction = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
                datasets: [{
                    label: 'Predicción IA',
                    data: [2, 3, 4, 3, 5, 6, 4],
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    fill: true,
                    tension: 0.4
                }, {
                    label: 'Real',
                    data: [2, 4, 3, 4, 4, 7, 5],
                    borderColor: '#4ecdc4',
                    backgroundColor: 'rgba(78, 205, 196, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#ffffff' }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        ticks: { color: '#b8c5d6' }
                    },
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        ticks: { color: '#b8c5d6' }
                    }
                }
            }
        });
    }

    initializeAccuracyChart() {
        const canvas = document.getElementById('accuracyChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        this.charts.accuracy = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Personal', 'Inventario', 'Ventas', 'CRM'],
                datasets: [{
                    data: [85, 92, 78, 88],
                    backgroundColor: [
                        '#667eea',
                        '#4ecdc4', 
                        '#ffa726',
                        '#ef5350'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { 
                            color: '#ffffff',
                            padding: 20 
                        }
                    }
                }
            }
        });
    }

    initializeSalesPredictionChart() {
        const canvas = document.getElementById('salesPredictionChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        this.charts.salesPrediction = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
                datasets: [{
                    label: 'Ventas Predichas',
                    data: [2, 3, 5, 8, 12, 15, 10, 8, 6, 4],
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: '#667eea',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#ffffff' }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        ticks: { color: '#b8c5d6' }
                    },
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        ticks: { color: '#b8c5d6' }
                    }
                }
            }
        });
    }

    // Event Handlers
    switchTab(tabName) {
        // Update nav tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Load tab-specific data if needed
        this.onTabSwitch(tabName);
    }

    onTabSwitch(tabName) {
        switch (tabName) {
            case 'predictions':
                // Refresh charts if needed
                Object.values(this.charts).forEach(chart => {
                    if (chart) chart.resize();
                });
                break;
            case 'insights':
                this.loadInsights();
                break;
            case 'actions':
                this.loadActions();
                break;
        }
    }

    async approveSuggestion(suggestionId) {
        try {
            this.showLoading(true);
            
            if (this.mockMode) {
                // Mock approval
                setTimeout(() => {
                    this.showNotification('Sugerencia aprobada exitosamente', 'success');
                    this.loadInventoryPredictions();
                }, 1000);
            } else {
                await this.api.approveInventorySuggestion(suggestionId);
                this.showNotification('Sugerencia aprobada exitosamente', 'success');
                this.loadInventoryPredictions();
            }
        } catch (error) {
            console.error('Error approving suggestion:', error);
            this.showNotification('Error aprobando sugerencia', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async rejectSuggestion(suggestionId) {
        try {
            this.showLoading(true);
            
            if (this.mockMode) {
                // Mock rejection
                setTimeout(() => {
                    this.showNotification('Sugerencia rechazada', 'info');
                    this.loadInventoryPredictions();
                }, 1000);
            } else {
                await this.api.rejectInventorySuggestion(suggestionId);
                this.showNotification('Sugerencia rechazada', 'info');
                this.loadInventoryPredictions();
            }
        } catch (error) {
            console.error('Error rejecting suggestion:', error);
            this.showNotification('Error rechazando sugerencia', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    adjustSuggestion(suggestionId) {
        // This would open a modal for adjusting the suggestion
        this.showNotification('Función de ajuste en desarrollo', 'info');
    }

    async executeAction(actionId) {
        try {
            this.showLoading(true);
            
            if (this.mockMode) {
                // Mock action execution
                setTimeout(() => {
                    this.showNotification('Acción ejecutada exitosamente', 'success');
                    this.loadActions();
                }, 1000);
            } else {
                await this.api.implementStrategicAction(actionId);
                this.showNotification('Acción ejecutada exitosamente', 'success');
                this.loadActions();
            }
        } catch (error) {
            console.error('Error executing action:', error);
            this.showNotification('Error ejecutando acción', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    // WebSocket Event Handlers
    handleDashboardUpdate(data) {
        this.updateKPICards(data);
        this.updateLastUpdateTime();
    }

    handleInventoryAlert(data) {
        this.showNotification(`Alerta de inventario: ${data.message}`, 'warning');
        this.loadCriticalAlerts();
    }

    handleStaffPredictionUpdate(data) {
        this.showNotification('Predicciones de personal actualizadas', 'info');
        this.loadStaffPredictions();
    }

    handleNewInsight(data) {
        this.showNotification(`Nuevo insight: ${data.title}`, 'info');
        this.loadInsights();
    }

    // Utility Methods
    updateConnectionStatus(status) {
        const indicator = document.getElementById('connectionStatus');
        if (!indicator) return;

        const statusElement = indicator.querySelector('span');
        const iconElement = indicator.querySelector('i');

        switch (status) {
            case 'connected':
                statusElement.textContent = 'Conectado';
                iconElement.style.color = '#4ecdc4';
                this.isConnected = true;
                break;
            case 'disconnected':
                statusElement.textContent = 'Desconectado';
                iconElement.style.color = '#ef5350';
                this.isConnected = false;
                break;
            case 'error':
                statusElement.textContent = 'Error';
                iconElement.style.color = '#ffa726';
                this.isConnected = false;
                break;
        }
    }

    updateLastUpdateTime() {
        const element = document.getElementById('updateTime');
        if (element) {
            element.textContent = new Date().toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    }

    setupAutoRefresh() {
        // Refresh data every 30 seconds
        this.updateInterval = setInterval(() => {
            if (this.isConnected) {
                this.loadKPICards();
                this.loadCriticalAlerts();
            }
        }, 30000);
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.toggle('active', show);
        }
    }

    showNotification(message, type = 'info') {
        const toast = document.getElementById('notificationToast');
        if (!toast) return;

        const messageElement = toast.querySelector('.notification-message');
        const iconElement = toast.querySelector('i');

        messageElement.textContent = message;
        
        // Update icon based on type
        const iconClass = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        }[type] || 'fa-bell';

        iconElement.className = `fas ${iconClass}`;

        // Show toast
        toast.classList.add('show');

        // Auto hide after 5 seconds
        setTimeout(() => {
            toast.classList.remove('show');
        }, 5000);

        // Add close button functionality
        const closeButton = toast.querySelector('.notification-close');
        closeButton.onclick = () => toast.classList.remove('show');
    }

    getInsightIcon(category) {
        const icons = {
            sales: 'chart-line',
            inventory: 'boxes',
            staff: 'users',
            customers: 'heart'
        };
        return icons[category] || 'lightbulb';
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'hace un momento';
        if (diffInMinutes < 60) return `hace ${diffInMinutes} min`;
        
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `hace ${diffInHours}h`;
        
        const diffInDays = Math.floor(diffInHours / 24);
        return `hace ${diffInDays} días`;
    }

    // Cleanup
    destroy() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
        this.api.disconnect();
        
        // Destroy charts
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new IntelligenceDashboard();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.dashboard) {
        window.dashboard.destroy();
    }
});