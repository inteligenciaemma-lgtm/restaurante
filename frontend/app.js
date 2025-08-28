// Application Data
const appData = {
  modules: [
    {
      name: "POS", 
      description: "Punto de venta digital rápido e intuitivo", 
      features: ["Interfaz táctil", "Órdenes instantáneas", "Sin errores"],
      icon: "💳"
    },
    {
      name: "Gestión de Usuarios y Caja", 
      description: "Control de equipo y dinero", 
      features: ["Perfiles de empleados", "Cierres de caja", "Seguridad avanzada"],
      icon: "👥"
    },
    {
      name: "Inventario", 
      description: "Control total de costos", 
      features: ["Descuento automático", "Reduce desperdicio", "Compras inteligentes"],
      icon: "📦"
    },
    {
      name: "Informes", 
      description: "Decisiones basadas en datos", 
      features: ["Gráficos claros", "Productos estrella", "Oportunidades de ganancia"],
      icon: "📈"
    },
    {
      name: "Asesor IA", 
      description: "Consultor personal inteligente", 
      features: ["Consejos proactivos", "Optimización automática", "Estrategias de marketing"],
      icon: "🤖"
    },
    {
      name: "Gestión de Mesas", 
      description: "Mapa digital del restaurante", 
      features: ["Estado en tiempo real", "Mejor rotación", "Servicio organizado"],
      icon: "🪑"
    },
    {
      name: "CRM y Lealtad", 
      description: "Convierte clientes en fanáticos", 
      features: ["Base de datos", "Programa de puntos", "Comunicación directa"],
      icon: "❤️"
    },
    {
      name: "Auditoría", 
      description: "Registro inborrable de acciones", 
      features: ["Máxima seguridad", "Previene fraudes", "Total transparencia"],
      icon: "🔒"
    }
  ],
  plans: [
    {
      name: "Básico", 
      price: "$99,000", 
      period: "/mes", 
      modules: 3, 
      products: 20, 
      customers: 50, 
      users: 2, 
      features: ["Perfecto para arrancar", "Lo esencial", "Soporte básico"]
    },
    {
      name: "Emprendedor", 
      price: "$135,000", 
      period: "/mes", 
      modules: 5, 
      products: 40, 
      customers: 100, 
      users: 5, 
      features: ["Base sólida y flexible", "Ideal para crecimiento", "Soporte prioritario"],
      featured: true
    },
    {
      name: "Profesional", 
      price: "$229,000", 
      period: "/mes", 
      modules: 8, 
      products: 60, 
      customers: 200, 
      users: 8, 
      features: ["Optimización completa", "Para negocios grandes", "Soporte premium"]
    }
  ],
  menuItems: [
    {id: 1, name: "Hamburguesa Clásica", price: 18500, category: "Principales", image: "🍔"},
    {id: 2, name: "Pizza Margarita", price: 25000, category: "Principales", image: "🍕"},
    {id: 3, name: "Ensalada César", price: 15000, category: "Ensaladas", image: "🥗"},
    {id: 4, name: "Café Americano", price: 5500, category: "Bebidas", image: "☕"},
    {id: 5, name: "Postre del Día", price: 12000, category: "Postres", image: "🍰"},
    {id: 6, name: "Sándwich Club", price: 16000, category: "Principales", image: "🥪"},
    {id: 7, name: "Jugo Natural", price: 8000, category: "Bebidas", image: "🥤"},
    {id: 8, name: "Torta de Chocolate", price: 14000, category: "Postres", image: "🎂"}
  ],
  salesData: {daily: 2450000, avgTicket: 32500, orders: 75, growth: 12.5},
  inventory: [
    {item: "Carne molida", stock: "25 kg", minimum: "10 kg", status: "normal"},
    {item: "Queso mozzarella", stock: "5 kg", minimum: "8 kg", status: "low"},
    {item: "Tomates", stock: "15 kg", minimum: "5 kg", status: "normal"},
    {item: "Lechuga", stock: "8 kg", minimum: "3 kg", status: "normal"},
    {item: "Pan hamburguesa", stock: "2 paquetes", minimum: "5 paquetes", status: "low"}
  ]
};

