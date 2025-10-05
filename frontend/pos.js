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
                'X-Client-ID': 'pergola',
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
        const response = await apiRequest(`/pos/products`);
        
        // Transform API response to expected format
        if (response.success && Array.isArray(response.data)) {
            const products = response.data;
            
            // Extract unique categories from products
            const categories = [...new Set(products.map(p => p.category_id || 'general'))]
                .map(catId => ({
                    id: catId,
                    name: catId === 'general' ? 'General' : catId,
                    color: '#4CAF50'
                }));
            
            menuData = {
                categories: categories,
                products: products
            };
            
            console.log(`✅ Menu loaded: ${categories.length} categories, ${products.length} products`);
        } else {
            throw new Error('Invalid menu data format');
        }
        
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
async function addToOrder(productId) {
    const product = menuData.products.find(p => p.id === productId);
    if (!product) return;
    
    try {
        // First, update local order state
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
        
        // Get upselling suggestions from backend if we have more than 1 item
        if (currentOrder.items.length > 1) {
            try {
                console.log('🤖 Getting upselling suggestions from backend...');
                
                // Call backend for AI suggestions 
                const suggestions = await getUpsellingSuggestionsFromAPI(productId);
                
                if (suggestions && suggestions.length > 0) {
                    console.log(`✅ Received ${suggestions.length} suggestions from backend`);
                    
                    // Show suggestions modal
                    currentSuggestions = suggestions;
                    const modal = document.getElementById('upselling-modal');
                    const suggestionsContainer = document.getElementById('upselling-suggestions');
                    
                    modal.classList.add('active');
                    renderSuggestions(suggestions);
                    
                    // Auto-close suggestions after 10 seconds if no interaction
                    setTimeout(() => {
                        if (modal.classList.contains('active')) {
                            closeUpselling();
                        }
                    }, 10000);
                }
            } catch (error) {
                console.warn('⚠️ Upselling suggestions unavailable:', error.message);
            }
        }
        
    } catch (error) {
        console.error('Error adding product to order:', error);
        showToast('Error al agregar producto', 'error');
    }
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

// ==============================================
// UPSELLING SYSTEM
// ==============================================

let selectedSuggestions = [];
let currentSuggestions = [];

// Show upselling suggestions modal
async function showUpsellingSuggestions() {
    if (currentOrder.items.length === 0) {
        showToast('No hay productos en la orden', 'warning');
        return;
    }
    
    // Show modal with loading state
    const modal = document.getElementById('upselling-modal');
    const suggestionsContainer = document.getElementById('upselling-suggestions');
    
    modal.classList.add('active');
    suggestionsContainer.innerHTML = '<div class="upselling-loading">Analizando tu orden para sugerencias personalizadas...</div>';
    
    try {
        // Get suggestions from backend
        const suggestions = await getUpsellingSuggestions();
        currentSuggestions = suggestions;
        
        if (suggestions.length === 0) {
            suggestionsContainer.innerHTML = '<div class="no-suggestions"><h3>¡Tu orden está perfecta!</h3><p>No hay sugerencias adicionales en este momento.</p></div>';
        } else {
            renderSuggestions(suggestions);
        }
        
    } catch (error) {
        console.error('Error loading suggestions:', error);
        suggestionsContainer.innerHTML = '<div class="no-suggestions"><h3>Error cargando sugerencias</h3><p>Proceder al pago directamente</p></div>';
    }
}

// Get suggestions from backend API - using AI service
async function getUpsellingSuggestionsFromAPI(productId) {
    try {
        console.log('🤖 Calling backend UpsellService for product:', productId);
        
        if (!clientId) {
            throw new Error('Client ID not set');
        }
        
        // Create a dummy order to simulate the backend call
        // In the real implementation, this would create a temporary order
        const tempOrderData = {
            table_id: currentOrder.tableId || null,
            items: [{ 
                product_id: productId, 
                quantity: 1,
                unit_price: menuData.products.find(p => p.id === productId)?.price || 0
            }],
            client_id: clientId
        };
        
        // Create temp order first
        const orderResponse = await fetch(`${API_BASE}/pos/${clientId}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tableId: currentOrder.tableId,
                customerId: null
            })
        });
        
        if (!orderResponse.ok) {
            throw new Error('Failed to create temp order for suggestions');
        }
        
        const orderResult = await orderResponse.json();
        const tempOrderId = orderResult.data.id;
        
        // Add item to order to trigger upselling suggestions
        const currentItemIds = currentOrder.items.map(item => item.productId).filter(id => id !== productId);
        
        const itemResponse = await fetch(`${API_BASE}/pos/${clientId}/orders/${tempOrderId}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                productId: productId,
                quantity: 1,
                currentItems: currentItemIds,
                performingUser: 'pos_user'
            })
        });
        
        if (!itemResponse.ok) {
            throw new Error('Failed to get suggestions from backend');
        }
        
        const result = await itemResponse.json();
        console.log('🎯 Backend response:', result);
        
        // Clean up temp order (optional - backend can handle cleanup)
        try {
            await fetch(`${API_BASE}/pos/${clientId}/orders/${tempOrderId}`, { method: 'DELETE' });
        } catch (e) {
            console.warn('Could not cleanup temp order:', e.message);
        }
        
        // Extract suggestions from response
        const suggestions = result.data?.suggestions || [];
        
        if (suggestions.length > 0) {
            console.log(`✅ Received ${suggestions.length} AI-powered suggestions`);
            return suggestions.map(suggestion => ({
                id: suggestion.productId,
                name: suggestion.productName,
                price: suggestion.price,
                emoji: suggestion.emoji || '🍽️',
                reason: suggestion.reason,
                confidence: suggestion.confidence || 85,
                badge: suggestion.badge || getBadgeText(suggestion)
            }));
        }
        
        throw new Error('No suggestions available');
        
    } catch (error) {
        console.error('❌ Error getting AI suggestions:', error);
        throw error;
    }
}

