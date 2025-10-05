// =====================================================
// INVENTARIO PROFESIONAL - JAVASCRIPT COMPLETO  
// =====================================================

class ProfessionalInventorySystem {
    constructor() {
        this.clientId = '33333333-3333-3333-3333-333333333331';
        this.currentTab = 'dashboard';
        this.currentView = 'grid';
        this.charts = {};
        
        // Data containers
        this.dashboardData = null;
        this.products = [];
        this.suppliers = [];
        this.recipes = [];
        this.movements = [];
        this.alerts = [];
        
        // Filters
        this.filters = {
            products: { search: '', category: '', stock: '' },
            suppliers: { search: '' },
            recipes: { search: '' },
            movements: { startDate: '', endDate: '', type: '' },
            alerts: { priority: '' }
        };
        
        this.init();
    }
    
    async init() {
        await this.showLoading();
        this.setupEventListeners();
        await this.loadAllData();
        this.renderCurrentTab();
        await this.hideLoading();
        
        // Auto-refresh every 2 minutes
        setInterval(() => {
            this.refreshData();
        }, 120000);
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
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                this.showProductModal();
            }
        });
        
        // Set default dates
        const today = new Date().toISOString().split('T')[0];
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            .toISOString().split('T')[0];
        
        const startDateInput = document.getElementById('start-date');
        const endDateInput = document.getElementById('end-date');
        
        if (startDateInput) startDateInput.value = thirtyDaysAgo;
        if (endDateInput) endDateInput.value = today;
    }
    
    async loadAllData() {
        try {
            console.log('📦 Loading all inventory data...');
            
            // Load all data in parallel
            const promises = [
                this.loadDashboardData(),
                this.loadProducts(),
                this.loadSuppliers(),
                this.loadRecipes(),
                this.loadMovements(),
                this.loadAlerts()
            ];
            
            await Promise.all(promises);
            
            console.log('✅ All inventory data loaded successfully');
            
        } catch (error) {
            console.error('❌ Error loading inventory data:', error);
            this.showToast('Error al cargar datos - usando datos de ejemplo', 'warning');
            this.loadMockData();
        }
    }
    
    async loadDashboardData() {
        try {
            const response = await fetch(`/api/inventory/${this.clientId}/dashboard`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.dashboardData = result.data;
                    console.log('✅ Dashboard data loaded');
                    this.updateDashboardStats();
                }
            }
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }
    
    async loadProducts() {
        try {
            const response = await fetch(`/api/inventory/${this.clientId}/products`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.products = result.data || [];
                    console.log('✅ Products loaded:', this.products.length);
                }
            }
        } catch (error) {
            console.error('Error loading products:', error);
        }
    }
    
    async loadSuppliers() {
        try {
            const response = await fetch(`/api/inventory/${this.clientId}/suppliers`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.suppliers = result.data || [];
                    console.log('✅ Suppliers loaded:', this.suppliers.length);
                }
            }
        } catch (error) {
            console.error('Error loading suppliers:', error);
        }
    }
    
    async loadRecipes() {
        try {
            const response = await fetch(`/api/inventory/${this.clientId}/recipes`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.recipes = result.data || [];
                    console.log('✅ Recipes loaded:', this.recipes.length);
                }
            }
        } catch (error) {
            console.error('Error loading recipes:', error);
        }
    }
    
    async loadMovements() {
        try {
            const response = await fetch(`/api/inventory/${this.clientId}/movements`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.movements = result.data || [];
                    console.log('✅ Movements loaded:', this.movements.length);
                }
            }
        } catch (error) {
            console.error('Error loading movements:', error);
        }
    }
    
    async loadAlerts() {
        try {
            const response = await fetch(`/api/inventory/${this.clientId}/alerts`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.alerts = result.data || [];
                    console.log('✅ Alerts loaded:', this.alerts.length);
                }
            }
        } catch (error) {
            console.error('Error loading alerts:', error);
        }
    }
    
    loadMockData() {
        // Fallback mock data based on API structure
        this.dashboardData = {
            stats: {
                total_ingredients: "35",
                low_stock_count: "3", 
                total_inventory_value: "2500000.00"
            },
            low_stock_items: [
                { name: "Salsa de tomate", current_stock: "1.2", minimum_stock: "4.0", unit: "kg" },
                { name: "Levadura", current_stock: "150", minimum_stock: "500", unit: "gr" },
                { name: "Pan hamburguesa", current_stock: "8", minimum_stock: "20", unit: "unidad" }
            ],
            recent_movements: [
                { movement_type: "purchase", quantity: "10.0", ingredient_name: "Tomate", unit: "kg", created_at: "2025-09-01T10:00:00.000Z" },
                { movement_type: "usage", quantity: "-2.5", ingredient_name: "Pollo", unit: "kg", created_at: "2025-09-01T09:30:00.000Z" }
            ],
            top_suppliers: [
                { supplier: "Mercado Central", ingredient_count: "6", supplier_value: "350000.00" },
                { supplier: "Frigorífico San Martín", ingredient_count: "4", supplier_value: "280000.00" }
            ]
        };
        
        this.products = [];
        this.suppliers = [];
        this.recipes = [];
        this.movements = [];
        this.alerts = [];
    }
    
    updateDashboardStats() {
        if (!this.dashboardData) return;
        
        const stats = this.dashboardData.stats;
        
        // Update main stats
        document.getElementById('total-value').textContent = 
            this.formatCurrency(parseFloat(stats.total_inventory_value));
        document.getElementById('total-products').textContent = stats.total_ingredients;
        document.getElementById('low-stock-count').textContent = stats.low_stock_count;
        document.getElementById('turnover-rate').textContent = '75%'; // Mock data
        
        // Update details
        document.getElementById('products-active').textContent = 
            `${stats.total_ingredients} activos`;
        document.getElementById('alerts-critical').textContent = 
            `${stats.low_stock_count} críticos`;
        
        // Update status indicator
        const lowStockCount = parseInt(stats.low_stock_count);
        const statusIndicator = document.getElementById('status-indicator');
        const statusText = document.getElementById('inventory-status-text');
        
        if (lowStockCount === 0) {
            statusIndicator.className = 'status-indicator';
            statusText.textContent = 'Todo en orden';
        } else if (lowStockCount <= 3) {
            statusIndicator.className = 'status-indicator warning';
            statusText.textContent = 'Algunos productos bajos';
        } else {
            statusIndicator.className = 'status-indicator critical';
            statusText.textContent = 'Múltiples alertas';
        }
        
        // Update trends (mock data)
        document.getElementById('value-trend').textContent = '+8.5%';
    }
    
    renderCurrentTab() {
        switch (this.currentTab) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'products':
                this.renderProducts();
                break;
            case 'suppliers':
                this.renderSuppliers();
                break;
            case 'recipes':
                this.renderRecipes();
                break;
            case 'movements':
                this.renderMovements();
                break;
            case 'alerts':
                this.renderAlerts();
                break;
        }
    }
    
    renderDashboard() {
        if (!this.dashboardData) return;
        
        // Render top suppliers
        this.renderTopSuppliers();
        
        // Render alerts
        this.renderDashboardAlerts();
        
        // Render recent movements
        this.renderRecentMovements();
        
        // Setup charts
        this.setupStockChart();
    }
    
    renderTopSuppliers() {
        const container = document.getElementById('top-suppliers-list');
        if (!container || !this.dashboardData.top_suppliers) return;
        
        container.innerHTML = this.dashboardData.top_suppliers.slice(0, 5).map(supplier => `
            <div class="supplier-item">
                <div class="supplier-info">
                    <div class="supplier-name">${supplier.supplier}</div>
                    <div class="supplier-info">${supplier.ingredient_count} productos</div>
                </div>
                <div class="supplier-value">${this.formatCurrency(parseFloat(supplier.supplier_value))}</div>
            </div>
        `).join('');
    }
    
    renderDashboardAlerts() {
        const container = document.getElementById('alerts-list');
        const alertCount = document.getElementById('alert-count');
        
        if (!container || !this.dashboardData.low_stock_items) return;
        
        const lowStockItems = this.dashboardData.low_stock_items;
        alertCount.textContent = `${lowStockItems.length} alertas`;
        
        container.innerHTML = lowStockItems.map(item => `
            <div class="alert-item">
                <div class="alert-info">
                    <div class="alert-title">${item.name}</div>
                    <div class="alert-info">Stock: ${item.current_stock}${item.unit} (mín: ${item.minimum_stock}${item.unit})</div>
                </div>
                <div class="alert-priority high">BAJO</div>
            </div>
        `).join('');
    }
    
    renderRecentMovements() {
        const container = document.getElementById('recent-movements-list');
        if (!container || !this.dashboardData.recent_movements) return;
        
        container.innerHTML = this.dashboardData.recent_movements.slice(0, 5).map(movement => `
            <div class="movement-item">
                <div class="movement-info">
                    <div class="movement-product">${movement.ingredient_name}</div>
                    <div class="movement-info">${this.formatMovementType(movement.movement_type)} - ${new Date(movement.created_at).toLocaleDateString()}</div>
                </div>
                <div class="movement-amount ${parseFloat(movement.quantity) < 0 ? 'negative' : 'positive'}">
                    ${movement.quantity}${movement.unit}
                </div>
            </div>
        `).join('');
    }
    
    setupStockChart() {
        const ctx = document.getElementById('stock-chart');
        if (!ctx) return;
        
        if (this.charts.stock) {
            this.charts.stock.destroy();
        }
        
        // Mock data for stock evolution
        const days = 30;
        const labels = [];
        const data = [];
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }));
            data.push(2400000 + Math.random() * 400000); // Mock inventory value
        }
        
        this.charts.stock = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Valor Inventario',
                    data: data,
                    borderColor: '#059669',
                    backgroundColor: 'rgba(5, 150, 105, 0.1)',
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
                        beginAtZero: false,
                        ticks: {
                            callback: function(value) {
                                return '$' + (value / 1000000).toFixed(1) + 'M';
                            }
                        }
                    }
                }
            }
        });
    }
    
    renderProducts() {
        const container = document.getElementById('products-container');
        if (!container) return;
        
        // Apply current view
        container.className = `products-container ${this.currentView}-view`;
        
        // Filter products
        const filteredProducts = this.filterProductsList();
        
        if (filteredProducts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📦</div>
                    <p>No hay productos que mostrar</p>
                    <button class="btn btn-primary" onclick="inventario.showProductModal()">
                        + Agregar Primer Producto
                    </button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = filteredProducts.map(product => this.renderProductCard(product)).join('');
    }
    
    renderProductCard(product) {
        const stockLevel = this.getStockLevel(product.current_stock, product.minimum_stock);
        
        return `
            <div class="product-card">
                <div class="product-header">
                    <div class="product-name">${product.name || 'Producto sin nombre'}</div>
                    <div class="stock-status ${stockLevel}">${stockLevel.toUpperCase()}</div>
                </div>
                <div class="product-content">
                    <div class="product-stats">
                        <div class="product-stat">
                            <div class="stat-value">${product.current_stock || 0}</div>
                            <div class="stat-label">Stock Actual</div>
                        </div>
                        <div class="product-stat">
                            <div class="stat-value">${product.minimum_stock || 0}</div>
                            <div class="stat-label">Mínimo</div>
                        </div>
                        <div class="product-stat">
                            <div class="stat-value">${this.formatCurrency(product.cost || 0)}</div>
                            <div class="stat-label">Costo</div>
                        </div>
                        <div class="product-stat">
                            <div class="stat-value">${product.unit || 'ud'}</div>
                            <div class="stat-label">Unidad</div>
                        </div>
                    </div>
                    <div class="product-actions">
                        <button class="btn btn-sm btn-outline" onclick="inventario.editProduct('${product.id}')">
                            ✏️ Editar
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="inventario.addStock('${product.id}')">
                            + Stock
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    getStockLevel(current, minimum) {
        const currentStock = parseFloat(current) || 0;
        const minStock = parseFloat(minimum) || 0;
        
        if (currentStock <= minStock) return 'low';
        if (currentStock <= minStock * 1.5) return 'normal';
        return 'high';
    }
    
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
        
        this.currentTab = tabName;
        this.renderCurrentTab();
    }
    
    changeView(viewType) {
        this.currentView = viewType;
        
        // Update view buttons
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-view="${viewType}"]`).classList.add('active');
        
        this.renderProducts();
    }
    
    filterProductsList() {
        let filtered = [...this.products];
        
        // Search filter
        if (this.filters.products.search) {
            const search = this.filters.products.search.toLowerCase();
            filtered = filtered.filter(product => 
                (product.name || '').toLowerCase().includes(search) ||
                (product.description || '').toLowerCase().includes(search)
            );
        }
        
        // Stock filter
        if (this.filters.products.stock) {
            filtered = filtered.filter(product => {
                const level = this.getStockLevel(product.current_stock, product.minimum_stock);
                return level === this.filters.products.stock;
            });
        }
        
        return filtered;
    }
    
    filterProducts() {
        this.filters.products.search = document.getElementById('products-search').value;
        this.filters.products.stock = document.getElementById('stock-filter').value;
        this.renderProducts();
    }
    
    showProductModal(productId = null) {
        const modal = document.getElementById('product-modal');
        const title = document.getElementById('product-modal-title');
        const submitBtn = document.getElementById('product-submit-btn');
        const form = document.getElementById('product-form');
        
        if (productId) {
            title.textContent = '✏️ Editar Producto';
            submitBtn.innerHTML = '💾 Actualizar Producto';
            // Load product data
            const product = this.products.find(p => p.id === productId);
            if (product) {
                document.getElementById('product-name').value = product.name || '';
                document.getElementById('product-stock').value = product.current_stock || '';
                document.getElementById('product-min-stock').value = product.minimum_stock || '';
                document.getElementById('product-cost').value = product.cost || '';
                document.getElementById('product-unit').value = product.unit || '';
                document.getElementById('product-description').value = product.description || '';
            }
        } else {
            title.textContent = '📦 Nuevo Producto';
            submitBtn.innerHTML = '💾 Crear Producto';
            form.reset();
        }
        
        modal.classList.add('show');
    }
    
    async handleProductSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.target);
        
        const productData = {
            name: formData.get('name'),
            current_stock: parseFloat(formData.get('current_stock')) || 0,
            minimum_stock: parseFloat(formData.get('minimum_stock')) || 0,
            cost: parseFloat(formData.get('cost')) || 0,
            unit: formData.get('unit'),
            description: formData.get('description'),
            supplier_id: formData.get('supplier_id') || null
        };
        
        try {
            const isEditing = event.target.dataset.editing;
            const method = isEditing ? 'PUT' : 'POST';
            const url = isEditing ? 
                `/api/inventory/${this.clientId}/products/${isEditing}` :
                `/api/inventory/${this.clientId}/products`;
            
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(productData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.closeModal('product-modal');
                await this.refreshData();
                this.showToast(
                    isEditing ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente',
                    'success'
                );
            } else {
                this.showToast(result.message || 'Error al procesar producto', 'error');
            }
        } catch (error) {
            console.error('Error processing product:', error);
            this.showToast('Error de conexión al procesar producto', 'error');
        }
    }
    
    async refreshData() {
        await this.showLoading();
        await this.loadAllData();
        this.renderCurrentTab();
        await this.hideLoading();
        this.showToast('Datos actualizados exitosamente', 'success');
    }
    
    async exportInventory() {
        try {
            this.showToast('Preparando exportación...', 'info');
            
            const exportData = {
                generatedAt: new Date().toISOString(),
                stats: this.dashboardData?.stats,
                products: this.products,
                suppliers: this.suppliers,
                recipes: this.recipes,
                recentMovements: this.movements.slice(0, 50)
            };
            
            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `inventario-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('Inventario exportado exitosamente', 'success');
            
        } catch (error) {
            console.error('Error exporting inventory:', error);
            this.showToast('Error al exportar inventario', 'error');
        }
    }
    
    // Utility functions
    formatCurrency(amount) {
        return new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'EUR'
        }).format(amount);
    }
    
    formatMovementType(type) {
        const types = {
            'purchase': 'Compra',
            'usage': 'Uso',
            'waste': 'Merma',
            'adjustment': 'Ajuste'
        };
        return types[type] || type;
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
    
    // Placeholder methods for other tabs
    renderSuppliers() {
        const container = document.getElementById('suppliers-grid');
        if (container) {
            container.innerHTML = '<div class="empty-state"><p>Funcionalidad de proveedores próximamente...</p></div>';
        }
    }
    
    renderRecipes() {
        const container = document.getElementById('recipes-grid');
        if (container) {
            container.innerHTML = '<div class="empty-state"><p>Funcionalidad de recetas próximamente...</p></div>';
        }
    }
    
    renderMovements() {
        const container = document.getElementById('movements-table-body');
        if (container) {
            container.innerHTML = '<tr><td colspan="7">Funcionalidad de movimientos próximamente...</td></tr>';
        }
    }
    
    renderAlerts() {
        const container = document.getElementById('alerts-grid');
        if (container) {
            container.innerHTML = '<div class="empty-state"><p>Funcionalidad de alertas próximamente...</p></div>';
        }
    }
}

// Global object for easy access
const inventario = {
    init: function() {
        window.inventorySystem = new ProfessionalInventorySystem();
    },
    
    // Delegate methods
    switchTab: (tab) => window.inventorySystem?.switchTab(tab),
    changeView: (view) => window.inventorySystem?.changeView(view),
    filterProducts: () => window.inventorySystem?.filterProducts(),
    showProductModal: (id) => window.inventorySystem?.showProductModal(id),
    handleProductSubmit: (event) => window.inventorySystem?.handleProductSubmit(event),
    refreshData: () => window.inventorySystem?.refreshData(),
    exportInventory: () => window.inventorySystem?.exportInventory(),
    closeModal: (modalId) => window.inventorySystem?.closeModal(modalId),
    
    // Additional methods
    editProduct: (id) => window.inventorySystem?.showProductModal(id),
    addStock: (id) => console.log('Add stock for product:', id),
    viewAllSuppliers: () => window.inventorySystem?.switchTab('suppliers'),
    viewAllMovements: () => window.inventorySystem?.switchTab('movements')
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing Professional Inventory System...');
    inventario.init();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ProfessionalInventorySystem;
}