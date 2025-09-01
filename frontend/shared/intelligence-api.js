// ===================================
// GASTROPYME INTELLIGENCE API CLIENT
// Frontend API integration layer
// ===================================

class IntelligenceAPI {
    constructor(baseURL = '') {
        this.baseURL = baseURL;
        this.websocket = null;
        this.subscribers = new Map();
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    // ==================
    // HTTP API METHODS
    // ==================

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };

        try {
            const response = await fetch(url, { ...defaultOptions, ...options });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error(`API Request failed for ${endpoint}:`, error);
            throw error;
        }
    }

    // Dashboard Intelligence APIs
    async getDashboardStats() {
        return await this.request('/api/dashboard-enterprise/stats');
    }

    async getAdvancedKPIs() {
        return await this.request('/api/dashboard-enterprise/kpis');
    }

    async getDashboardCharts(period = '7days') {
        return await this.request(`/api/dashboard-enterprise/charts?period=${period}`);
    }

    async getDashboardAlerts() {
        return await this.request('/api/dashboard-enterprise/alerts');
    }

    async getExecutiveSummary() {
        return await this.request('/api/dashboard-enterprise/executive-summary');
    }

    // Intelligence Predictions APIs
    async getStaffingPredictions() {
        return await this.request('/api/intelligence/staffing-predictions');
    }

    async getInventorySuggestions() {
        return await this.request('/api/inventory-enterprise/alerts');
    }

    async getInventoryPredictions() {
        return await this.request('/api/inventory-enterprise/enhanced');
    }

    async getDailyInsights(category = 'all', priority = 'all') {
        let url = '/api/intelligence/daily-insights';
        const params = new URLSearchParams();
        if (category !== 'all') params.append('category', category);
        if (priority !== 'all') params.append('priority', priority);
        if (params.toString()) url += '?' + params.toString();
        
        return await this.request(url);
    }

    async getStrategicAdvice() {
        return await this.request('/api/intelligence/strategic-advice');
    }

    async getCRMCampaigns() {
        return await this.request('/api/intelligence/crm-campaigns');
    }

    // Action APIs
    async approveInventorySuggestion(suggestionId) {
        return await this.request('/api/intelligence/approve-suggestion', {
            method: 'POST',
            body: JSON.stringify({
                type: 'inventory',
                suggestionId: suggestionId,
                action: 'approve'
            })
        });
    }

    async rejectInventorySuggestion(suggestionId) {
        return await this.request('/api/intelligence/approve-suggestion', {
            method: 'POST',
            body: JSON.stringify({
                type: 'inventory',
                suggestionId: suggestionId,
                action: 'reject'
            })
        });
    }

    async implementStrategicAction(actionId) {
        return await this.request('/api/intelligence/implement-action', {
            method: 'POST',
            body: JSON.stringify({
                actionId: actionId,
                status: 'implemented'
            })
        });
    }

    async sendCRMCampaign(campaignId) {
        return await this.request('/api/intelligence/crm-campaigns/send', {
            method: 'POST',
            body: JSON.stringify({
                campaignId: campaignId
            })
        });
    }

    // ==================
    // WEBSOCKET METHODS
    // ==================

    connectWebSocket() {
        if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
            return;
        }

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsURL = `${wsProtocol}//${window.location.host}?clientId=dashboard_intelligence`;

        this.websocket = new WebSocket(wsURL);

        this.websocket.onopen = () => {
            console.log('🔌 Intelligence WebSocket connected');
            this.reconnectAttempts = 0;
            this.notifySubscribers('connection', { status: 'connected' });
        };

        this.websocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleWebSocketMessage(data);
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        };

        this.websocket.onclose = () => {
            console.log('🔌 Intelligence WebSocket disconnected');
            this.notifySubscribers('connection', { status: 'disconnected' });
            this.attemptReconnect();
        };

        this.websocket.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.notifySubscribers('connection', { status: 'error', error });
        };
    }

    handleWebSocketMessage(data) {
        const { type, payload } = data;

        switch (type) {
            case 'dashboard_update':
                this.notifySubscribers('dashboard_update', payload);
                break;
            case 'inventory_alert':
                this.notifySubscribers('inventory_alert', payload);
                break;
            case 'staff_prediction_update':
                this.notifySubscribers('staff_prediction_update', payload);
                break;
            case 'strategic_insight_new':
                this.notifySubscribers('strategic_insight_new', payload);
                break;
            case 'crm_campaign_result':
                this.notifySubscribers('crm_campaign_result', payload);
                break;
            default:
                console.log('Unknown WebSocket message type:', type);
        }
    }

    subscribe(event, callback) {
        if (!this.subscribers.has(event)) {
            this.subscribers.set(event, new Set());
        }
        this.subscribers.get(event).add(callback);

        // Return unsubscribe function
        return () => {
            const eventSubscribers = this.subscribers.get(event);
            if (eventSubscribers) {
                eventSubscribers.delete(callback);
            }
        };
    }

    notifySubscribers(event, data) {
        const eventSubscribers = this.subscribers.get(event);
        if (eventSubscribers) {
            eventSubscribers.forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in subscriber for ${event}:`, error);
                }
            });
        }
    }

    attemptReconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.log('Max reconnection attempts reached');
            return;
        }

        this.reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
        
        console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
        
        setTimeout(() => {
            this.connectWebSocket();
        }, delay);
    }

    disconnect() {
        if (this.websocket) {
            this.websocket.close();
            this.websocket = null;
        }
        this.subscribers.clear();
    }

    // ==================
    // UTILITY METHODS
    // ==================

    formatCurrency(amount) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount);
    }

    formatPercentage(value, decimals = 1) {
        return `${value.toFixed(decimals)}%`;
    }

    formatDate(dateString) {
        return new Intl.DateTimeFormat('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(dateString));
    }

    getUrgencyColor(urgency) {
        const colors = {
            'critical': '#ff1744',
            'high': '#ffa726', 
            'medium': '#4ecdc4',
            'low': '#81c784'
        };
        return colors[urgency] || colors.medium;
    }

    getConfidenceLevel(confidence) {
        if (confidence >= 0.9) return { level: 'excellent', color: '#4ecdc4' };
        if (confidence >= 0.8) return { level: 'very-good', color: '#81c784' };
        if (confidence >= 0.7) return { level: 'good', color: '#ffa726' };
        if (confidence >= 0.6) return { level: 'moderate', color: '#ff9800' };
        return { level: 'low', color: '#ef5350' };
    }

    // Mock data generators (for testing when backend is not available)
    getMockDashboardStats() {
        return {
            success: true,
            data: {
                staffing_confidence: 0.85,
                critical_inventory_items: 3,
                sales_growth_weekly: 15.3,
                insights_generated_today: 12,
                last_prediction_update: new Date().toISOString()
            }
        };
    }

    getMockInventorySuggestions() {
        return {
            success: true,
            data: [
                {
                    id: 'inv_001',
                    ingredient_name: 'Tomates',
                    current_stock: 2.5,
                    days_remaining: 1.2,
                    suggested_quantity: 15,
                    estimated_cost: 37500,
                    urgency: 'critical',
                    confidence: 0.85,
                    reason: 'Stock crítico - alto consumo esperado fin de semana'
                },
                {
                    id: 'inv_002',
                    ingredient_name: 'Ajo',
                    current_stock: 1.8,
                    days_remaining: 3.1,
                    suggested_quantity: 8,
                    estimated_cost: 16000,
                    urgency: 'high',
                    confidence: 0.92,
                    reason: 'Consumo acelerado detectado'
                }
            ]
        };
    }

    getMockStaffPredictions() {
        return {
            success: true,
            data: {
                weekly_predictions: [
                    { day: 'Lunes', predicted_staff: 2, historical_avg: 2, confidence: 0.78 },
                    { day: 'Martes', predicted_staff: 3, historical_avg: 4, confidence: 0.82 },
                    { day: 'Miércoles', predicted_staff: 4, historical_avg: 3, confidence: 0.85 },
                    { day: 'Jueves', predicted_staff: 3, historical_avg: 4, confidence: 0.80 },
                    { day: 'Viernes', predicted_staff: 5, historical_avg: 4, confidence: 0.88 },
                    { day: 'Sábado', predicted_staff: 6, historical_avg: 7, confidence: 0.91 },
                    { day: 'Domingo', predicted_staff: 4, historical_avg: 5, confidence: 0.75 }
                ],
                summary: {
                    average_confidence: 0.83,
                    peak_day: 'Sábado',
                    peak_demand_increase: 0.40
                }
            }
        };
    }

    getMockDailyInsights() {
        return {
            success: true,
            data: [
                {
                    id: 'insight_001',
                    category: 'sales',
                    priority: 'high',
                    title: 'Crecimiento excepcional',
                    description: 'Las ventas han crecido 18% esta semana comparado con la anterior',
                    created_at: new Date().toISOString(),
                    is_actionable: false
                },
                {
                    id: 'insight_002',
                    category: 'inventory',
                    priority: 'critical',
                    title: 'Stock crítico detectado',
                    description: 'Tomates y ajo requieren reposición urgente antes del fin de semana',
                    created_at: new Date().toISOString(),
                    is_actionable: true
                }
            ]
        };
    }
}

// Global instance
window.intelligenceAPI = new IntelligenceAPI();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = IntelligenceAPI;
}