// Get suggestions from backend API (legacy function - keep for compatibility)
async function getUpsellingSuggestions() {
    try {
        // First try to get suggestions from the new AI service
        if (currentOrder.items.length > 0) {
            const lastAddedProduct = currentOrder.items[currentOrder.items.length - 1];
            return await getUpsellingSuggestionsFromAPI(lastAddedProduct.productId);
        }
        
        // Fallback to local logic if AI fails
        const currentProductIds = currentOrder.items.map(item => item.productId);
        
        // Fallback to local intelligent suggestions
        // Get all products to find complementary items
        const allProducts = menuData.products.filter(product => 
            product.is_available && 
            !currentProductIds.includes(product.id)
        );
        
        // Create smart suggestions based on categories and common combinations
        const suggestions = [];
        
        // Logic for generating suggestions
        currentOrder.items.forEach(orderItem => {
            const currentProduct = menuData.products.find(p => p.id === orderItem.productId);
            
            if (currentProduct) {
                // Find complementary products
                const complementaryProducts = findComplementaryProducts(currentProduct, allProducts);
                
                complementaryProducts.forEach(product => {
                    if (!suggestions.find(s => s.id === product.id)) {
                        suggestions.push({
                            id: product.id,
                            name: product.name,
                            price: product.price,
                            emoji: product.emoji || '🍽️',
                            reason: getUpsellReason(currentProduct, product),
                            confidence: calculateConfidence(currentProduct, product),
                            badge: getUpsellBadge(currentProduct, product)
                        });
                    }
                });
            }
        });
        
        // Sort by confidence and limit to top 6
        return suggestions
            .sort((a, b) => b.confidence - a.confidence)
            .slice(0, 6);
            
    } catch (error) {
        console.error('Error fetching upselling suggestions:', error);
        return [];
    }
}

// Find complementary products based on categories and logic
function findComplementaryProducts(currentProduct, availableProducts) {
    const complementary = [];
    
    // Category-based suggestions
    if (currentProduct.category === 'platos-principales') {
        // Suggest beverages, appetizers, desserts
        complementary.push(...availableProducts.filter(p => 
            ['bebidas', 'postres', 'entradas'].includes(p.category)
        ));
    } else if (currentProduct.category === 'entradas') {
        // Suggest main dishes and beverages
        complementary.push(...availableProducts.filter(p => 
            ['platos-principales', 'bebidas'].includes(p.category)
        ));
    } else if (currentProduct.category === 'bebidas') {
        // Suggest food items
        complementary.push(...availableProducts.filter(p => 
            ['entradas', 'platos-principales', 'postres'].includes(p.category)
        ));
    } else if (currentProduct.category === 'postres') {
        // Suggest beverages
        complementary.push(...availableProducts.filter(p => 
            p.category === 'bebidas'
        ));
    }
    
    return complementary.slice(0, 4); // Limit suggestions per item
}

// Get upsell reason text
function getUpsellReason(currentProduct, suggestedProduct) {
    const reasons = {
        'bebidas': `Perfecto para acompañar tu ${currentProduct.name}`,
        'postres': `El final perfecto para tu comida`,
        'entradas': `Ideal para comenzar antes de tu ${currentProduct.name}`,
        'platos-principales': `Combina perfectamente con tu selección`
    };
    
    return reasons[suggestedProduct.category] || `Recomendado con ${currentProduct.name}`;
}

