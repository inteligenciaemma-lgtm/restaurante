// =====================================================
// GASTROPYME POS - JAVASCRIPT
// =====================================================

// Global state
let currentOrder = {
    items: [],
    subtotal: 0,
    tax: 0,
    total: 0,
    tableId: null
};

let menuData = {
    categories: [],
    products: []
};

let activeOrders = [];
let dailyStats = {};
let clientId = null; // This should be set based on current restaurant

// API Configuration
const API_BASE = '/api';

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

// Format currency
function formatCurrency(amount) {
    // Convert string to number if necessary
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Check if it's a valid number
    if (isNaN(numAmount)) {
        console.error('Invalid amount for formatting:', amount);
        return '$ 0';
    }
    
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0
    }).format(numAmount);
}

// Show toast notification
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">${icons[type]}</div>
        <div class="toast-message">${message}</div>
        <button class="toast-close" onclick="closeToast(this)">×</button>
    `;
    
    container.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            closeToast(toast.querySelector('.toast-close'));
        }
    }, 3000);
}

// Close toast
function closeToast(button) {
    const toast = button.closest('.toast');
    toast.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 300);
}

// API request wrapper
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || `HTTP error! status: ${response.status}`);
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// =====================================================
// INITIALIZATION
// =====================================================

// Initialize POS system
async function initializePOS() {
    // For demo purposes, use a hardcoded client ID
    // In production, this would come from authentication/session
    clientId = getClientIdFromURL() || '33333333-3333-3333-3333-333333333331';
    
    try {
        // Load initial data
        await Promise.all([
            loadMenu(),
            loadTables(),
            loadDailyStats(),
            loadActiveOrders()
        ]);
        
        // Set restaurant name
        document.getElementById('restaurant-name').textContent = 'Demo Restaurant';
        
        showToast('POS iniciado correctamente', 'success');
    } catch (error) {
        console.error('Error initializing POS:', error);
        showToast('Error al inicializar el POS: ' + error.message, 'error');
    }
}

// Get client ID from URL parameters
function getClientIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('client') || localStorage.getItem('pos_client_id') || '33333333-3333-3333-3333-333333333331'; // La Pergola Italiana por defecto
}

// =====================================================
// MENU MANAGEMENT
// =====================================================

// Load menu data
async function loadMenu() {
    try {
        const response = await apiRequest(`/pos/${clientId}/menu`);
        menuData = response.data;
        
        renderCategories();
        renderProducts();
    } catch (error) {
        console.error('Error loading menu:', error);
        const grid = document.getElementById('pos-products-grid');
        grid.innerHTML = '<div class="loading">Error al cargar el menú</div>';
        throw error;
    }
}

// Render categories
function renderCategories() {
    const container = document.getElementById('pos-categories');
    const allButton = container.querySelector('[data-category="all"]');
    
    // Clear existing categories except "Todos"
    const existingCategories = container.querySelectorAll('.pos-category:not([data-category="all"])');
    existingCategories.forEach(cat => cat.remove());
    
    // Add categories
    menuData.categories.forEach(category => {
        const button = document.createElement('button');
        button.className = 'pos-category';
        button.dataset.category = category.id;
        button.textContent = category.name;
        button.style.borderColor = category.color;
        
        button.addEventListener('click', () => {
            selectCategory(category.id);
        });
        
        container.appendChild(button);
    });
}

// Select category
function selectCategory(categoryId) {
    // Update active category
    document.querySelectorAll('.pos-category').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const selectedBtn = categoryId === 'all' 
        ? document.querySelector('[data-category="all"]')
        : document.querySelector(`[data-category="${categoryId}"]`);
    
    selectedBtn.classList.add('active');
    
    // Filter and render products
    renderProducts(categoryId);
}

// Render products
function renderProducts(categoryFilter = 'all') {
    const grid = document.getElementById('pos-products-grid');
    
    let filteredProducts = menuData.products;
    
    if (categoryFilter !== 'all') {
        filteredProducts = menuData.products.filter(product => 
            product.category_id === categoryFilter
        );
    }
    
    if (filteredProducts.length === 0) {
        grid.innerHTML = '<div class="loading">No hay productos disponibles</div>';
        return;
    }
    
    grid.innerHTML = filteredProducts.map(product => `
        <div class="pos-product-card ${!product.is_available ? 'unavailable' : ''}" 
             onclick="${product.is_available ? `addToOrder('${product.id}')` : ''}">
            <span class="product-emoji">${product.emoji || '🍽️'}</span>
            <div class="product-name">${product.name}</div>
            <div class="product-price">${formatCurrency(product.price)}</div>
            ${product.description ? `<div class="product-description">${product.description}</div>` : ''}
            ${!product.is_available ? '<div class="product-unavailable">No disponible</div>' : ''}
        </div>
    `).join('');
}

// Search products
function searchProducts(query) {
    const filtered = menuData.products.filter(product =>
        product.name.toLowerCase().includes(query.toLowerCase()) ||
        (product.description && product.description.toLowerCase().includes(query.toLowerCase()))
    );
    
    const grid = document.getElementById('pos-products-grid');
    
    if (filtered.length === 0) {
        grid.innerHTML = '<div class="loading">No se encontraron productos</div>';
        return;
    }
    
    grid.innerHTML = filtered.map(product => `
        <div class="pos-product-card ${!product.is_available ? 'unavailable' : ''}" 
             onclick="${product.is_available ? `addToOrder('${product.id}')` : ''}">
            <span class="product-emoji">${product.emoji || '🍽️'}</span>
            <div class="product-name">${product.name}</div>
            <div class="product-price">${formatCurrency(product.price)}</div>
        </div>
    `).join('');
}

// =====================================================
// ORDER MANAGEMENT
// =====================================================

// Add product to order
function addToOrder(productId) {
    const product = menuData.products.find(p => p.id === productId);
    if (!product) return;
    
    // Check if product is already in order
    const existingItem = currentOrder.items.find(item => item.productId === productId);
    
    if (existingItem) {
        existingItem.quantity++;
        existingItem.totalPrice = existingItem.unitPrice * existingItem.quantity;
    } else {
        currentOrder.items.push({
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity: 1,
            totalPrice: product.price,
            emoji: product.emoji || '🍽️'
        });
    }
    
    updateOrderSummary();
    renderOrderItems();
    
    // Enable process button if order has items
    document.getElementById('process-order-btn').disabled = currentOrder.items.length === 0;
}

// Remove item from order
function removeFromOrder(productId) {
    currentOrder.items = currentOrder.items.filter(item => item.productId !== productId);
    updateOrderSummary();
    renderOrderItems();
    
    document.getElementById('process-order-btn').disabled = currentOrder.items.length === 0;
}

// Update item quantity
function updateItemQuantity(productId, change) {
    const item = currentOrder.items.find(item => item.productId === productId);
    if (!item) return;
    
    item.quantity += change;
    
    if (item.quantity <= 0) {
        removeFromOrder(productId);
        return;
    }
    
    item.totalPrice = item.unitPrice * item.quantity;
    updateOrderSummary();
    renderOrderItems();
}

// Render order items
function renderOrderItems() {
    const container = document.getElementById('pos-order-items');
    
    if (currentOrder.items.length === 0) {
        container.innerHTML = `
            <div class="empty-order">
                <div class="empty-order-icon">🛒</div>
                <p>Agrega productos a la orden</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = currentOrder.items.map(item => `
        <div class="order-item">
            <span class="product-emoji">${item.emoji}</span>
            <div class="order-item-info">
                <div class="order-item-name">${item.name}</div>
                <div class="order-item-price">${formatCurrency(item.unitPrice)} x ${item.quantity}</div>
            </div>
            <div class="order-item-controls">
                <button class="quantity-btn" onclick="updateItemQuantity('${item.productId}', -1)">−</button>
                <span class="quantity-display">${item.quantity}</span>
                <button class="quantity-btn" onclick="updateItemQuantity('${item.productId}', 1)">+</button>
                <button class="remove-item-btn" onclick="removeFromOrder('${item.productId}')">×</button>
            </div>
        </div>
    `).join('');
}

