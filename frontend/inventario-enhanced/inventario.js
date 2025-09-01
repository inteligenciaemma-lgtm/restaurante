// Inventario Avanzado JavaScript
class InventoryManager {
    constructor() {
        this.inventoryData = [];
        this.filteredData = [];
        this.selectedItems = new Set();
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.sortField = 'name';
        this.sortDirection = 'asc';
        this.stockChart = null;
        this.currentEditId = null;
        
        this.init();
    }

    async init() {
        console.log('🚀 Inicializando Inventario Avanzado...');
        
        this.updateModeIndicator();
        await this.loadInventoryData();
        this.setupEventListeners();
        
        console.log('✅ Inventario inicializado correctamente');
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
        // Búsqueda en tiempo real
        const searchInput = document.getElementById('searchInput');
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => this.filterTable(), 300);
        });

        // Click fuera del modal para cerrar
        document.getElementById('productModal').addEventListener('click', (e) => {
            if (e.target.id === 'productModal') {
                this.closeModal();
            }
        });

        document.getElementById('detailsModal').addEventListener('click', (e) => {
            if (e.target.id === 'detailsModal') {
                this.closeDetailsModal();
            }
        });
    }

    async loadInventoryData() {
        this.showLoading(true);
        
        try {
            const [inventoryData, alertsData] = await Promise.all([
                APIClient.get('/api/inventory/enhanced'),
                APIClient.get('/api/inventory/alerts')
            ]);

            this.inventoryData = inventoryData;
            this.filteredData = [...inventoryData];
            
            // Actualizar estadísticas
            this.updateStats();
            
            // Actualizar tabla
            this.updateTable();
            
            // Actualizar gráfico
            this.updateStockChart();
            
            // Actualizar alertas y predicciones
            this.updateAlerts(alertsData);
            this.updatePredictions();

            console.log(`✅ Cargados ${inventoryData.length} productos`);
            
        } catch (error) {
            console.error('❌ Error cargando inventario:', error);
            this.showError('Error al cargar el inventario');
        } finally {
            this.showLoading(false);
        }
    }

    updateStats() {
        const stats = this.calculateStats();
        
        // Animar valores
        this.animateValue('totalProducts', 0, stats.totalProducts);
        this.animateValue('criticalStock', 0, stats.criticalStock);
        this.animateValue('lowStock', 0, stats.lowStock);
        this.animateValue('totalValue', 0, stats.totalValue, true);
    }

    calculateStats() {
        const totalProducts = this.inventoryData.length;
        let criticalStock = 0;
        let lowStock = 0;
        let totalValue = 0;

        this.inventoryData.forEach(item => {
            // Contar stock crítico y bajo
            if (item.status === 'critical' || item.status === 'out') {
                criticalStock++;
            } else if (item.status === 'low') {
                lowStock++;
            }
            
            // Calcular valor total
            totalValue += (item.quantity * item.price);
        });

        return { totalProducts, criticalStock, lowStock, totalValue };
    }

    animateValue(elementId, start, end, isCurrency = false) {
        const element = document.getElementById(elementId);
        const duration = 1000;
        const increment = (end - start) / (duration / 16);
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

    filterTable() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;

        this.filteredData = this.inventoryData.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm) ||
                                item.category.toLowerCase().includes(searchTerm) ||
                                item.supplier.toLowerCase().includes(searchTerm);
            
            const matchesCategory = !categoryFilter || item.category === categoryFilter;
            const matchesStatus = !statusFilter || item.status === statusFilter;

            return matchesSearch && matchesCategory && matchesStatus;
        });

        this.currentPage = 1;
        this.updateTable();
        this.updatePagination();
    }

    sortTable() {
        const sortBy = document.getElementById('sortBy').value;
        this.sortField = sortBy;
        
        // Toggle direction if same field
        this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';

        this.filteredData.sort((a, b) => {
            let valueA = a[sortBy];
            let valueB = b[sortBy];

            // Special handling for different data types
            if (sortBy === 'quantity' || sortBy === 'price') {
                valueA = parseFloat(valueA);
                valueB = parseFloat(valueB);
            } else if (sortBy === 'lastUpdated') {
                valueA = new Date(valueA);
                valueB = new Date(valueB);
            } else if (sortBy === 'status') {
                const statusOrder = { 'critical': 0, 'out': 1, 'low': 2, 'ok': 3 };
                valueA = statusOrder[valueA];
                valueB = statusOrder[valueB];
            }

            if (this.sortDirection === 'asc') {
                return valueA > valueB ? 1 : -1;
            } else {
                return valueA < valueB ? 1 : -1;
            }
        });

        this.updateTable();
    }

    updateTable() {
        const tbody = document.getElementById('inventoryTableBody');
        tbody.innerHTML = '';

        // Calculate pagination
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const pageData = this.filteredData.slice(startIndex, endIndex);

        pageData.forEach(item => {
            const row = this.createTableRow(item);
            tbody.appendChild(row);
        });

        this.updateTableInfo();
        this.updatePagination();
    }

    createTableRow(item) {
        const row = document.createElement('tr');
        if (this.selectedItems.has(item.id)) {
            row.classList.add('selected');
        }

        const statusInfo = this.getStatusInfo(item.status);
        const predictionText = `${item.predictions.daysUntilEmpty} días`;
        const suggestedOrderText = `Pedir: ${item.predictions.suggestedOrder}`;

        row.innerHTML = `
            <td>
                <input type="checkbox" ${this.selectedItems.has(item.id) ? 'checked' : ''}
                       onchange="inventory.toggleSelection(${item.id})">
            </td>
            <td>
                <span class="product-name" onclick="inventory.showProductDetails(${item.id})">
                    ${item.name}
                </span>
            </td>
            <td style="color: #718096;">${item.category}</td>
            <td>
                <div class="stock-info">
                    <span class="stock-current" style="color: ${statusInfo.color};">
                        ${item.quantity}
                    </span>
                </div>
            </td>
            <td>
                <div class="stock-limits">
                    <small>Min: ${item.minStock}</small><br>
                    <small>Max: ${item.maxStock || 'N/A'}</small>
                </div>
            </td>
            <td style="font-weight: 600; color: #2d3748;">
                ${APIClient.formatCurrency(item.price)}
            </td>
            <td>
                <span class="status-badge status-${item.status}">
                    ${statusInfo.icon} ${statusInfo.text}
                </span>
            </td>
            <td>
                <div class="prediction-info">
                    <span class="days-until-empty">${predictionText}</span>
                    <small class="suggested-order">${suggestedOrderText}</small>
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-edit" onclick="inventory.editProduct(${item.id})" title="Editar">
                        ✏️
                    </button>
                    <button class="btn-action btn-details" onclick="inventory.showProductDetails(${item.id})" title="Detalles">
                        👁️
                    </button>
                    <button class="btn-action btn-delete" onclick="inventory.deleteProduct(${item.id})" title="Eliminar">
                        🗑️
                    </button>
                </div>
            </td>
        `;

        return row;
    }

    getStatusInfo(status) {
        const statusMap = {
            'ok': { text: 'Normal', color: '#10b981', icon: '✅' },
            'low': { text: 'Bajo', color: '#f59e0b', icon: '⚠️' },
            'critical': { text: 'Crítico', color: '#ef4444', icon: '🚨' },
            'out': { text: 'Sin Stock', color: '#6b7280', icon: '❌' }
        };
        return statusMap[status] || statusMap['ok'];
    }

    updateTableInfo() {
        const total = this.filteredData.length;
        const start = (this.currentPage - 1) * this.itemsPerPage + 1;
        const end = Math.min(start + this.itemsPerPage - 1, total);
        
        document.getElementById('tableInfo').textContent = 
            `Mostrando ${start}-${end} de ${total} productos`;
    }

    updatePagination() {
        const totalPages = Math.ceil(this.filteredData.length / this.itemsPerPage);
        const pagination = document.getElementById('pagination');
        pagination.innerHTML = '';

        // Previous button
        const prevBtn = document.createElement('button');
        prevBtn.textContent = '‹';
        prevBtn.disabled = this.currentPage === 1;
        prevBtn.onclick = () => this.goToPage(this.currentPage - 1);
        pagination.appendChild(prevBtn);

        // Page numbers
        for (let i = 1; i <= Math.min(totalPages, 5); i++) {
            const pageBtn = document.createElement('button');
            pageBtn.textContent = i;
            pageBtn.className = i === this.currentPage ? 'active' : '';
            pageBtn.onclick = () => this.goToPage(i);
            pagination.appendChild(pageBtn);
        }

        // Next button
        const nextBtn = document.createElement('button');
        nextBtn.textContent = '›';
        nextBtn.disabled = this.currentPage === totalPages;
        nextBtn.onclick = () => this.goToPage(this.currentPage + 1);
        pagination.appendChild(nextBtn);
    }

    goToPage(page) {
        this.currentPage = page;
        this.updateTable();
    }

    updateStockChart() {
        const ctx = document.getElementById('stockChart').getContext('2d');
        
        // Destroy existing chart
        if (this.stockChart) {
            this.stockChart.destroy();
        }

        // Calculate status counts
        const statusCounts = {
            'Normal': 0,
            'Stock Bajo': 0,
            'Crítico': 0,
            'Sin Stock': 0
        };

        this.inventoryData.forEach(item => {
            switch (item.status) {
                case 'ok': statusCounts['Normal']++; break;
                case 'low': statusCounts['Stock Bajo']++; break;
                case 'critical': statusCounts['Crítico']++; break;
                case 'out': statusCounts['Sin Stock']++; break;
            }
        });

        const data = Object.values(statusCounts);
        const labels = Object.keys(statusCounts);
        const colors = ['#10b981', '#f59e0b', '#ef4444', '#6b7280'];

        this.stockChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 0,
                    hoverBorderWidth: 2,
                    hoverBorderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            padding: 15,
                            font: { size: 11 }
                        }
                    }
                }
            }
        });
    }

    updateAlerts(alertsData) {
        const alertsList = document.getElementById('alertsList');
        alertsList.innerHTML = '';

        if (alertsData.length === 0) {
            alertsList.innerHTML = '<div class="alert-item">✅ No hay alertas activas</div>';
            return;
        }

        alertsData.forEach(alert => {
            const alertItem = document.createElement('div');
            alertItem.className = `alert-item ${alert.alert_type.includes('crítico') ? '' : 'warning'}`;
            
            alertItem.innerHTML = `
                <div class="alert-name">${alert.name}</div>
                <div class="alert-details">
                    Stock: ${alert.quantity} | Mínimo: ${alert.min_stock}
                </div>
            `;
            
            alertsList.appendChild(alertItem);
        });
    }

    updatePredictions() {
        const predictionsList = document.getElementById('predictionsList');
        predictionsList.innerHTML = '';

        // Filtrar productos con predicciones críticas (menos de 7 días)
        const criticalPredictions = this.inventoryData
            .filter(item => item.predictions.daysUntilEmpty < 7 && item.predictions.daysUntilEmpty > 0)
            .sort((a, b) => a.predictions.daysUntilEmpty - b.predictions.daysUntilEmpty)
            .slice(0, 5);

        if (criticalPredictions.length === 0) {
            predictionsList.innerHTML = '<div class="prediction-item">🎉 Sin predicciones críticas</div>';
            return;
        }

        criticalPredictions.forEach(item => {
            const predictionItem = document.createElement('div');
            predictionItem.className = 'prediction-item';
            
            predictionItem.innerHTML = `
                <div class="prediction-name">${item.name}</div>
                <div class="prediction-details">
                    Se agota en ${item.predictions.daysUntilEmpty} días
                    <br>Sugerencia: pedir ${item.predictions.suggestedOrder}
                </div>
            `;
            
            predictionsList.appendChild(predictionItem);
        });
    }

    // Selection methods
    toggleSelection(itemId) {
        if (this.selectedItems.has(itemId)) {
            this.selectedItems.delete(itemId);
        } else {
            this.selectedItems.add(itemId);
        }
        this.updateTable();
    }

    toggleSelectAll() {
        const checkbox = document.getElementById('selectAllCheckbox');
        if (checkbox.checked) {
            this.selectAll();
        } else {
            this.clearSelection();
        }
    }

    selectAll() {
        this.selectedItems.clear();
        this.filteredData.forEach(item => this.selectedItems.add(item.id));
        this.updateTable();
    }

    clearSelection() {
        this.selectedItems.clear();
        document.getElementById('selectAllCheckbox').checked = false;
        this.updateTable();
    }

    // Modal methods
    openAddModal() {
        document.getElementById('modalTitle').textContent = '➕ Agregar Producto';
        document.getElementById('productForm').reset();
        this.currentEditId = null;
        this.showModal('productModal');
    }

    editProduct(productId) {
        const product = this.inventoryData.find(p => p.id === productId);
        if (!product) return;

        document.getElementById('modalTitle').textContent = '✏️ Editar Producto';
        
        // Llenar formulario
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productQuantity').value = product.quantity;
        document.getElementById('productMinStock').value = product.minStock;
        document.getElementById('productMaxStock').value = product.maxStock || '';
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productCost').value = product.cost || '';
        document.getElementById('productSupplier').value = product.supplier || '';

        this.currentEditId = productId;
        this.showModal('productModal');
    }

    showProductDetails(productId) {
        const product = this.inventoryData.find(p => p.id === productId);
        if (!product) return;

        const detailsContainer = document.getElementById('productDetails');
        const statusInfo = this.getStatusInfo(product.status);
        
        detailsContainer.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; padding: 20px;">
                <div class="detail-card">
                    <h4>📋 Información General</h4>
                    <p><strong>Nombre:</strong> ${product.name}</p>
                    <p><strong>Categoría:</strong> ${product.category}</p>
                    <p><strong>Proveedor:</strong> ${product.supplier || 'No especificado'}</p>
                </div>
                
                <div class="detail-card">
                    <h4>📊 Stock & Precios</h4>
                    <p><strong>Cantidad Actual:</strong> <span style="color: ${statusInfo.color}; font-weight: bold;">${product.quantity}</span></p>
                    <p><strong>Stock Mínimo:</strong> ${product.minStock}</p>
                    <p><strong>Stock Máximo:</strong> ${product.maxStock || 'No definido'}</p>
                    <p><strong>Precio de Venta:</strong> ${APIClient.formatCurrency(product.price)}</p>
                    <p><strong>Costo:</strong> ${product.cost ? APIClient.formatCurrency(product.cost) : 'No especificado'}</p>
                </div>
                
                <div class="detail-card">
                    <h4>🔮 Predicciones IA</h4>
                    <p><strong>Se agota en:</strong> ${product.predictions.daysUntilEmpty} días</p>
                    <p><strong>Cantidad sugerida:</strong> ${product.predictions.suggestedOrder}</p>
                    <p><strong>Estado:</strong> <span class="status-badge status-${product.status}">${statusInfo.icon} ${statusInfo.text}</span></p>
                </div>
                
                <div class="detail-card">
                    <h4>📅 Información de Sistema</h4>
                    <p><strong>Última Actualización:</strong> ${APIClient.formatDate(product.lastUpdated)}</p>
                    <p><strong>ID del Producto:</strong> ${product.id}</p>
                </div>
            </div>
        `;

        this.showModal('detailsModal');
    }

    async saveProduct(event) {
        event.preventDefault();
        this.showLoading(true);

        try {
            const formData = {
                name: document.getElementById('productName').value,
                category: document.getElementById('productCategory').value,
                quantity: parseInt(document.getElementById('productQuantity').value),
                minStock: parseInt(document.getElementById('productMinStock').value),
                maxStock: parseInt(document.getElementById('productMaxStock').value) || null,
                price: parseFloat(document.getElementById('productPrice').value),
                cost: parseFloat(document.getElementById('productCost').value) || null,
                supplier: document.getElementById('productSupplier').value || null
            };

            if (this.currentEditId) {
                // Update existing product
                await APIClient.put(`/api/inventory/enhanced/${this.currentEditId}`, formData);
                console.log(`✅ Producto ${this.currentEditId} actualizado`);
            } else {
                // Create new product
                await APIClient.post('/api/inventory/enhanced', formData);
                console.log('✅ Producto creado exitosamente');
            }

            this.closeModal();
            await this.loadInventoryData(); // Recargar datos

        } catch (error) {
            console.error('❌ Error guardando producto:', error);
            this.showError('Error al guardar el producto');
        } finally {
            this.showLoading(false);
        }
    }

    async deleteProduct(productId) {
        const product = this.inventoryData.find(p => p.id === productId);
        if (!product) return;

        if (!confirm(`¿Estás seguro de eliminar "${product.name}"?`)) {
            return;
        }

        this.showLoading(true);

        try {
            await APIClient.delete(`/api/inventory/enhanced/${productId}`);
            console.log(`✅ Producto ${productId} eliminado`);
            await this.loadInventoryData(); // Recargar datos

        } catch (error) {
            console.error('❌ Error eliminando producto:', error);
            this.showError('Error al eliminar el producto');
        } finally {
            this.showLoading(false);
        }
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeModal() {
        document.getElementById('productModal').classList.remove('active');
        document.body.style.overflow = '';
    }

    closeDetailsModal() {
        document.getElementById('detailsModal').classList.remove('active');
        document.body.style.overflow = '';
    }

    // Utility methods
    showLoading(show) {
        document.getElementById('loadingOverlay').style.display = show ? 'flex' : 'none';
    }

    showError(message) {
        console.error(message);
        alert(message); // Temporal - implementar toast notifications
    }

    async refresh() {
        console.log('🔄 Actualizando inventario...');
        await this.loadInventoryData();
    }

    exportData() {
        const csvContent = this.generateCSV();
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `inventario-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        
        URL.revokeObjectURL(url);
        console.log('📊 Inventario exportado a CSV');
    }

    generateCSV() {
        const headers = ['Nombre', 'Categoría', 'Cantidad', 'Mín Stock', 'Máx Stock', 'Precio', 'Costo', 'Proveedor', 'Estado'];
        const rows = this.inventoryData.map(item => [
            item.name,
            item.category,
            item.quantity,
            item.minStock,
            item.maxStock || '',
            item.price,
            item.cost || '',
            item.supplier || '',
            this.getStatusInfo(item.status).text
        ]);

        return [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
    }

    // Navigation
    goToDashboard() {
        window.location.href = '../dashboard/dashboard.html';
    }
}

// CSS para detalles del producto (añadir al CSS)
const additionalCSS = `
.detail-card {
    background: #f8fafc;
    padding: 15px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
}

.detail-card h4 {
    color: #2d3748;
    margin-bottom: 10px;
    font-size: 1.1em;
}

.detail-card p {
    margin-bottom: 8px;
    color: #4a5568;
}
`;

// Añadir CSS adicional
const style = document.createElement('style');
style.textContent = additionalCSS;
document.head.appendChild(style);

// Instancia global
let inventory;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    inventory = new InventoryManager();
});

// Cleanup al salir de la página
window.addEventListener('beforeunload', () => {
    if (inventory && inventory.stockChart) {
        inventory.stockChart.destroy();
    }
});