// Shopping Cart
let cart = [];

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
  initializeApp();
});

// Initialize Application
function initializeApp() {
  populateFeatures();
  populatePricing();
  initializePOS();
  initializeInventory();
  initializeDashboard();
  initializeCharts();
  setupEventListeners();
}

// Populate Features Section
function populateFeatures() {
  const featuresGrid = document.getElementById('features-grid');
  if (!featuresGrid) return;

  featuresGrid.innerHTML = appData.modules.map(module => `
    <div class="feature-card">
      <div class="feature-icon">${module.icon}</div>
      <h3>${module.name}</h3>
      <p>${module.description}</p>
      <ul class="feature-list">
        ${module.features.map(feature => `<li>${feature}</li>`).join('')}
      </ul>
    </div>
  `).join('');
}

// Populate Pricing Section
function populatePricing() {
  const pricingGrid = document.getElementById('pricing-grid');
  if (!pricingGrid) return;

  pricingGrid.innerHTML = appData.plans.map(plan => `
    <div class="pricing-card ${plan.featured ? 'featured' : ''}">
      <div class="pricing-header">
        <h3>${plan.name}</h3>
        <div class="pricing-price">${plan.price}</div>
        <div class="pricing-period">${plan.period}</div>
      </div>
      <ul class="pricing-features">
        <li><strong>${plan.modules}</strong> módulos incluidos</li>
        <li><strong>${plan.products}</strong> productos máximo</li>
        <li><strong>${plan.customers}</strong> clientes máximo</li>
        <li><strong>${plan.users}</strong> usuarios máximo</li>
        ${plan.features.map(feature => `<li>${feature}</li>`).join('')}
      </ul>
      <button class="pricing-cta" onclick="showDemo()">Elegir Plan</button>
    </div>
  `).join('');
}

// Initialize POS System
function initializePOS() {
  const productsGrid = document.getElementById('products-grid');
  if (!productsGrid) return;

  renderProducts();
  setupCategoryFilters();
}

// Render Products
function renderProducts(category = 'all') {
  const productsGrid = document.getElementById('products-grid');
  const filteredProducts = category === 'all' 
    ? appData.menuItems 
    : appData.menuItems.filter(item => item.category === category);

  productsGrid.innerHTML = filteredProducts.map(product => `
    <div class="product-item" onclick="addToCart(${product.id})">
      <div class="product-emoji">${product.image}</div>
      <div class="product-name">${product.name}</div>
      <div class="product-price">$${formatNumber(product.price)}</div>
    </div>
  `).join('');
}

// Setup Category Filters
function setupCategoryFilters() {
  const categoryButtons = document.querySelectorAll('.category-btn');
  categoryButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const category = btn.dataset.category;
      renderProducts(category);
    });
  });
}

// Add to Cart
function addToCart(productId) {
  const product = appData.menuItems.find(item => item.id === productId);
  if (!product) return;

  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({...product, quantity: 1});
  }
  
  updateCartDisplay();
}