// Update order summary
function updateOrderSummary() {
    currentOrder.subtotal = currentOrder.items.reduce((sum, item) => sum + item.totalPrice, 0);
    currentOrder.tax = currentOrder.subtotal * 0.19; // 19% IVA
    currentOrder.total = currentOrder.subtotal + currentOrder.tax;
    
    document.getElementById('order-subtotal').textContent = formatCurrency(currentOrder.subtotal);
    document.getElementById('order-tax').textContent = formatCurrency(currentOrder.tax);
    document.getElementById('order-total').textContent = formatCurrency(currentOrder.total);
}

// Clear order
function clearOrder() {
    if (currentOrder.items.length === 0) return;
    
    if (confirm('¿Estás seguro de que quieres limpiar la orden?')) {
        currentOrder = {
            items: [],
            subtotal: 0,
            tax: 0,
            total: 0,
            tableId: currentOrder.tableId
        };
        
        updateOrderSummary();
        renderOrderItems();
        document.getElementById('process-order-btn').disabled = true;
        
        showToast('Orden limpiada', 'info');
    }
}

// =====================================================
// TABLES MANAGEMENT
// =====================================================

// Load tables
async function loadTables() {
    try {
        const response = await apiRequest(`/pos/${clientId}/tables`);
        const tables = response.data;
        
        const select = document.getElementById('table-select');
        select.innerHTML = '<option value="">Seleccionar mesa...</option>';
        
        tables.forEach(table => {
            const option = document.createElement('option');
            option.value = table.id;
            option.textContent = `Mesa ${table.table_number} (${table.capacity} personas)`;
            option.disabled = table.status === 'occupied';
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading tables:', error);
        showToast('Error al cargar las mesas', 'error');
    }
}

// =====================================================
// PAYMENT PROCESSING
// =====================================================

// Process order payment
function processPayment() {
    if (currentOrder.items.length === 0) {
        showToast('No hay productos en la orden', 'warning');
        return;
    }
    
    // Set payment total
    document.getElementById('payment-total').textContent = formatCurrency(currentOrder.total);
    
    // Show payment modal
    document.getElementById('payment-modal').classList.add('active');
    
    // Focus on amount received input
    setTimeout(() => {
        const amountInput = document.getElementById('amount-received');
        amountInput.value = currentOrder.total;
        amountInput.focus();
        calculateChange();
    }, 100);
}

// Calculate change
function calculateChange() {
    const amountReceived = parseFloat(document.getElementById('amount-received').value) || 0;
    const tips = parseFloat(document.getElementById('tips-amount').value) || 0;
    const totalWithTips = currentOrder.total + tips;
    const change = amountReceived - totalWithTips;
    
    const changeDisplay = document.getElementById('change-display');
    const changeAmount = document.getElementById('change-amount');
    
    changeAmount.textContent = formatCurrency(Math.max(0, change));
    
    if (change < 0) {
        changeDisplay.style.background = '#fee2e2';
        changeAmount.style.color = '#dc2626';
    } else {
        changeDisplay.style.background = '#f0f9ff';
        changeAmount.style.color = '#0369a1';
    }
    
    // Enable/disable confirm button
    const confirmBtn = document.getElementById('confirm-payment-btn');
    confirmBtn.disabled = amountReceived < totalWithTips;
}

// Confirm payment
async function confirmPayment() {
    try {
        const paymentMethod = document.querySelector('.payment-option.active').dataset.method;
        const tips = parseFloat(document.getElementById('tips-amount').value) || 0;
        const tableId = document.getElementById('table-select').value || null;
        
        // Handle Wompi payment separately
        if (paymentMethod === 'wompi') {
            return await processWompiPayment(tableId, tips);
        }
        
        const amountPaid = parseFloat(document.getElementById('amount-received').value);
        
        // First create the order
        const orderData = {
            tableId: tableId,
            items: currentOrder.items.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                notes: null
            })),
            orderType: 'dine_in',
            paymentMethod: paymentMethod
        };
        
        const orderResponse = await apiRequest(`/pos/${clientId}/orders`, {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        // Then process payment
        const paymentData = {
            paymentMethod,
            amountPaid,
            tips
        };
        
        const paymentResponse = await apiRequest(`/pos/${clientId}/orders/${orderResponse.data.orderId}/payment`, {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
        
        // Success!
        showToast(`Orden ${orderResponse.data.orderNumber} procesada exitosamente`, 'success');
        
        // Close modal and reset order
        closePaymentModal();
        clearOrder();
        
        // Reload stats and tables
        loadDailyStats();
        loadTables();
        loadActiveOrders();
        
    } catch (error) {
        console.error('Error processing payment:', error);
        showToast('Error al procesar el pago: ' + error.message, 'error');
    }
}

// =====================================================
// ACTIVE ORDERS
// =====================================================

// Load active orders
async function loadActiveOrders() {
    try {
        const response = await apiRequest(`/pos/${clientId}/orders/active`);
        activeOrders = response.data;
        
        // Update orders count in UI if needed
        console.log(`${activeOrders.length} órdenes activas`);
    } catch (error) {
        console.error('Error loading active orders:', error);
    }
}

// Show active orders modal
function showActiveOrders() {
    const modal = document.getElementById('orders-modal');
    const grid = document.getElementById('active-orders-grid');
    
    modal.classList.add('active');
    
    if (activeOrders.length === 0) {
        grid.innerHTML = '<div class="loading">No hay órdenes activas</div>';
        return;
    }
    
    grid.innerHTML = activeOrders.map(order => `
        <div class="order-card">
            <div class="order-card-header">
                <span class="order-number">Orden #${order.order_number}</span>
                <span class="order-status ${order.status}">${getStatusText(order.status)}</span>
            </div>
            <div class="order-info">
                <span>${order.table_number ? `Mesa ${order.table_number}` : 'Para llevar'}</span>
                <span>${formatCurrency(order.total_amount)}</span>
                <span>${formatTime(order.created_at)}</span>
            </div>
        </div>
    `).join('');
}

// Get status text in Spanish
function getStatusText(status) {
    const statusMap = {
        'pending': 'Pendiente',
        'preparing': 'Preparando',
        'ready': 'Listo',
        'served': 'Servido',
        'paid': 'Pagado',
        'cancelled': 'Cancelado'
    };
    return statusMap[status] || status;
}

// Format time for display
function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-CO', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

// =====================================================
// DAILY STATS
// =====================================================

// Load daily stats
async function loadDailyStats() {
    try {
        const response = await apiRequest(`/pos/${clientId}/sales/today`);
        dailyStats = response.data;
        
        // Update UI
        document.getElementById('daily-sales').textContent = formatCurrency(dailyStats.total_sales);
        document.getElementById('daily-orders').textContent = dailyStats.total_orders;
        document.getElementById('average-ticket').textContent = formatCurrency(dailyStats.average_ticket);
        
    } catch (error) {
        console.error('Error loading daily stats:', error);
    }
}

// =====================================================
// MODAL FUNCTIONS
// =====================================================

function closeOrdersModal() {
    document.getElementById('orders-modal').classList.remove('active');
}

function closePaymentModal() {
    document.getElementById('payment-modal').classList.remove('active');
    
    // Reset form
    document.getElementById('amount-received').value = '';
    document.getElementById('tips-amount').value = '0';
    
    // Reset payment method
    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.classList.remove('active');
    });
    document.querySelector('[data-method="cash"]').classList.add('active');
    
    // Hide cash details
    document.getElementById('cash-details').style.display = 'block';
    
    // Hide wompi details
    const wompiDetails = document.getElementById('wompi-details');
    if (wompiDetails) wompiDetails.style.display = 'none';
}

// =====================================================
// WOMPI INTEGRATION
// =====================================================

async function processWompiPayment(tableId, tips) {
    try {
        // Get public key from server configuration
        const configResponse = await apiRequest(`/pos/${clientId}/wompi-config`);
        
        if (!configResponse.success || !configResponse.data.publicKey) {
            showToast('Error: Configuración de Wompi no disponible', 'error');
            return;
        }
        
        const publicKey = configResponse.data.publicKey;

        // First create the order
        const orderData = {
            tableId: tableId,
            items: currentOrder.items.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                notes: null
            })),
            orderType: 'dine_in',
            paymentMethod: 'wompi'
        };

        const orderResponse = await apiRequest(`/pos/${clientId}/orders`, {
            method: 'POST',
            body: JSON.stringify(orderData)
        });

        const totalAmount = Math.round(currentOrder.total + tips);

        // Generate unique reference
        const reference = `ORDER-${orderResponse.data.orderNumber}-${Date.now()}`;

        // Configure Wompi checkout
        const checkout = new WidgetCheckout({
            currency: 'COP',
            amountInCents: totalAmount * 100, // Wompi expects amount in cents
            reference: reference,
            publicKey: publicKey,
            redirectUrl: window.location.origin + '/pos.html', // Return to POS
            taxInCents: Math.round(totalAmount * 0.19 * 100), // 19% IVA
            // Customer info for production
            customerData: {
                email: 'pos@gastropyme.com',
                fullName: `Mesa ${document.getElementById('table-select').selectedOptions[0]?.text || 'Sin Mesa'}`,
                phoneNumber: '+573001234567'
            }
        });

        checkout.open((result) => {
            if (result.transaction && result.transaction.status === 'APPROVED') {
                // Payment successful - process in backend
                processWompiSuccess(orderResponse.data.orderId, result.transaction, totalAmount, tips);
            } else {
                // Payment failed or cancelled
                showToast('Pago cancelado o falló', 'error');
            }
        });

    } catch (error) {
        console.error('Error processing Wompi payment:', error);
        showToast('Error procesando el pago', 'error');
    }
}