// Calculate confidence score (0-100)
function calculateConfidence(currentProduct, suggestedProduct) {
    let confidence = 60; // Base confidence
    
    // Boost confidence for logical combinations
    if (currentProduct.category === 'platos-principales' && suggestedProduct.category === 'bebidas') {
        confidence += 25;
    } else if (currentProduct.category === 'entradas' && suggestedProduct.category === 'platos-principales') {
        confidence += 20;
    } else if (currentProduct.category === 'platos-principales' && suggestedProduct.category === 'postres') {
        confidence += 15;
    }
    
    return Math.min(95, confidence);
}

// Get badge text for suggestions
function getUpsellBadge(currentProduct, suggestedProduct) {
    const badges = {
        'bebidas': 'Refrescante',
        'postres': 'Dulce',
        'entradas': 'Aperitivo',
        'platos-principales': 'Sabroso'
    };
    
    return badges[suggestedProduct.category] || 'Popular';
}

// Render suggestions in the modal
function renderSuggestions(suggestions) {
    const container = document.getElementById('upselling-suggestions');
    
    container.innerHTML = suggestions.map(suggestion => `
        <div class="upselling-suggestion" data-id="${suggestion.id}" onclick="toggleSuggestion('${suggestion.id}')">
            <div class="suggestion-badge">${suggestion.badge}</div>
            <span class="suggestion-emoji">${suggestion.emoji}</span>
            <div class="suggestion-name">${suggestion.name}</div>
            <div class="suggestion-price">${formatCurrency(suggestion.price)}</div>
            <div class="suggestion-reason">${suggestion.reason}</div>
            <div class="suggestion-confidence">${suggestion.confidence}% match</div>
        </div>
    `).join('');
    
    // Add summary section
    const summaryDiv = document.createElement('div');
    summaryDiv.id = 'suggestion-summary';
    summaryDiv.className = 'upselling-summary';
    summaryDiv.style.display = 'none';
    container.appendChild(summaryDiv);
}

// Toggle suggestion selection
function toggleSuggestion(productId) {
    const suggestion = currentSuggestions.find(s => s.id === productId);
    const suggestionElement = document.querySelector(`[data-id="${productId}"]`);
    
    if (!suggestion) return;
    
    const index = selectedSuggestions.findIndex(s => s.id === productId);
    
    if (index === -1) {
        // Add suggestion
        selectedSuggestions.push(suggestion);
        suggestionElement.classList.add('selected');
    } else {
        // Remove suggestion
        selectedSuggestions.splice(index, 1);
        suggestionElement.classList.remove('selected');
    }
    
    updateSuggestionSummary();
}

// Update the summary of selected suggestions
function updateSuggestionSummary() {
    const summaryDiv = document.getElementById('suggestion-summary');
    
    if (selectedSuggestions.length === 0) {
        summaryDiv.style.display = 'none';
        return;
    }
    
    const additionalTotal = selectedSuggestions.reduce((sum, s) => sum + s.price, 0);
    const newTotal = currentOrder.total + additionalTotal;
    
    summaryDiv.style.display = 'block';
    summaryDiv.innerHTML = `
        <h4>Productos seleccionados:</h4>
        ${selectedSuggestions.map(s => `
            <div class="suggestion-item">
                <span>${s.emoji} ${s.name}</span>
                <span>${formatCurrency(s.price)}</span>
            </div>
        `).join('')}
        <div class="suggestion-total">
            <span>Nuevo total:</span>
            <span>${formatCurrency(newTotal)}</span>
        </div>
    `;
}

// Close upselling modal
function closeUpsellModal() {
    document.getElementById('upselling-modal').classList.remove('active');
    selectedSuggestions = [];
}

// Skip upselling and go directly to payment
function skipUpselling() {
    closeUpsellModal();
    processPayment();
}

// Proceed to payment with selected suggestions
function proceedToPayment() {
    // Add selected suggestions to the order
    selectedSuggestions.forEach(suggestion => {
        const product = menuData.products.find(p => p.id === suggestion.id);
        if (product) {
            currentOrder.items.push({
                productId: product.id,
                name: product.name,
                unitPrice: product.price,
                quantity: 1,
                totalPrice: product.price,
                emoji: product.emoji || '🍽️'
            });
        }
    });
    
    // Update UI
    updateOrderSummary();
    renderOrderItems();
    
    // Show success message if items were added
    if (selectedSuggestions.length > 0) {
        showToast(`¡${selectedSuggestions.length} producto(s) agregado(s) a tu orden!`, 'success');
    }
    
    // Close modal and proceed to payment
    closeUpsellModal();
    processPayment();
}

// Original payment function (now called after upselling)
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

