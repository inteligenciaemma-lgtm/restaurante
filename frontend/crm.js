class CRMManager {
    constructor() {
        this.clientId = this.getClientId();
        this.apiBase = '/api/crm';
        this.currentTab = 'dashboard';
        this.currentPage = 1;
        this.customersPerPage = 20;
        this.currentCustomer = null;
        this.init();
    }

    getClientId() {
        // Using the correct client ID from the document maestro
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('clientId') || '33333333-3333-3333-3333-333333333331';
    }

    async init() {
        this.setupEventListeners();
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

        // Customer controls
        document.getElementById('add-customer-btn')?.addEventListener('click', () => {
            this.showCustomerModal();
        });

        document.getElementById('refresh-customers-btn')?.addEventListener('click', () => {
            this.loadCustomers();
        });

        document.getElementById('search-btn')?.addEventListener('click', () => {
            this.searchCustomers();
        });

        document.getElementById('customer-search')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchCustomers();
            }
        });

        // Pagination
        document.getElementById('prev-page')?.addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.loadCustomers();
            }
        });

        document.getElementById('next-page')?.addEventListener('click', () => {
            this.currentPage++;
            this.loadCustomers();
        });

        // Loyalty controls
        document.getElementById('add-points-btn')?.addEventListener('click', () => {
            this.managePoints(true);
        });

        document.getElementById('remove-points-btn')?.addEventListener('click', () => {
            this.managePoints(false);
        });

        // Campaign controls
        document.getElementById('generate-campaigns-btn')?.addEventListener('click', () => {
            this.generateCampaigns();
        });

        document.getElementById('refresh-campaigns-btn')?.addEventListener('click', () => {
            this.loadCampaigns();
        });

        document.getElementById('campaign-filter')?.addEventListener('change', () => {
            this.loadCampaigns();
        });

        // Modal controls
        document.getElementById('customer-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCustomer();
        });

        document.getElementById('cancel-customer')?.addEventListener('click', () => {
            this.hideCustomerModal();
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
                case 'customers':
                    await this.loadCustomers();
                    break;
                case 'loyalty':
                    await this.loadLoyaltyData();
                    break;
                case 'campaigns':
                    await this.loadCampaigns();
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
            document.getElementById('total-customers').textContent = data.stats.total_customers || 0;
            document.getElementById('active-customers').textContent = data.stats.active_customers || 0;
            document.getElementById('inactive-customers').textContent = data.stats.inactive_customers || 0;
            document.getElementById('avg-customer-value').textContent = 
                new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(data.stats.avg_customer_value || 0);
            document.getElementById('total-points').textContent = data.stats.total_points_issued || 0;
            document.getElementById('sent-campaigns').textContent = data.campaignStats.sent_campaigns || 0;

            // Load recent activity
            this.renderRecentActivity(data.recentActivity || []);

            // Load top customers
            await this.loadTopCustomers();

        } catch (error) {
            console.error('Error loading dashboard:', error);
            this.showError('Error cargando dashboard');
        }
    }

    async loadCustomers() {
        try {
            const search = document.getElementById('customer-search')?.value || '';
            const offset = (this.currentPage - 1) * this.customersPerPage;

            let endpoint = `/customers?limit=${this.customersPerPage}&offset=${offset}`;
            if (search) endpoint += `&search=${encodeURIComponent(search)}`;

            const response = await this.apiCall(endpoint);
            const data = response.data;

            this.renderCustomersTable(data.customers || []);
            this.updatePagination(data.total || 0);

        } catch (error) {
            console.error('Error loading customers:', error);
            this.showError('Error cargando clientes');
        }
    }

    async loadLoyaltyData() {
        try {
            const response = await this.apiCall('/loyalty/stats');
            const data = response.data;

            // Update loyalty stats
            document.getElementById('customers-with-points').textContent = data.stats.customers_with_points || 0;
            document.getElementById('avg-points').textContent = Math.round(data.stats.avg_points_per_customer || 0);
            document.getElementById('vip-customers').textContent = 
                data.topCustomers?.filter(c => c.total_spent > 500000).length || 0;

            // Load customer select
            await this.loadCustomerSelect();

            // Load top customers by points
            this.renderLoyaltyTopCustomers(data.topCustomers || []);

        } catch (error) {
            console.error('Error loading loyalty data:', error);
            this.showError('Error cargando datos de lealtad');
        }
    }

    async loadCampaigns() {
        try {
            const status = document.getElementById('campaign-filter')?.value || 'all';
            let endpoint = '/campaigns';
            if (status !== 'all') endpoint += `?status=${status}`;

            const response = await this.apiCall(endpoint);
            const campaigns = response.data || [];

            this.renderCampaigns(campaigns);

        } catch (error) {
            console.error('Error loading campaigns:', error);
            this.showError('Error cargando campañas');
        }
    }

    async loadCustomerSelect() {
        try {
            const response = await this.apiCall('/customers?limit=1000');
            const customers = response.data.customers || [];

            const select = document.getElementById('customer-select');
            if (!select) return;

            select.innerHTML = '<option value="">Seleccionar cliente...</option>';
            customers.forEach(customer => {
                const option = document.createElement('option');
                option.value = customer.id;
                option.textContent = `${customer.name} (${customer.loyalty_points} pts)`;
                select.appendChild(option);
            });

        } catch (error) {
            console.error('Error loading customer select:', error);
        }
    }

    async loadTopCustomers() {
        try {
            const response = await this.apiCall('/loyalty/stats');
            const topCustomers = response.data.topCustomers || [];

            const container = document.getElementById('top-customers');
            if (topCustomers.length === 0) {
                container.innerHTML = '<p>No hay clientes registrados</p>';
                return;
            }

            const customersHtml = topCustomers.map(customer => `
                <div class="top-customer-item">
                    <div class="top-customer-info">
                        <div class="top-customer-name">${customer.name}</div>
                        <div class="top-customer-email">${customer.email || 'Sin email'}</div>
                    </div>
                    <div class="top-customer-stats">
                        <div class="top-customer-points">${customer.loyalty_points} pts</div>
                        <div class="top-customer-spent">${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(customer.total_spent || 0)}</div>
                    </div>
                </div>
            `).join('');

            container.innerHTML = customersHtml;

        } catch (error) {
            console.error('Error loading top customers:', error);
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
                <div class="activity-info">
                    <div class="activity-customer">${activity.customer_name}</div>
                    <div class="activity-details">Orden #${activity.order_number}</div>
                </div>
                <div>
                    <div class="activity-amount">${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(activity.total_amount)}</div>
                    <div class="activity-time">${this.formatDateTime(activity.created_at)}</div>
                </div>
            </div>
        `).join('');

        container.innerHTML = activitiesHtml;
    }

    renderCustomersTable(customers) {
        const tbody = document.querySelector('#customers-table tbody');
        
        if (customers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8">No se encontraron clientes</td></tr>';
            return;
        }

        const customersHtml = customers.map(customer => `
            <tr>
                <td>${customer.name}</td>
                <td>${customer.email || 'N/A'}</td>
                <td>${customer.phone || 'N/A'}</td>
                <td>${customer.loyalty_points || 0}</td>
                <td>${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(customer.total_spent || 0)}</td>
                <td>${customer.total_visits || 0}</td>
                <td><span class="status-badge status-${customer.status}">${this.getStatusText(customer.status)}</span></td>
                <td>
                    <button class="action-btn view" onclick="crmManager.viewCustomer('${customer.id}')">Ver</button>
                    <button class="action-btn edit" onclick="crmManager.editCustomer('${customer.id}')">Editar</button>
                    <button class="action-btn delete" onclick="crmManager.deleteCustomer('${customer.id}', '${customer.name}')">Eliminar</button>
                </td>
            </tr>
        `).join('');

        tbody.innerHTML = customersHtml;
    }

    renderLoyaltyTopCustomers(customers) {
        const container = document.getElementById('loyalty-top-customers');
        
        if (customers.length === 0) {
            container.innerHTML = '<p>No hay clientes con puntos</p>';
            return;
        }

        const customersHtml = customers.map((customer, index) => `
            <div class="top-customer-item">
                <div class="top-customer-info">
                    <div class="top-customer-name">#${index + 1} ${customer.name}</div>
                    <div class="top-customer-email">${customer.email || 'Sin email'} • ${customer.total_visits} visitas</div>
                </div>
                <div class="top-customer-stats">
                    <div class="top-customer-points">${customer.loyalty_points} pts</div>
                    <div class="top-customer-spent">${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(customer.total_spent || 0)}</div>
                </div>
            </div>
        `).join('');

        container.innerHTML = customersHtml;
    }

    renderCampaigns(campaigns) {
        const container = document.getElementById('campaigns-list');
        
        if (campaigns.length === 0) {
            container.innerHTML = '<p>No hay campañas disponibles</p>';
            return;
        }

        const campaignsHtml = campaigns.map(campaign => `
            <div class="campaign-item">
                <div class="campaign-header">
                    <div>
                        <span class="campaign-type ${campaign.campaign_type}">${campaign.campaign_type}</span>
                        <span class="campaign-status ${this.getCampaignStatus(campaign)}">${this.getCampaignStatusText(campaign)}</span>
                    </div>
                    <div>${campaign.discount_percent}% descuento</div>
                </div>
                <div class="campaign-customer">${campaign.customer_name}</div>
                <div class="campaign-message">${campaign.message}</div>
                <div class="campaign-details">
                    <span>📧 ${campaign.customer_email || 'Sin email'}</span>
                    <span>📞 ${campaign.customer_phone || 'Sin teléfono'}</span>
                    <span>📅 ${campaign.days_since_last_visit} días sin visitar</span>
                    <span>💰 ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(campaign.customer_total_spent || 0)} gastado</span>
                </div>
                ${!campaign.is_sent ? `
                    <div class="campaign-actions">
                        <button class="success-btn" onclick="crmManager.sendCampaign('${campaign.id}')">📧 Marcar como Enviada</button>
                    </div>
                ` : ''}
            </div>
        `).join('');

        container.innerHTML = campaignsHtml;
    }

    updatePagination(totalCustomers) {
        const totalPages = Math.ceil(totalCustomers / this.customersPerPage);
        document.getElementById('page-info').textContent = `Página ${this.currentPage} de ${totalPages}`;
        
        document.getElementById('prev-page').disabled = this.currentPage <= 1;
        document.getElementById('next-page').disabled = this.currentPage >= totalPages;
    }

    showCustomerModal(customer = null) {
        const modal = document.getElementById('customer-modal');
        const title = document.getElementById('modal-title');
        const form = document.getElementById('customer-form');

        this.currentCustomer = customer;

        if (customer) {
            title.textContent = 'Editar Cliente';
            document.getElementById('customer-name').value = customer.name;
            document.getElementById('customer-email').value = customer.email || '';
            document.getElementById('customer-phone').value = customer.phone || '';
            document.getElementById('customer-birth').value = customer.birth_date || '';
        } else {
            title.textContent = 'Nuevo Cliente';
            form.reset();
        }

        modal.classList.add('show');
    }

    hideCustomerModal() {
        document.getElementById('customer-modal').classList.remove('show');
        this.currentCustomer = null;
    }

    async saveCustomer() {
        try {
            const formData = {
                name: document.getElementById('customer-name').value,
                email: document.getElementById('customer-email').value || null,
                phone: document.getElementById('customer-phone').value || null,
                birth_date: document.getElementById('customer-birth').value || null
            };

            if (!formData.name) {
                this.showError('El nombre es requerido');
                return;
            }

            this.showLoading();

            let response;
            if (this.currentCustomer) {
                // Update existing customer
                response = await this.apiCall(`/customers/${this.currentCustomer.id}`, {
                    method: 'PUT',
                    body: JSON.stringify(formData)
                });
            } else {
                // Create new customer
                response = await this.apiCall('/customers', {
                    method: 'POST',
                    body: JSON.stringify(formData)
                });
            }

            this.hideLoading();
            this.hideCustomerModal();
            this.showSuccess(response.message);
            await this.loadCustomers();

        } catch (error) {
            this.hideLoading();
            console.error('Error saving customer:', error);
            this.showError('Error al guardar cliente');
        }
    }

    async viewCustomer(customerId) {
        try {
            this.showLoading();
            const response = await this.apiCall(`/customers/${customerId}`);
            const customer = response.data;

            // Show customer details modal
            const modal = document.getElementById('customer-details-modal');
            const title = document.getElementById('customer-details-title');
            const content = document.getElementById('customer-details-content');

            title.textContent = `${customer.name}`;

            const detailsHtml = `
                <div class="customer-details">
                    <h4>Información Personal</h4>
                    <p><strong>Email:</strong> ${customer.email || 'No registrado'}</p>
                    <p><strong>Teléfono:</strong> ${customer.phone || 'No registrado'}</p>
                    <p><strong>Fecha de nacimiento:</strong> ${customer.birth_date || 'No registrada'}</p>
                    <p><strong>Fecha de registro:</strong> ${this.formatDate(customer.created_at)}</p>
                    
                    <h4>Estadísticas</h4>
                    <p><strong>Puntos de lealtad:</strong> ${customer.loyalty_points || 0}</p>
                    <p><strong>Total gastado:</strong> ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(customer.actual_total_spent || 0)}</p>
                    <p><strong>Total de órdenes:</strong> ${customer.total_orders || 0}</p>
                    <p><strong>Valor promedio por orden:</strong> ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(customer.avg_order_value || 0)}</p>
                    <p><strong>Última orden:</strong> ${customer.last_order_date ? this.formatDate(customer.last_order_date) : 'Nunca'}</p>

                    <h4>Órdenes Recientes</h4>
                    <div class="recent-orders">
                        ${customer.recent_orders && customer.recent_orders.length > 0 ? 
                            customer.recent_orders.map(order => `
                                <div class="order-summary">
                                    <span>Orden #${order.order_number}</span>
                                    <span>${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(order.total_amount)}</span>
                                    <span>${this.formatDate(order.created_at)}</span>
                                </div>
                            `).join('')
                            : '<p>No hay órdenes registradas</p>'
                        }
                    </div>

                    <h4>Productos Favoritos</h4>
                    <div class="favorite-products">
                        ${customer.favorite_products && customer.favorite_products.length > 0 ? 
                            customer.favorite_products.map(product => `
                                <div class="product-summary">
                                    <span>${product.emoji} ${product.name}</span>
                                    <span>${product.times_ordered} veces</span>
                                    <span>${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(product.total_spent_on_product)}</span>
                                </div>
                            `).join('')
                            : '<p>No hay productos favoritos</p>'
                        }
                    </div>
                </div>
            `;

            content.innerHTML = detailsHtml;
            modal.classList.add('show');
            this.hideLoading();

        } catch (error) {
            this.hideLoading();
            console.error('Error viewing customer:', error);
            this.showError('Error al cargar detalles del cliente');
        }
    }

    async editCustomer(customerId) {
        try {
            this.showLoading();
            const response = await this.apiCall(`/customers/${customerId}`);
            const customer = response.data;
            this.hideLoading();
            
            this.showCustomerModal(customer);
        } catch (error) {
            this.hideLoading();
            console.error('Error loading customer for edit:', error);
            this.showError('Error al cargar cliente para edición');
        }
    }

    async deleteCustomer(customerId, customerName) {
        if (!confirm(`¿Estás seguro de que quieres eliminar al cliente ${customerName}?`)) {
            return;
        }

        try {
            this.showLoading();
            const response = await this.apiCall(`/customers/${customerId}`, {
                method: 'DELETE'
            });

            this.hideLoading();
            this.showSuccess(response.message);
            await this.loadCustomers();

        } catch (error) {
            this.hideLoading();
            console.error('Error deleting customer:', error);
            this.showError('Error al eliminar cliente');
        }
    }

    async managePoints(isAdding) {
        const customerId = document.getElementById('customer-select').value;
        const pointsInput = document.getElementById('points-input');
        const reasonInput = document.getElementById('points-reason');

        if (!customerId) {
            this.showError('Por favor selecciona un cliente');
            return;
        }

        const points = parseInt(pointsInput.value);
        if (!points || points <= 0) {
            this.showError('Por favor ingresa una cantidad válida de puntos');
            return;
        }

        try {
            this.showLoading();
            const response = await this.apiCall(`/customers/${customerId}/points`, {
                method: 'POST',
                body: JSON.stringify({
                    points: isAdding ? points : -points,
                    reason: reasonInput.value || null
                })
            });

            this.hideLoading();
            this.showSuccess(response.message);
            
            // Clear form
            pointsInput.value = '';
            reasonInput.value = '';
            
            // Reload data
            await this.loadLoyaltyData();
            await this.loadCustomerSelect();

        } catch (error) {
            this.hideLoading();
            console.error('Error managing points:', error);
            this.showError('Error al gestionar puntos');
        }
    }

    async generateCampaigns() {
        if (!confirm('¿Generar nuevas campañas de reactivación? Esto reemplazará las campañas no enviadas existentes.')) {
            return;
        }

        try {
            this.showLoading();
            const response = await this.apiCall('/campaigns/generate', {
                method: 'POST'
            });

            this.hideLoading();
            this.showSuccess(response.message);
            await this.loadCampaigns();

        } catch (error) {
            this.hideLoading();
            console.error('Error generating campaigns:', error);
            this.showError('Error al generar campañas');
        }
    }

    async sendCampaign(campaignId) {
        try {
            this.showLoading();
            const response = await this.apiCall(`/campaigns/${campaignId}/send`, {
                method: 'PUT'
            });

            this.hideLoading();
            this.showSuccess(response.message);
            await this.loadCampaigns();

        } catch (error) {
            this.hideLoading();
            console.error('Error sending campaign:', error);
            this.showError('Error al enviar campaña');
        }
    }

    searchCustomers() {
        this.currentPage = 1;
        this.loadCustomers();
    }

    getStatusText(status) {
        const statusTexts = {
            'active': 'Activo',
            'inactive': 'Inactivo',
            'lost': 'Perdido'
        };
        return statusTexts[status] || 'Desconocido';
    }

    getCampaignStatus(campaign) {
        if (campaign.is_redeemed) return 'redeemed';
        if (campaign.is_sent) return 'sent';
        return 'pending';
    }

    getCampaignStatusText(campaign) {
        if (campaign.is_redeemed) return 'Canjeada';
        if (campaign.is_sent) return 'Enviada';
        return 'Pendiente';
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('es-CO');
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
}

// Initialize CRM Manager when DOM is loaded
let crmManager;
document.addEventListener('DOMContentLoaded', () => {
    crmManager = new CRMManager();
});