async function processWompiSuccess(orderId, transaction, totalAmount, tips) {
    try {
        const paymentData = {
            paymentMethod: 'wompi',
            amountPaid: totalAmount,
            tips: tips,
            transactionId: transaction.id,
            wompiReference: transaction.reference
        };

        const paymentResponse = await apiRequest(`/pos/${clientId}/orders/${orderId}/payment`, {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });

        // Success!
        showToast(`Pago con Wompi procesado exitosamente!`, 'success');
        
        // Close modal and reset order
        closePaymentModal();
        clearOrder();
        
        // Reload stats and tables
        loadDailyStats();
        loadTables();
        loadActiveOrders();

    } catch (error) {
        console.error('Error confirming Wompi payment:', error);
        showToast('Error confirmando el pago', 'error');
    }
}

// =====================================================
// EVENT LISTENERS
// =====================================================

document.addEventListener('DOMContentLoaded', function() {
    // Initialize POS
    initializePOS();
    
    // Menu search
    document.getElementById('menu-search').addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query) {
            searchProducts(query);
        } else {
            renderProducts();
        }
    });
    
    // Table selection
    document.getElementById('table-select').addEventListener('change', (e) => {
        currentOrder.tableId = e.target.value;
    });
    
    // Order actions
    document.getElementById('clear-order-btn').addEventListener('click', clearOrder);
    document.getElementById('process-order-btn').addEventListener('click', processPayment);
    
    // Header buttons
    document.getElementById('view-orders-btn').addEventListener('click', () => {
        loadActiveOrders().then(() => showActiveOrders());
    });
    
    // Payment modal - method selection
    document.querySelectorAll('.payment-option').forEach(option => {
        option.addEventListener('click', () => {
            document.querySelectorAll('.payment-option').forEach(opt => {
                opt.classList.remove('active');
            });
            option.classList.add('active');
            
            // Show/hide payment method details
            const cashDetails = document.getElementById('cash-details');
            const wompiDetails = document.getElementById('wompi-details');
            
            if (option.dataset.method === 'cash') {
                cashDetails.style.display = 'block';
                wompiDetails.style.display = 'none';
            } else if (option.dataset.method === 'wompi') {
                cashDetails.style.display = 'none';
                wompiDetails.style.display = 'block';
            } else {
                cashDetails.style.display = 'none';
                wompiDetails.style.display = 'none';
            }
        });
    });
    
    // Payment amount calculation
    document.getElementById('amount-received').addEventListener('input', calculateChange);
    document.getElementById('tips-amount').addEventListener('input', calculateChange);
    
    // Confirm payment
    document.getElementById('confirm-payment-btn').addEventListener('click', confirmPayment);
    
    // Modal overlays
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                e.target.closest('.modal').classList.remove('active');
            }
        });
    });
    
    // ESC key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                modal.classList.remove('active');
            });
        }
    });
    
    // Auto-refresh data every 30 seconds
    setInterval(() => {
        loadDailyStats();
        loadActiveOrders();
    }, 30000);
});

// =====================================================
// GLOBAL FUNCTIONS (for HTML onclick events)
// =====================================================

window.addToOrder = addToOrder;
window.removeFromOrder = removeFromOrder;
window.updateItemQuantity = updateItemQuantity;
window.closeOrdersModal = closeOrdersModal;
window.closePaymentModal = closePaymentModal;
window.closeToast = closeToast;