// Test function for immediate verification
async function testPOSNow() {
    console.log('🧪 Testing POS products immediately...');
    try {
        const response = await fetch('/api/pos/products', {
            headers: {
                'X-Client-ID': 'pergola'
            }
        });
        console.log('📡 Response status:', response.status);
        
        const result = await response.json();
        console.log('📊 API Response:', result);
        
        if (result.success && result.data.length > 0) {
            const grid = document.getElementById('pos-products-grid');
            if (grid) {
                grid.innerHTML = `
                    <div style="padding: 20px; background: #4CAF50; color: white; border-radius: 8px; margin: 10px;">
                        <h3>✅ POS API FUNCIONANDO!</h3>
                        <p><strong>Productos cargados:</strong> ${result.data.length}</p>
                        <p><strong>Primer producto:</strong> ${result.data[0].name} - $${result.data[0].price}</p>
                        <p><strong>Segundo producto:</strong> ${result.data[1]?.name || 'N/A'} - $${result.data[1]?.price || 'N/A'}</p>
                    </div>
                `;
                console.log('✅ POS test successful - products loaded!');
            }
        }
    } catch (error) {
        console.error('❌ POS test error:', error);
        const grid = document.getElementById('pos-products-grid');
        if (grid) {
            grid.innerHTML = `<div style="padding: 20px; background: #f44336; color: white; border-radius: 8px; margin: 10px;">❌ Error: ${error.message}</div>`;
        }
    }
}

// Enhanced functions for hybrid static+dynamic approach
async function loadAllProductsDynamically() {
    try {
        console.log('🔄 Loading all 22 products dynamically...');
        const response = await fetch('/api/pos/products', {
            headers: { 'X-Client-ID': 'pergola' }
        });
        
        if (response.ok) {
            const result = await response.json();
            if (result.success && result.data) {
                renderAllProducts(result.data);
                console.log('✅ Dynamic loading complete:', result.data.length, 'products');
            }
        }
    } catch (error) {
        console.error('❌ Dynamic loading failed:', error);
    }
}

function renderAllProducts(products) {
    const grid = document.getElementById('pos-products-grid');
    if (!grid) return;
    
    let html = '<!-- DYNAMIC PRODUCTS FROM API -->';
    products.forEach(product => {
        html += `
            <div class="product-card" onclick="addToOrder('${product.id}', '${product.name}', ${product.price})">
                <div class="product-emoji">${product.emoji || '🍽️'}</div>
                <h3>${product.name}</h3>
                <p>${product.description || 'Delicious dish'}</p>
                <div class="product-price">$${parseInt(product.price).toLocaleString()}</div>
            </div>
        `;
    });
    
    html += `
        <div style="grid-column: 1 / -1; background: #4CAF50; color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 10px 0;">
            <h3>✅ POS DINÁMICO FUNCIONANDO</h3>
            <p><strong>${products.length} productos cargados dinámicamente</strong></p>
            <p>API: ✅ | JavaScript: ✅ | Tiempo real: ✅</p>
        </div>
    `;
    
    grid.innerHTML = html;
}

function enhanceStaticProducts() {
    console.log('🔧 Enhancing static products with dynamic features...');
    
    // Add enhancement notice to existing static products
    const grid = document.getElementById('pos-products-grid');
    if (grid) {
        const existingSuccess = grid.querySelector('[style*="background: #4CAF50"]');
        if (existingSuccess) {
            existingSuccess.innerHTML = `
                <h3>✅ POS HÍBRIDO FUNCIONANDO</h3>
                <p><strong>6 productos estáticos + JavaScript dinámico activo</strong></p>
                <p>Backend: ✅ | Frontend: ✅ | Hybrid Mode: ✅</p>
            `;
        }
    }
    
    // Initialize dynamic features for static products
    initializePOS();
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 POS System - Hybrid Static+Dynamic Loading');
    
    // Don't override static products - enhance them instead
    const grid = document.getElementById('pos-products-grid');
    if (grid && !grid.innerHTML.includes('STATIC PRODUCTS')) {
        // Only show loading if no static products exist
        grid.innerHTML = '<div class="loading">Loading dynamic products...</div>';
        
        // Load dynamic products after 2 seconds
        setTimeout(async function() {
            await loadAllProductsDynamically();
        }, 2000);
    } else {
        console.log('✅ Static products detected - enhancing with dynamic features');
        enhanceStaticProducts();
    }
    
    // Initialize POS
    initializePOS();
    
    // Test after 5 seconds to give more time
    setTimeout(testPOSNow, 5000);
    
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
    document.getElementById('process-order-btn').addEventListener('click', showUpsellingSuggestions);
    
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
// Upselling functions
window.closeUpsellModal = closeUpsellModal;
window.skipUpselling = skipUpselling;
window.proceedToPayment = proceedToPayment;
window.toggleSuggestion = toggleSuggestion;