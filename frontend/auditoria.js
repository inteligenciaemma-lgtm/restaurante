class AuditManager {
    constructor() {
        this.clientId = this.getClientId();
        this.apiBase = '/api/audit';
        this.currentTab = 'dashboard';
        this.currentPage = 1;
        this.itemsPerPage = 20;
        this.currentAlert = null;
        this.init();
    }

    getClientId() {
        // Using the correct client ID from the document maestro
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('clientId') || '33333333-3333-3333-3333-333333333331';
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

        // Logs controls
        document.getElementById('apply-filters-btn')?.addEventListener('click', () => {
            this.currentPage = 1;
            this.loadAuditLogs();
        });

        document.getElementById('refresh-logs-btn')?.addEventListener('click', () => {
            this.loadAuditLogs();
        });

        document.getElementById('export-logs-btn')?.addEventListener('click', () => {
            this.exportLogs();
        });

        // Fraud controls
        document.getElementById('apply-fraud-filters-btn')?.addEventListener('click', () => {
            this.currentPage = 1;
            this.loadFraudAlerts();
        });

        document.getElementById('refresh-fraud-btn')?.addEventListener('click', () => {
            this.loadFraudAlerts();
        });

        document.getElementById('detect-fraud-btn')?.addEventListener('click', () => {
            this.detectFraud();
        });

        // Security controls
        document.getElementById('run-security-scan-btn')?.addEventListener('click', () => {
            this.runSecurityScan();
        });

        document.getElementById('generate-security-report-btn')?.addEventListener('click', () => {
            this.generateSecurityReport();
        });

        document.getElementById('clear-old-logs-btn')?.addEventListener('click', () => {
            this.clearOldLogs();
        });

        // Pagination controls
        this.setupPaginationControls('logs');
        this.setupPaginationControls('fraud');

        // Modal controls
        document.getElementById('resolve-alert-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.resolveAlert();
        });

        document.getElementById('cancel-resolution')?.addEventListener('click', () => {
            this.hideAlertModal();
        });

        // Close modal when clicking X or outside
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                modal.classList.remove('show');
            });
        });

        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('show');
                }
            });
        });
    }

    setupPaginationControls(type) {
        const prevBtn = document.getElementById(`${type}-prev-page`);
        const nextBtn = document.getElementById(`${type}-next-page`);

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    if (type === 'logs') {
                        this.loadAuditLogs();
                    } else {
                        this.loadFraudAlerts();
                    }
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.currentPage++;
                if (type === 'logs') {
                    this.loadAuditLogs();
                } else {
                    this.loadFraudAlerts();
                }
            });
        }
    }

    setDefaultDates() {
        const today = new Date();
        const sevenDaysAgo = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));
        
        const startDate = document.getElementById('start-date');
        const endDate = document.getElementById('end-date');
        
        if (startDate) startDate.value = this.formatDate(sevenDaysAgo);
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
                case 'logs':
                    await this.loadAuditLogs();
                    break;
                case 'fraud':
                    await this.loadFraudAlerts();
                    break;
                case 'security':
                    await this.loadSecurityData();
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
                'X-Client-ID': 'pergola',
                ...options.headers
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
            document.getElementById('total-logs').textContent = data.auditStats.total_logs || 0;
            document.getElementById('logs-24h').textContent = data.auditStats.logs_24h || 0;
            document.getElementById('unique-users').textContent = data.auditStats.unique_users_active || 0;
            document.getElementById('active-alerts').textContent = data.fraudStats.active_alerts || 0;
            document.getElementById('critical-alerts').textContent = data.fraudStats.critical_alerts || 0;
            document.getElementById('alerts-24h').textContent = data.fraudStats.alerts_24h || 0;

            // Render recent activity
            this.renderRecentActivity(data.recentActivity || []);

            // Render active users
            this.renderActiveUsers(data.activeUsers || []);

            // Render recent alerts
            this.renderRecentAlerts(data.recentAlerts || []);

        } catch (error) {
            console.error('Error loading dashboard:', error);
            this.showError('Error cargando dashboard');
        }
    }

    async loadAuditLogs() {
        try {
            const startDate = document.getElementById('start-date')?.value;
            const endDate = document.getElementById('end-date')?.value;
            const actionType = document.getElementById('action-filter')?.value;
            const userId = document.getElementById('user-filter')?.value;
            const offset = (this.currentPage - 1) * this.itemsPerPage;

            let endpoint = `/logs?limit=${this.itemsPerPage}&offset=${offset}`;
            if (startDate) endpoint += `&startDate=${startDate}`;
            if (endDate) endpoint += `&endDate=${endDate}`;
            if (actionType) endpoint += `&actionType=${actionType}`;
            if (userId) endpoint += `&userId=${userId}`;

            const response = await this.apiCall(endpoint);
            const data = response.data;

            this.renderAuditLogs(data.logs || []);
            this.updatePagination('logs', data.total || 0);

        } catch (error) {
            console.error('Error loading audit logs:', error);
            this.showError('Error cargando logs de auditoría');
        }
    }

    async loadFraudAlerts() {
        try {
            const severity = document.getElementById('severity-filter')?.value;
            const status = document.getElementById('status-filter')?.value || 'active';
            const offset = (this.currentPage - 1) * this.itemsPerPage;

            let endpoint = `/fraud-alerts?limit=${this.itemsPerPage}&offset=${offset}&status=${status}`;
            if (severity) endpoint += `&severity=${severity}`;

            const response = await this.apiCall(endpoint);
            const data = response.data;

            this.renderFraudAlerts(data.alerts || []);
            this.updatePagination('fraud', data.total || 0);

        } catch (error) {
            console.error('Error loading fraud alerts:', error);
            this.showError('Error cargando alertas de fraude');
        }
    }

    async loadSecurityData() {
        try {
            const response = await this.apiCall('/fraud-alerts/stats');
            const data = response.data;

            this.renderSecurityStats(data);

        } catch (error) {
            console.error('Error loading security data:', error);
            this.showError('Error cargando datos de seguridad');
        }
    }

    renderRecentActivity(activities) {
        const container = document.getElementById('recent-activity');
        
        if (activities.length === 0) {
            container.innerHTML = '<p>No hay actividad reciente</p>';
            return;
        }

        const activitiesHtml = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-action">${this.getActionDescription(activity.action_type)}</div>
                <div class="activity-count">${activity.count}</div>
            </div>
        `).join('');

        container.innerHTML = activitiesHtml;
    }

    renderActiveUsers(users) {
        const container = document.getElementById('active-users');
        
        if (users.length === 0) {
            container.innerHTML = '<p>No hay usuarios activos</p>';
            return;
        }

        const usersHtml = users.map(user => `
            <div class="user-activity-item">
                <div class="user-activity-info">
                    <div class="user-name">${user.user_name || 'Usuario desconocido'}</div>
                    <div class="user-id">ID: ${user.user_id}</div>
                </div>
                <div class="activity-count-badge">${user.activity_count}</div>
            </div>
        `).join('');

        container.innerHTML = usersHtml;
    }

    renderRecentAlerts(alerts) {
        const container = document.getElementById('recent-alerts');
        
        if (alerts.length === 0) {
            container.innerHTML = '<p>No hay alertas recientes</p>';
            return;
        }

        const alertsHtml = alerts.map(alert => `
            <div class="fraud-alert-item ${alert.is_resolved ? 'resolved' : ''}">
                <div class="fraud-alert-header">
                    <div>
                        <span class="alert-type ${alert.alert_type.toLowerCase().replace(/_/g, '-')}">${this.getAlertTypeDescription(alert.alert_type)}</span>
                        <span class="severity-badge severity-${alert.severity}">${alert.severity}</span>
                    </div>
                </div>
                <div class="alert-description">${alert.description}</div>
                <div class="alert-details">
                    <span>👤 ${alert.user_name || 'Usuario desconocido'}</span>
                    <span>📅 ${this.formatDateTime(alert.created_at)}</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = alertsHtml;
    }

    renderAuditLogs(logs) {
        const tbody = document.querySelector('#audit-logs-table tbody');
        
        if (logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">No se encontraron logs</td></tr>';
            return;
        }

        const logsHtml = logs.map(log => `
            <tr>
                <td>${this.formatDateTime(log.created_at)}</td>
                <td>${log.user_name || log.user_id || 'N/A'}</td>
                <td>${this.getActionDescription(log.action_type)}</td>
                <td>${log.table_affected || 'N/A'}</td>
                <td>${log.ip_address || 'N/A'}</td>
                <td>
                    <button class="log-details-btn" onclick="auditManager.showLogDetails('${log.id}')">
                        Ver Detalles
                    </button>
                </td>
            </tr>
        `).join('');

        tbody.innerHTML = logsHtml;
    }

    renderFraudAlerts(alerts) {
        const container = document.getElementById('fraud-alerts-list');
        
        if (alerts.length === 0) {
            container.innerHTML = '<p>No hay alertas de fraude</p>';
            return;
        }

        const alertsHtml = alerts.map(alert => `
            <div class="fraud-alert-item ${alert.is_resolved ? 'resolved' : ''}">
                <div class="fraud-alert-header">
                    <div>
                        <span class="alert-type ${alert.alert_type.toLowerCase().replace(/_/g, '-')}">${this.getAlertTypeDescription(alert.alert_type)}</span>
                        <span class="severity-badge severity-${alert.severity}">${alert.severity}</span>
                    </div>
                    <div>${this.formatDateTime(alert.created_at)}</div>
                </div>
                <div class="alert-description">${alert.description}</div>
                <div class="alert-details">
                    <span>👤 ${alert.user_name || 'Usuario desconocido'}</span>
                    <span>🆔 ${alert.user_id}</span>
                    ${alert.is_resolved ? `<span>✅ Resuelta por ${alert.resolved_by_name || 'N/A'}</span>` : ''}
                </div>
                ${!alert.is_resolved ? `
                    <div class="alert-actions">
                        <button class="resolve-btn" onclick="auditManager.showResolveModal('${alert.id}')">
                            Resolver
                        </button>
                    </div>
                ` : ''}
            </div>
        `).join('');

        container.innerHTML = alertsHtml;
    }

    renderSecurityStats(data) {
        const alertsByType = document.getElementById('alerts-by-type');
        const securitySummary = document.getElementById('security-summary');

        // Render alerts by type
        if (data.alertsByType && data.alertsByType.length > 0) {
            const typeHtml = data.alertsByType.map(type => `
                <div class="activity-item">
                    <div class="activity-action">${this.getAlertTypeDescription(type.alert_type)}</div>
                    <div class="activity-count">${type.count} (${type.active_count} activas)</div>
                </div>
            `).join('');
            alertsByType.innerHTML = typeHtml;
        } else {
            alertsByType.innerHTML = '<p>No hay alertas por tipo</p>';
        }

        // Render security summary
        const stats = data.stats;
        const summaryHtml = `
            <div class="security-stat">
                <strong>Total de Alertas:</strong> ${stats.total_alerts || 0}
            </div>
            <div class="security-stat">
                <strong>Alertas Activas:</strong> ${stats.active_alerts || 0}
            </div>
            <div class="security-stat">
                <strong>Alertas Críticas:</strong> ${stats.critical_active || 0}
            </div>
            <div class="security-stat">
                <strong>Alertas Altas:</strong> ${stats.high_active || 0}
            </div>
            <div class="security-stat">
                <strong>Últimas 24h:</strong> ${stats.alerts_24h || 0}
            </div>
            <div class="security-stat">
                <strong>Últimos 7 días:</strong> ${stats.alerts_7d || 0}
            </div>
        `;
        securitySummary.innerHTML = summaryHtml;
    }

    updatePagination(type, totalItems) {
        const totalPages = Math.ceil(totalItems / this.itemsPerPage);
        const pageInfo = document.getElementById(`${type}-page-info`);
        const prevBtn = document.getElementById(`${type}-prev-page`);
        const nextBtn = document.getElementById(`${type}-next-page`);

        if (pageInfo) {
            pageInfo.textContent = `Página ${this.currentPage} de ${totalPages}`;
        }

        if (prevBtn) {
            prevBtn.disabled = this.currentPage <= 1;
        }

        if (nextBtn) {
            nextBtn.disabled = this.currentPage >= totalPages;
        }
    }

    showResolveModal(alertId) {
        this.currentAlert = alertId;
        const modal = document.getElementById('alert-modal');
        modal.classList.add('show');
    }

    hideAlertModal() {
        document.getElementById('alert-modal').classList.remove('show');
        this.currentAlert = null;
    }

    async resolveAlert() {
        if (!this.currentAlert) return;

        try {
            this.showLoading();
            const resolutionNotes = document.getElementById('resolution-notes').value;

            await this.apiCall(`/fraud-alerts/${this.currentAlert}/resolve`, {
                method: 'PUT',
                body: JSON.stringify({
                    resolvedBy: 'current-user-id', // In a real app, get from session
                    resolutionNotes
                })
            });

            this.hideLoading();
            this.hideAlertModal();
            this.showSuccess('Alerta resuelta exitosamente');
            await this.loadFraudAlerts();

        } catch (error) {
            this.hideLoading();
            console.error('Error resolving alert:', error);
            this.showError('Error al resolver alerta');
        }
    }

    async showLogDetails(logId) {
        // For now, show a placeholder. In a real implementation, 
        // you would fetch detailed log information
        this.showInfo('Funcionalidad de detalles del log en desarrollo');
    }

    async detectFraud() {
        if (!confirm('¿Ejecutar detección automática de fraude? Esto puede tomar unos momentos.')) {
            return;
        }

        try {
            this.showLoading();
            const response = await this.apiCall('/detect-fraud', {
                method: 'POST'
            });

            this.hideLoading();
            this.showSuccess(response.message);
            await this.loadFraudAlerts();

        } catch (error) {
            this.hideLoading();
            console.error('Error detecting fraud:', error);
            this.showError('Error en detección de fraude');
        }
    }

    async runSecurityScan() {
        this.showInfo('Funcionalidad de escaneo de seguridad en desarrollo');
    }

    async generateSecurityReport() {
        this.showInfo('Funcionalidad de reporte de seguridad en desarrollo');
    }

    async clearOldLogs() {
        if (!confirm('¿Eliminar logs antiguos? Esta acción no se puede deshacer.')) {
            return;
        }
        this.showInfo('Funcionalidad de limpieza de logs en desarrollo');
    }

    async exportLogs() {
        this.showInfo('Funcionalidad de exportación en desarrollo');
    }

    getActionDescription(actionType) {
        const descriptions = {
            'USER_LOGIN': 'Inicio de sesión',
            'USER_LOGOUT': 'Cierre de sesión',
            'ORDER_CREATED': 'Orden creada',
            'ORDER_CANCELLED': 'Orden cancelada',
            'PAYMENT_PROCESSED': 'Pago procesado',
            'PRODUCT_ADDED': 'Producto agregado',
            'PRODUCT_UPDATED': 'Producto actualizado',
            'USER_CREATED': 'Usuario creado',
            'USER_UPDATED': 'Usuario actualizado',
            'INVENTORY_UPDATED': 'Inventario actualizado'
        };
        return descriptions[actionType] || actionType;
    }

    getAlertTypeDescription(alertType) {
        const descriptions = {
            'MULTIPLE_VOIDS': 'Cancelaciones Múltiples',
            'HIGH_DISCOUNTS': 'Descuentos Altos',
            'UNUSUAL_LOGIN_PATTERN': 'Patrón de Login Inusual',
            'EXCESSIVE_REFUNDS': 'Reembolsos Excesivos',
            'UNUSUAL_PATTERNS': 'Patrones Inusuales'
        };
        return descriptions[alertType] || alertType;
    }

    formatDateTime(dateString) {
        return new Date(dateString).toLocaleString('es-CO');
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

    showInfo(message) {
        alert(`Info: ${message}`);
    }
}

// Initialize Audit Manager when DOM is loaded
let auditManager;
document.addEventListener('DOMContentLoaded', () => {
    auditManager = new AuditManager();
});