// Update Cart Display
function updateCartDisplay() {
  const cartItems = document.getElementById('cart-items');
  const checkoutBtn = document.getElementById('checkout-btn');
  
  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="empty-cart">No hay productos seleccionados</p>';
    checkoutBtn.disabled = true;
  } else {
    cartItems.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">$${formatNumber(item.price)}</div>
        </div>
        <div class="cart-item-controls">
          <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
          <span class="quantity">${item.quantity}</span>
          <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
        </div>
      </div>
    `).join('');
    checkoutBtn.disabled = false;
  }

  updateCartTotals();
}

// Update Quantity
function updateQuantity(productId, change) {
  const item = cart.find(item => item.id === productId);
  if (!item) return;

  item.quantity += change;
  if (item.quantity <= 0) {
    cart = cart.filter(cartItem => cartItem.id !== productId);
  }

  updateCartDisplay();
}

// Update Cart Totals
function updateCartTotals() {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = subtotal * 0.19;
  const total = subtotal + tax;

  document.getElementById('cart-subtotal').textContent = `$${formatNumber(subtotal)}`;
  document.getElementById('cart-tax').textContent = `$${formatNumber(tax)}`;
  document.getElementById('cart-total').textContent = `$${formatNumber(total)}`;
}

// Initialize Inventory
function initializeInventory() {
  const inventoryTbody = document.getElementById('inventory-tbody');
  if (!inventoryTbody) return;

  inventoryTbody.innerHTML = appData.inventory.map(item => `
    <tr>
      <td>${item.item}</td>
      <td>${item.stock}</td>
      <td>${item.minimum}</td>
      <td>
        <span class="status status--${item.status === 'low' ? 'warning' : 'success'}">
          ${item.status === 'low' ? 'Stock Bajo' : 'Normal'}
        </span>
      </td>
      <td>
        <button class="btn btn--sm btn--outline">Editar</button>
      </td>
    </tr>
  `).join('');
}

// Initialize Dashboard
function initializeDashboard() {
  updateDashboardStats();
}

// Update Dashboard Stats
function updateDashboardStats() {
  const dailySales = document.getElementById('daily-sales');
  const avgTicket = document.getElementById('avg-ticket');
  const ordersToday = document.getElementById('orders-today');

  if (dailySales) dailySales.textContent = `$${formatNumber(appData.salesData.daily)}`;
  if (avgTicket) avgTicket.textContent = `$${formatNumber(appData.salesData.avgTicket)}`;
  if (ordersToday) ordersToday.textContent = appData.salesData.orders;
}

// Initialize Charts
function initializeCharts() {
  setTimeout(() => {
    initializeSalesChart();
    initializeTopProductsChart();
    initializeHourlyChart();
  }, 100);
}

// Initialize Sales Chart
function initializeSalesChart() {
  const ctx = document.getElementById('salesChart');
  if (!ctx) return;

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
      datasets: [{
        label: 'Ventas Diarias',
        data: [2100000, 2350000, 1980000, 2450000, 2680000, 3200000, 2890000],
        borderColor: '#4CAF50',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        tension: 0.4,
        fill: true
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
          beginAtZero: true,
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

// Initialize Top Products Chart
function initializeTopProductsChart() {
  const ctx = document.getElementById('topProductsChart');
  if (!ctx) return;

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Hamburguesa Clásica', 'Pizza Margarita', 'Ensalada César', 'Café Americano', 'Otros'],
      datasets: [{
        data: [25, 20, 15, 12, 28],
        backgroundColor: ['#4CAF50', '#81C784', '#A5D6A7', '#C8E6C9', '#E8F5E8']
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

// Initialize Hourly Chart
function initializeHourlyChart() {
  const ctx = document.getElementById('hourlyChart');
  if (!ctx) return;

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['8AM', '10AM', '12PM', '2PM', '4PM', '6PM', '8PM', '10PM'],
      datasets: [{
        label: 'Ventas por Hora',
        data: [150000, 280000, 450000, 380000, 320000, 520000, 680000, 400000],
        backgroundColor: '#4CAF50'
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
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return '$' + (value / 1000).toFixed(0) + 'K';
            }
          }
        }
      }
    }
  });
}

// Setup Event Listeners
function setupEventListeners() {
  // Sidebar navigation
  const sidebarLinks = document.querySelectorAll('.sidebar-link');
  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const module = link.dataset.module;
      if (module) {
        switchModule(module);
        
        // Update active link
        sidebarLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  });

  // Checkout button
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', processOrder);
  }

  // Smooth scrolling for navigation
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);
      scrollToSection(targetId);
    });
  });
}

// Switch Module
function switchModule(module) {
  // Hide all module contents
  document.querySelectorAll('.module-content').forEach(content => {
    content.classList.remove('active');
  });

  // Show selected module
  const selectedModule = document.getElementById(`${module}-content`);
  if (selectedModule) {
    selectedModule.classList.add('active');
  }

  // Update title
  const titles = {
    dashboard: 'Dashboard Principal',
    pos: 'Punto de Venta',
    inventory: 'Control de Inventario',
    reports: 'Informes y Reportes',
    users: 'Gestión de Usuarios',
    tables: 'Estado de Mesas'
  };

  const moduleTitle = document.getElementById('module-title');
  if (moduleTitle) {
    moduleTitle.textContent = titles[module] || 'Dashboard';
  }

  // Reinitialize charts if needed
  if (module === 'reports') {
    setTimeout(() => {
      initializeTopProductsChart();
      initializeHourlyChart();
    }, 100);
  }
}

// Process Order
function processOrder() {
  if (cart.length === 0) return;

  // Simulate order processing
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) * 1.19;
  
  alert(`¡Orden procesada exitosamente!\nTotal: $${formatNumber(total)}\nÓrdenes hoy: ${appData.salesData.orders + 1}`);
  
  // Update stats
  appData.salesData.orders += 1;
  appData.salesData.daily += total;
  updateDashboardStats();
  
  // Clear cart
  cart = [];
  updateCartDisplay();
}

// Show Demo Dashboard
function showDemo() {
  document.getElementById('landing-page').style.display = 'none';
  document.getElementById('demo-dashboard').classList.remove('hidden');
  
  // Initialize charts after showing dashboard
  setTimeout(() => {
    initializeCharts();
  }, 200);
}

// Hide Dashboard
function hideDashboard() {
  document.getElementById('demo-dashboard').classList.add('hidden');
  document.getElementById('landing-page').style.display = 'block';
}

// Scroll to Section
function scrollToSection(sectionId) {
  const section = document.getElementById(sectionId);
  if (section) {
    section.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }
}

// Format Number
function formatNumber(num) {
  return new Intl.NumberFormat('es-CO').format(num);
}

// Smooth scrolling for all anchor links
document.addEventListener('click', function(e) {
  if (e.target.matches('a[href^="#"]')) {
    e.preventDefault();
    const targetId = e.target.getAttribute('href').substring(1);
    scrollToSection(targetId);
  }
});

// Add scroll effect to navbar
window.addEventListener('scroll', function() {
  const navbar = document.querySelector('.navbar');
  if (window.scrollY > 50) {
    navbar.style.background = 'rgba(255, 255, 255, 0.98)';
    navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
  } else {
    navbar.style.background = 'rgba(255, 255, 255, 0.95)';
    navbar.style.boxShadow = 'none';
  }
});

// Table click handlers
document.addEventListener('click', function(e) {
  if (e.target.closest('.table-item')) {
    const tableItem = e.target.closest('.table-item');
    const tableNumber = tableItem.dataset.table;
    const isAvailable = tableItem.classList.contains('available');
    
    if (isAvailable) {
      if (confirm(`¿Asignar mesa ${tableNumber} a un cliente?`)) {
        tableItem.classList.remove('available');
        tableItem.classList.add('occupied');
      }
    } else if (tableItem.classList.contains('occupied')) {
      if (confirm(`¿Liberar mesa ${tableNumber}?`)) {
        tableItem.classList.remove('occupied');
        tableItem.classList.add('available');
      }
    }
  }
});

// Add some animation delays for better UX
document.addEventListener('DOMContentLoaded', function() {
  // Animate feature cards on scroll
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  // Observe feature cards
  setTimeout(() => {
    document.querySelectorAll('.feature-card').forEach((card, index) => {
      card.style.opacity = '0';
      card.style.transform = 'translateY(30px)';
      card.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
      observer.observe(card);
    });
  }, 100);
});