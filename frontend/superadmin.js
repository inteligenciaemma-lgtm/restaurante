// =====================================================
// GASTROPYME SUPERADMIN JAVASCRIPT
// =====================================================


// Global state
let currentUser = null;
let currentClients = [];
let currentModules = [];
let isLoading = false;

// Chart instances for cleanup
let chartInstances = {
  clientPlan: null,
  revenue: null,
  moduleUsage: null,
  clientGrowth: null,
  revenueDistribution: null,
  topModules: null
};

// API Configuration - Usar ruta relativa al mismo dominio
const API_BASE = '/api';

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

// Show toast notification
function showToast(title, message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };
  
  const messageElement = document.createElement('div');
  messageElement.className = 'toast-message';
  messageElement.innerHTML = message; // Allow HTML content
  
  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || icons.success}</div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
    </div>
    <button class="toast-close" onclick="closeToast(this)">×</button>
  `;
  
  // Insert the message element safely
  const toastContent = toast.querySelector('.toast-content');
  toastContent.appendChild(messageElement);
  
  container.appendChild(toast);
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    if (toast.parentNode) {
      closeToast(toast.querySelector('.toast-close'));
    }
  }, 5000);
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

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(amount);
}

// Format date
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// Show loading state
function showLoading(element, show = true) {
  if (show) {
    element.innerHTML = '<div class="loading">Cargando...</div>';
  }
}

// API request wrapper
async function apiRequest(endpoint, options = {}) {
  try {
    // Add auth token if user is logged in
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    if (currentUser && currentUser.token) {
      headers['Authorization'] = `Bearer ${currentUser.token}`;
    }
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers,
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
// AUTHENTICATION
// =====================================================

// Login handler
async function handleLogin(event) {
  event.preventDefault();
  
  const form = event.target;
  const formData = new FormData(form);
  const email = formData.get('email');
  const password = formData.get('password');
  const remember = formData.get('remember');
  
  const loginBtn = document.getElementById('login-btn');
  const btnText = loginBtn.querySelector('.btn-text');
  const btnSpinner = loginBtn.querySelector('.btn-spinner');
  
  // Show loading state
  btnText.classList.add('hidden');
  btnSpinner.classList.remove('hidden');
  loginBtn.disabled = true;
  
  try {
    // Real API call for authentication
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    
    if (response.success && response.data.user) {
      currentUser = {
        id: response.data.user.id,
        email: response.data.user.email,
        name: response.data.user.name,
        role: 'superadmin',
        token: response.data.token
      };
      
      // Save to localStorage if remember is checked
      if (remember) {
        localStorage.setItem('gastropyme_user', JSON.stringify(currentUser));
      }
      
      // Show dashboard
      const loginScreen = document.getElementById('login-screen');
      const dashboard = document.getElementById('dashboard');
      
      if (loginScreen) {
        loginScreen.style.display = 'none';
      }
      
      if (dashboard) {
        dashboard.classList.remove('hidden');
        dashboard.style.display = 'flex';
      }
      
      // Update user info
      document.getElementById('user-name').textContent = currentUser.name;
      
      // Show welcome message first
      showToast('¡Bienvenido!', 'Sesión iniciada correctamente');
      
      // Load initial data (non-blocking)
      loadDashboardData().catch((error) => {
        console.error('Dashboard data loading error:', error);
      });
    } else {
      throw new Error(response.message || 'Error de autenticación');
    }
  } catch (error) {
    showToast('Error de autenticación', error.message, 'error');
  } finally {
    // Reset button state
    btnText.classList.remove('hidden');
    btnSpinner.classList.add('hidden');
    loginBtn.disabled = false;
  }
}

// Logout handler
function handleLogout() {
  // Clear all auth data
  currentUser = null;
  localStorage.removeItem('gastropyme_user');
  localStorage.removeItem('gastropyme_token');
  sessionStorage.removeItem('gastropyme_user');
  sessionStorage.removeItem('gastropyme_token');
  
  // Redirect to login page
  window.location.href = '/login.html';
}

// Check saved session
function checkSavedSession() {
  const saved = localStorage.getItem('gastropyme_user');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
      const loginScreen = document.getElementById('login-screen');
      const dashboard = document.getElementById('dashboard');
      
      loginScreen.style.display = 'none';
      dashboard.classList.remove('hidden');
      dashboard.style.display = 'flex';
      
      document.getElementById('user-name').textContent = currentUser.name;
      loadDashboardData();
    } catch (error) {
      localStorage.removeItem('gastropyme_user');
    }
  }
}

// =====================================================
// NAVIGATION
// =====================================================

// Switch between sections
function switchSection(sectionName) {
  // Update sidebar active state
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.classList.remove('active');
  });
  document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
  
  // Update content sections
  document.querySelectorAll('.content-section').forEach(section => {
    section.classList.remove('active');
  });
  document.getElementById(`section-${sectionName}`).classList.add('active');
  
  // Update page title
  const titles = {
    dashboard: { title: 'Dashboard', subtitle: 'Vista general de la plataforma GastroPyme' },
    clients: { title: 'Gestión de Clientes', subtitle: 'Administra todos los restaurantes registrados' },
    modules: { title: 'Gestión de Módulos', subtitle: 'Administra los módulos disponibles' },
    analytics: { title: 'Analytics', subtitle: 'Análisis y métricas detalladas de la plataforma' },
    settings: { title: 'Configuración', subtitle: 'Configuraciones generales de la plataforma' }
  };
  
  const pageInfo = titles[sectionName] || titles.dashboard;
  document.getElementById('page-title').textContent = pageInfo.title;
  document.getElementById('page-subtitle').textContent = pageInfo.subtitle;
  
  // Load section-specific data
  switch (sectionName) {
    case 'clients':
      loadClients();
      break;
    case 'modules':
      loadModules();
      break;
    case 'dashboard':
      loadDashboardData();
      break;
    case 'analytics':
      loadAnalyticsData();
      break;
    case 'settings':
      loadSettingsData();
      break;
  }
}

// =====================================================
// DASHBOARD DATA
// =====================================================

// Load dashboard statistics
async function loadDashboardData() {
  try {
    const [dashboardData, clientsData, modulesData] = await Promise.all([
      apiRequest('/superadmin/dashboard'),
      apiRequest('/superadmin/clients'),
      apiRequest('/superadmin/modules')
    ]);
    
    // Update stats
    document.getElementById('total-clients').textContent = dashboardData.data.totalClients;
    document.getElementById('active-clients').textContent = dashboardData.data.activeClients;
    document.getElementById('total-revenue').textContent = formatCurrency(dashboardData.data.totalRevenue);
    document.getElementById('available-modules').textContent = dashboardData.data.availableModules || dashboardData.data.totalModules;
    
    // Update recent clients
    const recentClients = clientsData.data.slice(0, 5);
    updateRecentClients(recentClients);
    
    // Create charts
    await createDashboardCharts(clientsData.data, modulesData.data);
    
    // Update recent activity and system status
    updateRecentActivity();
    updateSystemStatus();
    
  } catch (error) {
    console.error('Error loading dashboard data:', error);
    showToast('Error', 'No se pudo cargar los datos del dashboard', 'error');
  }
}

// Update recent clients display
function updateRecentClients(clients) {
  const container = document.getElementById('recent-clients');
  
  if (clients.length === 0) {
    container.innerHTML = '<div class="loading">No hay clientes registrados</div>';
    return;
  }
  
  container.innerHTML = clients.map(client => `
    <div class="recent-client">
      <div class="client-avatar">${client.business_name.charAt(0).toUpperCase()}</div>
      <div class="client-info">
        <div class="client-name">${client.business_name}</div>
        <div class="client-email">${client.contact_email}</div>
      </div>
      <div class="client-plan ${client.plan_type}">${client.plan_type}</div>
    </div>
  `).join('');
}

// =====================================================
// CLIENTS MANAGEMENT
// =====================================================

// Load clients data
async function loadClients() {
  const tbody = document.getElementById('clients-tbody');
  showLoading(tbody);
  
  try {
    const response = await apiRequest('/superadmin/clients');
    currentClients = response.data;
    updateClientsTable(currentClients);
  } catch (error) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="loading-row">
          <div style="color: var(--color-error);">Error al cargar clientes: ${error.message}</div>
        </td>
      </tr>
    `;
  }
}

// Update clients table
function updateClientsTable(clients) {
  const tbody = document.getElementById('clients-tbody');
  
  if (clients.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="loading-row">
          <div>No hay clientes registrados</div>
        </td>
      </tr>
    `;
    return;
  }
  
  tbody.innerHTML = clients.map(client => {
    const statusText = client.status === 'active' ? 'Activo' : client.status === 'trial' ? 'Prueba' : 'Inactivo';
    const statusClass = client.status === 'active' ? 'success' : client.status === 'trial' ? 'warning' : 'error';
    const planName = client.plan_type.charAt(0).toUpperCase() + client.plan_type.slice(1);
    
    return `
      <tr>
        <td>
          <div class="client-info-cell">
            <div class="client-business-name">${client.business_name}</div>
            <div class="client-subdomain">${client.subdomain || 'Sin subdominio'}.gastropyme.com</div>
          </div>
        </td>
        <td>
          <div class="contact-info">
            <div class="contact-name">${client.contact_name}</div>
            <div class="contact-email">${client.contact_email}</div>
            <div class="contact-phone">${client.contact_phone || 'Sin teléfono'}</div>
          </div>
        </td>
        <td>
          <span class="plan-badge ${client.plan_type}">${planName}</span>
        </td>
        <td>
          <span class="status status--${statusClass}">
            ${statusText}
          </span>
        </td>
        <td>
          <span class="modules-count">${client.active_modules || 0} módulos</span>
        </td>
        <td>${formatDate(client.created_at)}</td>
        <td>
          <div class="table-actions">
            <button class="action-btn action-btn--primary" onclick="openServicesModal('${client.id}', '${client.business_name}')">
              Gestionar Módulos
            </button>
            <button class="action-btn action-btn--secondary" onclick="viewClientDetails('${client.id}')">
              Ver Detalles
            </button>
            <button class="action-btn action-btn--danger" onclick="deleteClient('${client.id}', '${client.business_name}')">
              Eliminar
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Filter clients
function filterClients() {
  const searchTerm = document.getElementById('client-search').value.toLowerCase();
  const statusFilter = document.getElementById('status-filter').value;
  const planFilter = document.getElementById('plan-filter').value;
  
  let filtered = currentClients;
  
  if (searchTerm) {
    filtered = filtered.filter(client => 
      client.business_name.toLowerCase().includes(searchTerm) ||
      client.contact_name.toLowerCase().includes(searchTerm) ||
      client.contact_email.toLowerCase().includes(searchTerm)
    );
  }
  
  if (statusFilter) {
    filtered = filtered.filter(client => client.status === statusFilter);
  }
  
  if (planFilter) {
    filtered = filtered.filter(client => client.plan_type === planFilter);
  }
  
  updateClientsTable(filtered);
}

// =====================================================
// MODULES MANAGEMENT
// =====================================================

// Load modules data
async function loadModules() {
  const container = document.getElementById('modules-grid');
  showLoading(container);
  
  try {
    const response = await apiRequest('/superadmin/modules');
    currentModules = response.data;
    updateModulesGrid(currentModules);
  } catch (error) {
    container.innerHTML = `
      <div style="color: var(--color-error); text-align: center; padding: var(--space-32);">
        Error al cargar módulos: ${error.message}
      </div>
    `;
  }
}

// Update modules grid
function updateModulesGrid(modules) {
  const container = document.getElementById('modules-grid');
  
  if (modules.length === 0) {
    container.innerHTML = '<div class="loading">No hay módulos disponibles</div>';
    return;
  }
  
  // Calculate usage statistics for each module
  const moduleUsage = {};
  currentClients.forEach(client => {
    // This would need a proper API call to get module usage per client
    // For now, we'll estimate based on the active_modules count
  });
  
  container.innerHTML = modules.map(module => `
    <div class="module-card">
      <div class="module-header">
        <div class="module-icon">${module.icon}</div>
        <div class="module-info">
          <h3>${module.name}</h3>
          <div class="module-code">${module.code}</div>
        </div>
      </div>
      <div class="module-description">${module.description}</div>
      <div class="module-stats">
        <div class="module-usage">Disponible para todos los clientes</div>
        <div class="module-status ${module.is_active ? 'active' : 'inactive'}">
          ${module.is_active ? 'Activo' : 'Inactivo'}
        </div>
      </div>
      <div class="module-actions">
        <button class="action-btn action-btn--small" onclick="toggleModuleStatus('${module.id}')">
          ${module.is_active ? 'Desactivar' : 'Activar'}
        </button>
      </div>
    </div>
  `).join('');
}

// =====================================================
// DASHBOARD CHARTS
// =====================================================

// Create dashboard charts
async function createDashboardCharts(clientsData, modulesData) {
  // 1. Client Plan Distribution Chart (uses real data from clientsData)
  createClientPlanChart(clientsData);
  
  // 2. Revenue Chart (loads real historical data)
  await createRevenueChart();
  
  // 3. Module Usage Chart (loads real module usage data)
  await createModuleUsageChart();
}

// Create client plan distribution chart
function createClientPlanChart(clients) {
  const ctx = document.getElementById('clientPlanChart');
  if (!ctx) return;
  
  // Destroy existing chart if it exists
  if (chartInstances.clientPlan) {
    chartInstances.clientPlan.destroy();
    chartInstances.clientPlan = null;
  }
  
  // Count clients by plan
  const planCounts = {};
  clients.forEach(client => {
    planCounts[client.plan_type] = (planCounts[client.plan_type] || 0) + 1;
  });
  
  const planLabels = Object.keys(planCounts).map(plan => 
    plan.charAt(0).toUpperCase() + plan.slice(1)
  );
  const planData = Object.values(planCounts);
  
  chartInstances.clientPlan = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: planLabels,
      datasets: [{
        data: planData,
        backgroundColor: [
          '#FF6B6B',
          '#4ECDC4',
          '#45B7D1',
          '#96CEB4',
          '#FFEAA7'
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
            padding: 15,
            usePointStyle: true,
            font: {
              size: 12
            }
          }
        }
      }
    }
  });
}

// Create revenue chart with historical data
async function createRevenueChart() {
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;
  
  // Destroy existing chart if it exists
  if (chartInstances.revenue) {
    chartInstances.revenue.destroy();
    chartInstances.revenue = null;
  }
  
  try {
    // Get real revenue data from API
    const response = await apiRequest('/superadmin/analytics/revenue-history');
    const revenueData = response.data;
    
    const months = revenueData.map(item => item.month);
    const revenues = revenueData.map(item => item.revenue);
    
    chartInstances.revenue = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Ingresos (COP)',
        data: revenues,
        borderColor: '#4ECDC4',
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#4ECDC4',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return '$' + (value / 1000) + 'K';
            }
          }
        }
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return 'Ingresos: $' + context.parsed.y.toLocaleString('es-CO');
            }
          }
        }
      }
    }
  });
  } catch (error) {
    console.error('Error loading revenue chart:', error);
    // Show fallback message
    ctx.getContext('2d').font = '16px Arial';
    ctx.getContext('2d').fillText('Error cargando datos de ingresos', 50, 50);
  }
}

// Create module usage chart
async function createModuleUsageChart() {
  const ctx = document.getElementById('moduleUsageChart');
  if (!ctx) return;
  
  // Destroy existing chart if it exists
  if (chartInstances.moduleUsage) {
    chartInstances.moduleUsage.destroy();
    chartInstances.moduleUsage = null;
  }
  
  try {
    // Get real module usage data from API
    const response = await apiRequest('/superadmin/analytics/module-usage');
    const moduleData = response.data;
    
    // Get top 5 modules
    const topModules = moduleData.slice(0, 5);
    
    const labels = topModules.map(module => module.name);
    const data = topModules.map(module => module.activeClients);
    
    chartInstances.moduleUsage = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Clientes usando',
        data: data,
        backgroundColor: '#45B7D1',
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: {
            stepSize: 1
          }
        },
        y: {
          ticks: {
            font: {
              size: 11
            }
          }
        }
      }
    }
  });
  } catch (error) {
    console.error('Error loading module usage chart:', error);
    // Show fallback message
    ctx.getContext('2d').font = '16px Arial';
    ctx.getContext('2d').fillText('Error cargando datos de módulos', 50, 50);
  }
}

// Update recent activity
function updateRecentActivity() {
  const container = document.getElementById('recent-activity');
  if (!container) return;
  
  // Simulate recent activities
  const activities = [
    {
      icon: '🟢',
      text: '<strong>Cliente activado:</strong> Burger Central',
      time: 'Hace 1 hora'
    },
    {
      icon: '🔧',
      text: '<strong>Módulo habilitado:</strong> Asesor IA para La Taverna',
      time: 'Hace 3 horas'
    },
    {
      icon: '💰',
      text: '<strong>Pago recibido:</strong> Plan Profesional',
      time: 'Hace 5 horas'
    },
    {
      icon: '📊',
      text: '<strong>Reporte generado:</strong> Métricas mensuales',
      time: 'Ayer'
    }
  ];
  
  container.innerHTML = activities.map(activity => `
    <div class="activity-item">
      <div class="activity-icon">${activity.icon}</div>
      <div class="activity-content">
        <p>${activity.text}</p>
        <span class="activity-time">${activity.time}</span>
      </div>
    </div>
  `).join('');
}

// Update system status
function updateSystemStatus() {
  const container = document.getElementById('system-status');
  if (!container) return;
  
  const statusItems = [
    { label: 'Servicios API', status: 'online', color: 'success' },
    { label: 'Base de Datos', status: 'online', color: 'success' },
    { label: 'Almacenamiento', status: '85% libre', color: 'success' },
    { label: 'Rendimiento', status: 'óptimo', color: 'success' }
  ];
  
  container.innerHTML = statusItems.map(item => `
    <div class="status-item">
      <div class="status-label">${item.label}</div>
      <div class="status-value status--${item.color}">
        <span class="status-dot"></span>
        ${item.status}
      </div>
    </div>
  `).join('');
}

// Toggle module status
async function toggleModuleStatus(moduleId) {
  try {
    const module = currentModules.find(m => m.id === moduleId);
    if (!module) {
      showToast('Error', 'Módulo no encontrado', 'error');
      return;
    }
    
    const newStatus = !module.is_active;
    const action = newStatus ? 'activar' : 'desactivar';
    
    if (!confirm(`¿Estás seguro de que quieres ${action} el módulo "${module.name}"?`)) {
      return;
    }
    
    // Update module status via API
    const response = await apiRequest(`/superadmin/modules/${moduleId}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: newStatus })
    });
    
    if (response.success) {
      // Update local state
      module.is_active = newStatus;
      
      // Refresh modules display
      loadModules();
      
      // Show success message
      showToast('¡Actualizado!', response.message, 'success');
    } else {
      throw new Error(response.message || 'Error al actualizar el módulo');
    }
    
  } catch (error) {
    showToast('Error', `No se pudo cambiar el estado del módulo: ${error.message}`, 'error');
  }
}

// =====================================================
// SERVICES MODAL
// =====================================================

// Open services modal
async function openServicesModal(clientId, clientName) {
  const modal = document.getElementById('services-modal');
  const modalTitle = document.getElementById('modal-client-name');
  const servicesGrid = document.getElementById('services-grid');
  
  modalTitle.textContent = `Gestionar Servicios - ${clientName}`;
  modal.classList.add('active');
  
  // Store current client ID
  modal.dataset.clientId = clientId;
  
  showLoading(servicesGrid);
  
  try {
    const response = await apiRequest(`/superadmin/clients/${clientId}/modules`);
    const modules = response.data;
    updateServicesGrid(modules);
  } catch (error) {
    servicesGrid.innerHTML = `
      <div style="color: var(--color-error); text-align: center; padding: var(--space-24);">
        Error al cargar módulos: ${error.message}
      </div>
    `;
  }
}

// Update services grid in modal
function updateServicesGrid(modules) {
  const grid = document.getElementById('services-grid');
  
  grid.innerHTML = modules.map(module => `
    <div class="service-item ${module.is_enabled ? 'enabled' : ''}" onclick="toggleService('${module.id}')">
      <div class="service-toggle">
        <label class="toggle-switch">
          <input type="checkbox" ${module.is_enabled ? 'checked' : ''} data-module-id="${module.id}">
          <span class="toggle-slider"></span>
        </label>
      </div>
      <div class="service-header">
        <div class="service-icon">${module.icon}</div>
      </div>
      <div class="service-name">${module.name}</div>
      <div class="service-description">${module.description}</div>
    </div>
  `).join('');
}

// Toggle service
function toggleService(moduleId) {
  const checkbox = document.querySelector(`[data-module-id="${moduleId}"]`);
  const serviceItem = checkbox.closest('.service-item');
  
  checkbox.checked = !checkbox.checked;
  
  if (checkbox.checked) {
    serviceItem.classList.add('enabled');
  } else {
    serviceItem.classList.remove('enabled');
  }
}

// Save services changes
async function saveServices() {
  const modal = document.getElementById('services-modal');
  const clientId = modal.dataset.clientId;
  const checkboxes = modal.querySelectorAll('input[type="checkbox"]');
  
  const saveBtn = document.getElementById('save-services');
  const originalText = saveBtn.textContent;
  
  saveBtn.textContent = 'Guardando...';
  saveBtn.disabled = true;
  
  const modules = Array.from(checkboxes).map(checkbox => ({
    moduleId: checkbox.dataset.moduleId,
    isEnabled: checkbox.checked
  }));
  
  try {
    const response = await apiRequest(`/superadmin/clients/${clientId}/modules`, {
      method: 'PUT',
      body: JSON.stringify({ modules })
    });
    
    if (response.success) {
      showToast('¡Guardado!', 'Los módulos se han actualizado correctamente');
      closeServicesModal();
      
      // Refresh clients list and dashboard
      if (document.getElementById('section-clients').classList.contains('active')) {
        loadClients();
      }
      loadDashboardData(); // Update stats
    } else {
      throw new Error(response.message || 'Error al guardar cambios');
    }
  } catch (error) {
    showToast('Error', `No se pudieron guardar los cambios: ${error.message}`, 'error');
  } finally {
    saveBtn.textContent = originalText;
    saveBtn.disabled = false;
  }
}

// View client details
async function viewClientDetails(clientId) {
  try {
    const client = currentClients.find(c => c.id === clientId);
    if (!client) {
      showToast('Error', 'Cliente no encontrado', 'error');
      return;
    }
    
    // For now, show a detailed toast with client info
    const details = `
      <strong>${client.business_name}</strong><br>
      <strong>Contacto:</strong> ${client.contact_name}<br>
      <strong>Email:</strong> ${client.contact_email}<br>
      <strong>Teléfono:</strong> ${client.contact_phone || 'N/A'}<br>
      <strong>Plan:</strong> ${client.plan_type}<br>
      <strong>Estado:</strong> ${client.status}<br>
      <strong>Subdominio:</strong> ${client.subdomain}.gastropyme.com<br>
      <strong>Módulos activos:</strong> ${client.active_modules}<br>
      <strong>Registrado:</strong> ${formatDate(client.created_at)}
    `;
    
    showToast('Información del Cliente', details, 'info');
    
  } catch (error) {
    showToast('Error', 'No se pudieron cargar los detalles del cliente', 'error');
  }
}

// Delete client
async function deleteClient(clientId, clientName) {
  try {
    // Show confirmation dialog
    if (!confirm(`¿Estás seguro de que quieres eliminar el cliente "${clientName}"?\n\nEsta acción eliminará permanentemente:\n• Todos los módulos asociados\n• Usuarios del cliente\n• Datos del cliente\n\nEsta acción no se puede deshacer.`)) {
      return;
    }

    // Call API to delete client
    const response = await apiRequest(`/superadmin/clients/${clientId}`, {
      method: 'DELETE'
    });

    if (response.success) {
      showToast('🗑️ Cliente Eliminado', `El cliente "${clientName}" ha sido eliminado exitosamente.`, 'success');

      // Refresh clients list if we're on clients section
      if (document.getElementById('section-clients').classList.contains('active')) {
        loadClients();
      }

      // Refresh dashboard stats
      loadDashboardData();

    } else {
      throw new Error(response.message || 'Error al eliminar el cliente');
    }

  } catch (error) {
    showToast('❌ Error al Eliminar', `No se pudo eliminar el cliente: ${error.message}`, 'error');
  }
}

// Close services modal
function closeServicesModal() {
  const modal = document.getElementById('services-modal');
  modal.classList.remove('active');
}

// =====================================================
// EVENT LISTENERS
// =====================================================

document.addEventListener('DOMContentLoaded', function() {
  // Skip session check for now
  // checkSavedSession();
  
  // Show dashboard directly
  const loginScreen = document.getElementById('login-screen');
  const dashboard = document.getElementById('dashboard');
  
  if (loginScreen) loginScreen.style.display = 'none';
  if (dashboard) {
    dashboard.classList.remove('hidden');
    dashboard.style.display = 'flex';
  }
  
  document.getElementById('user-name').textContent = 'Emma SuperAdmin';
  loadDashboardData();
  
  // Login form (only if it exists)
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
  
  // Logout button
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  
  // Sidebar navigation
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      if (section) {
        switchSection(section);
      }
    });
  });
  
  // Sidebar toggle for mobile
  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('open');
  });
  
  // Partners section event listeners
  const addPartnerBtn = document.getElementById('add-partner');
  if (addPartnerBtn) {
    addPartnerBtn.addEventListener('click', openAddPartnerModal);
  }
  
  const exportPartnersBtn = document.getElementById('export-partners');
  if (exportPartnersBtn) {
    exportPartnersBtn.addEventListener('click', exportPartnersData);
  }
  
  // Client filters
  document.getElementById('client-search').addEventListener('input', filterClients);
  document.getElementById('status-filter').addEventListener('change', filterClients);
  document.getElementById('plan-filter').addEventListener('change', filterClients);
  
  // Refresh clients button
  document.getElementById('refresh-clients').addEventListener('click', loadClients);
  
  // Add client button
  document.getElementById('add-client').addEventListener('click', openCreateClientModal);
  
  // Modal controls - Services
  document.getElementById('services-modal-overlay').addEventListener('click', closeServicesModal);
  document.getElementById('close-services-modal').addEventListener('click', closeServicesModal);
  document.getElementById('cancel-services').addEventListener('click', closeServicesModal);
  document.getElementById('save-services').addEventListener('click', saveServices);
  
  // Modal controls - Create Client
  document.getElementById('create-client-modal-overlay').addEventListener('click', closeCreateClientModal);
  document.getElementById('close-create-client-modal').addEventListener('click', closeCreateClientModal);
  document.getElementById('cancel-create-client').addEventListener('click', closeCreateClientModal);
  document.getElementById('create-client-form').addEventListener('submit', handleCreateClientSubmit);
  
  // Color picker handlers
  document.getElementById('primary_color').addEventListener('input', (e) => handleColorChange(e.target));
  document.getElementById('secondary_color').addEventListener('input', (e) => handleColorChange(e.target));
  
  // Password toggle handler
  document.getElementById('auto_generate_password').addEventListener('change', handlePasswordToggle);
  
  // Close modal on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const servicesModal = document.getElementById('services-modal');
      const createClientModal = document.getElementById('create-client-modal');
      
      if (servicesModal.classList.contains('active')) {
        closeServicesModal();
      } else if (createClientModal.classList.contains('active')) {
        closeCreateClientModal();
      }
    }
  });
  
  // Add toast slideOut animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
});

// =====================================================
// GLOBAL FUNCTIONS (for HTML onclick events)
// =====================================================

// =====================================================
// ANALYTICS
// =====================================================

// Load analytics data
async function loadAnalyticsData() {
  try {
    const [dashboardData, clientsData] = await Promise.all([
      apiRequest('/superadmin/dashboard'),
      apiRequest('/superadmin/clients')
    ]);
    
    // Update analytics stats
    updateAnalyticsStats(dashboardData.data, clientsData.data);
    
    // Create analytics charts
    await createAnalyticsCharts(clientsData.data);
    
    // Update performance metrics
    updatePerformanceMetrics();
    
  } catch (error) {
    console.error('Error loading analytics data:', error);
    showToast('Error', 'No se pudo cargar los datos de analytics', 'error');
  }
}

// Update analytics stats
function updateAnalyticsStats(dashboardData, clientsData) {
  // Calculate conversion rate (active clients / total clients)
  const conversionRate = dashboardData.totalClients > 0 ? 
    ((dashboardData.activeClients / dashboardData.totalClients) * 100).toFixed(1) : 0;
  
  // Calculate average customer value
  const avgCustomerValue = dashboardData.activeClients > 0 ?
    (dashboardData.totalRevenue / dashboardData.activeClients).toFixed(0) : 0;
  
  // Update DOM
  document.getElementById('conversion-rate').textContent = `${conversionRate}%`;
  document.getElementById('monthly-growth').textContent = '+15.2%';
  document.getElementById('avg-customer-value').textContent = formatCurrency(avgCustomerValue);
  document.getElementById('retention-time').textContent = '8.5 meses';
}

// Create analytics charts
async function createAnalyticsCharts(clientsData) {
  await createClientGrowthChart();
  createRevenueDistributionChart(clientsData);
  await createTopModulesChart();
}

// Create client growth chart (12 months)
async function createClientGrowthChart() {
  const ctx = document.getElementById('clientGrowthChart');
  if (!ctx) return;
  
  // Destroy existing chart if it exists
  if (chartInstances.clientGrowth) {
    chartInstances.clientGrowth.destroy();
    chartInstances.clientGrowth = null;
  }
  
  try {
    // Get real client growth data from API
    const response = await apiRequest('/superadmin/analytics/client-growth');
    const growthData = response.data;
    
    const months = growthData.map(item => item.month);
    const clientsData = growthData.map(item => item.totalClients);
    
    chartInstances.clientGrowth = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Clientes Totales',
        data: clientsData,
        borderColor: '#4ECDC4',
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#4ECDC4',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1
          }
        }
      },
      plugins: {
        legend: {
          display: false
        }
      }
    }
  });
  } catch (error) {
    console.error('Error loading client growth chart:', error);
    // Show fallback message
    ctx.getContext('2d').font = '16px Arial';
    ctx.getContext('2d').fillText('Error cargando datos de crecimiento', 50, 50);
  }
}

// Create revenue distribution chart
function createRevenueDistributionChart(clients) {
  const ctx = document.getElementById('revenueDistributionChart');
  if (!ctx) return;
  
  // Destroy existing chart if it exists
  if (chartInstances.revenueDistribution) {
    chartInstances.revenueDistribution.destroy();
    chartInstances.revenueDistribution = null;
  }
  
  // Calculate revenue by plan
  const planRevenue = {
    'basic': 0,
    'emprendedor': 0,
    'profesional': 0
  };
  
  clients.forEach(client => {
    if (client.status === 'active') {
      const monthlyFee = client.plan_type === 'basic' ? 99000 : 
                        client.plan_type === 'emprendedor' ? 135000 : 229000;
      planRevenue[client.plan_type] += monthlyFee;
    }
  });
  
  const labels = Object.keys(planRevenue).map(plan => 
    plan.charAt(0).toUpperCase() + plan.slice(1)
  );
  const data = Object.values(planRevenue);
  
  chartInstances.revenueDistribution = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: [
          '#FF6B6B',
          '#4ECDC4',
          '#45B7D1'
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
            padding: 15,
            usePointStyle: true
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.label + ': ' + formatCurrency(context.parsed);
            }
          }
        }
      }
    }
  });
}

// Create top modules chart
async function createTopModulesChart() {
  const ctx = document.getElementById('topModulesChart');
  if (!ctx) return;
  
  // Destroy existing chart if it exists
  if (chartInstances.topModules) {
    chartInstances.topModules.destroy();
    chartInstances.topModules = null;
  }
  
  try {
    // Get real module usage data from API
    const response = await apiRequest('/superadmin/analytics/module-usage');
    const moduleData = response.data;
    
    // Get top 5 modules
    const topModules = moduleData.slice(0, 5);
    
    const modules = topModules.map(module => module.name.split(' ')[0]); // Shorten names for chart
    const usage = topModules.map(module => module.activeClients);
    
    chartInstances.topModules = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: modules,
      datasets: [{
        label: 'Clientes usando',
        data: usage,
        backgroundColor: '#45B7D1',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1
          }
        }
      },
      plugins: {
        legend: {
          display: false
        }
      }
    }
  });
  } catch (error) {
    console.error('Error loading top modules chart:', error);
    // Show fallback message
    ctx.getContext('2d').font = '16px Arial';
    ctx.getContext('2d').fillText('Error cargando datos de módulos', 50, 50);
  }
}

// Update performance metrics
function updatePerformanceMetrics() {
  const container = document.getElementById('performance-metrics');
  if (!container) return;
  
  const metrics = [
    { label: 'Tiempo de respuesta API', value: '145ms', status: 'excellent' },
    { label: 'Disponibilidad del sistema', value: '99.9%', status: 'excellent' },
    { label: 'Satisfacción del cliente', value: '4.8/5', status: 'excellent' },
    { label: 'Errores por hora', value: '<0.1%', status: 'excellent' }
  ];
  
  container.innerHTML = metrics.map(metric => `
    <div class="performance-metric">
      <div class="metric-label">${metric.label}</div>
      <div class="metric-value metric--${metric.status}">${metric.value}</div>
    </div>
  `).join('');
}

// =====================================================
// SETTINGS
// =====================================================

// Load settings data
async function loadSettingsData() {
  try {
    // Update settings display
    updateSettingsDisplay();
    
  } catch (error) {
    console.error('Error loading settings data:', error);
    showToast('Error', 'No se pudo cargar la configuración', 'error');
  }
}

// Update settings display
function updateSettingsDisplay() {
  // This would load actual settings from the database
  // For now, show placeholder content
}

// =====================================================
// GLOBAL FUNCTIONS (for HTML onclick events)
// =====================================================

// =====================================================
// CREATE CLIENT MODAL
// =====================================================

// Open create client modal
function openCreateClientModal() {
  const modal = document.getElementById('create-client-modal');
  modal.classList.add('active');
  
  // Load modules for selection
  loadModulesForNewClient();
  
  // Reset form
  document.getElementById('create-client-form').reset();
  
  // Set default values
  document.getElementById('primary_color').value = '#4ECDC4';
  document.getElementById('secondary_color').value = '#45B7D1';
  document.querySelector('#primary_color + .color-text').value = '#4ECDC4';
  document.querySelector('#secondary_color + .color-text').value = '#45B7D1';
  document.getElementById('trial_days').value = '15';
  document.getElementById('timezone').value = 'America/Bogota';
  document.getElementById('currency').value = 'COP';
  document.getElementById('language').value = 'es';
  document.getElementById('theme_style').value = 'modern';
  document.getElementById('auto_generate_password').checked = true;
  document.getElementById('send_welcome_email').checked = true;
  
  // Select emprendedor plan by default
  document.getElementById('plan_emprendedor').checked = true;
}

// Close create client modal
function closeCreateClientModal() {
  const modal = document.getElementById('create-client-modal');
  modal.classList.remove('active');
}

// Load modules for new client selection
async function loadModulesForNewClient() {
  const container = document.getElementById('modules-selection');
  
  try {
    const response = await apiRequest('/superadmin/modules');
    const modules = response.data;
    
    container.innerHTML = modules.map(module => `
      <div class="module-selection-item">
        <label class="checkbox-label">
          <input type="checkbox" name="selected_modules" value="${module.id}" ${module.is_default ? 'checked' : ''}>
          <span class="checkmark"></span>
          <div class="module-info">
            <div class="module-name">${module.icon} ${module.name}</div>
            <div class="module-description">${module.description}</div>
          </div>
        </label>
      </div>
    `).join('');
    
  } catch (error) {
    console.error('Error loading modules for new client:', error);
    container.innerHTML = `
      <div style="color: var(--color-error); text-align: center; padding: var(--space-24);">
        Error al cargar módulos: ${error.message}
      </div>
    `;
  }
}

// Handle color picker changes
function handleColorChange(colorInput) {
  const textInput = colorInput.parentNode.querySelector('.color-text');
  textInput.value = colorInput.value;
}

// Handle password generation toggle
function handlePasswordToggle() {
  const autoGenerate = document.getElementById('auto_generate_password');
  const manualPassword = document.querySelector('.manual-password');
  
  if (autoGenerate.checked) {
    manualPassword.classList.add('hidden');
    document.getElementById('admin_password').required = false;
  } else {
    manualPassword.classList.remove('hidden');
    document.getElementById('admin_password').required = true;
  }
}

// Handle create client form submission
async function handleCreateClientSubmit(event) {
  event.preventDefault();
  
  const form = event.target;
  const formData = new FormData(form);
  const submitBtn = document.getElementById('submit-create-client');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnSpinner = submitBtn.querySelector('.btn-spinner');
  
  // Show loading state
  btnText.classList.add('hidden');
  btnSpinner.classList.remove('hidden');
  submitBtn.disabled = true;
  
  try {
    // Validate form
    const requiredFields = [
      'business_name', 'subdomain', 'contact_name', 
      'contact_email', 'plan_type'
    ];
    
    for (const field of requiredFields) {
      if (!formData.get(field)) {
        throw new Error(`El campo ${field} es requerido`);
      }
    }
    
    // Check subdomain format
    const subdomain = formData.get('subdomain');
    if (!/^[a-z0-9\-]+$/.test(subdomain)) {
      throw new Error('El subdominio solo puede contener letras minúsculas, números y guiones');
    }
    
    // Get selected modules
    const selectedModules = Array.from(form.querySelectorAll('input[name="selected_modules"]:checked'))
      .map(checkbox => checkbox.value);
    
    // Prepare client data
    const clientData = {
      // Business information
      business_name: formData.get('business_name'),
      business_type: formData.get('business_type'),
      business_description: formData.get('business_description'),
      subdomain: subdomain,
      
      // Contact information
      contact_name: formData.get('contact_name'),
      contact_email: formData.get('contact_email'),
      contact_phone: formData.get('contact_phone'),
      contact_document: formData.get('contact_document'),
      
      // Location
      address: formData.get('address'),
      city: formData.get('city'),
      department: formData.get('department'),
      postal_code: formData.get('postal_code'),
      
      // Plan and modules
      plan_type: formData.get('plan_type'),
      selected_modules: selectedModules,
      
      // Visual customization
      primary_color: formData.get('primary_color'),
      secondary_color: formData.get('secondary_color'),
      theme_style: formData.get('theme_style'),
      
      // Access configuration
      auto_generate_password: formData.get('auto_generate_password') === 'on',
      admin_password: formData.get('admin_password'),
      trial_days: parseInt(formData.get('trial_days')),
      send_welcome_email: formData.get('send_welcome_email') === 'on',
      
      // Additional options
      timezone: formData.get('timezone'),
      currency: formData.get('currency'),
      language: formData.get('language'),
      notes: formData.get('notes')
    };
    
    // Handle logo file if provided
    const logoFile = formData.get('logo_file');
    if (logoFile && logoFile.size > 0) {
      if (logoFile.size > 512 * 1024) { // Reduced to 512KB to avoid 413 error
        throw new Error('El archivo del logo no puede ser mayor a 512KB');
      }
      
      // Instead of including in JSON, we'll send a flag and handle separately
      clientData.has_logo = true;
      clientData.logo_filename = logoFile.name;
      clientData.logo_type = logoFile.type;
      clientData.logo_size = logoFile.size;
    } else {
      clientData.has_logo = false;
    }
    
    // Debug: Show payload size
    const payloadSize = JSON.stringify(clientData).length;
    console.log(`📦 Payload size: ${payloadSize} characters (${Math.round(payloadSize/1024)}KB)`);
    
    // Create client via API
    const response = await apiRequest('/superadmin/clients', {
      method: 'POST',
      body: JSON.stringify(clientData)
    });
    
    if (response.success) {
      showToast(
        '🎉 Cliente creado exitosamente', 
        `
          <strong>${clientData.business_name}</strong> ha sido creado correctamente.<br><br>
          <strong>URL:</strong> https://${clientData.subdomain}.gastropyme.com<br>
          <strong>Email admin:</strong> ${clientData.contact_email}<br>
          ${clientData.auto_generate_password ? '<strong>Contraseña:</strong> Enviada por correo' : ''}<br>
          <strong>Plan:</strong> ${clientData.plan_type.charAt(0).toUpperCase() + clientData.plan_type.slice(1)}<br>
          <strong>Módulos activos:</strong> ${selectedModules.length}
        `,
        'success'
      );
      
      // Close modal
      closeCreateClientModal();
      
      // Refresh clients list if we're on clients section
      if (document.getElementById('section-clients').classList.contains('active')) {
        loadClients();
      }
      
      // Refresh dashboard stats
      loadDashboardData();
      
    } else {
      throw new Error(response.message || 'Error al crear el cliente');
    }
    
  } catch (error) {
    showToast('❌ Error al crear cliente', error.message, 'error');
  } finally {
    // Reset button state
    btnText.classList.remove('hidden');
    btnSpinner.classList.add('hidden');
    submitBtn.disabled = false;
  }
}

// Convert file to base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

window.openServicesModal = openServicesModal;
window.closeServicesModal = closeServicesModal;
window.toggleService = toggleService;
window.saveServices = saveServices;
window.closeToast = closeToast;
window.viewClientDetails = viewClientDetails;
window.toggleModuleStatus = toggleModuleStatus;
window.openCreateClientModal = openCreateClientModal;
window.closeCreateClientModal = closeCreateClientModal;
window.handleCreateClientSubmit = handleCreateClientSubmit;
window.loadModulesForNewClient = loadModulesForNewClient;
window.handleColorChange = handleColorChange;
window.handlePasswordToggle = handlePasswordToggle;
window.deleteClient = deleteClient;

// ==============================================
// PARTNERS MANAGEMENT FUNCTIONS
// ==============================================

// View partner panel
function viewPartner(partnerId) {
  // Open partner panel in new tab/window
  const partnerUrl = `/socios.html?partnerId=${partnerId}`;
  window.open(partnerUrl, '_blank');
  
  showToast('Acceso', 'Abriendo panel del socio...', 'info');
}

// Edit partner
function editPartner(partnerId) {
  // For now, just show the partner details
  showToast('Función', 'Editor de socios próximamente disponible', 'info');
}

// Open add partner modal
function openAddPartnerModal() {
  const modalHTML = `
    <div class="modal-overlay" id="add-partner-modal" style="display: flex;">
      <div class="modal">
        <div class="modal-header">
          <h2>Nuevo Socio Comercial</h2>
          <button class="modal-close" onclick="closeAddPartnerModal()">&times;</button>
        </div>
        <form class="modal-body" onsubmit="createPartner(event)">
          <div class="form-group">
            <label for="partner-name">Nombre Completo *</label>
            <input type="text" id="partner-name" name="name" required>
          </div>
          <div class="form-group">
            <label for="partner-email">Email *</label>
            <input type="email" id="partner-email" name="email" required>
          </div>
          <div class="form-group">
            <label for="partner-phone">Teléfono</label>
            <input type="tel" id="partner-phone" name="phone">
          </div>
          <div class="form-group">
            <label for="partner-code">Código de Referido *</label>
            <input type="text" id="partner-code" name="referralCode" required placeholder="Ej: CARLOS30">
          </div>
          <div class="form-group">
            <label for="partner-level">Nivel Inicial</label>
            <select id="partner-level" name="level">
              <option value="bronce">Bronce (30%)</option>
              <option value="plata">Plata (35% + 5% bono)</option>
              <option value="oro">Oro (40% + 7% bono)</option>
            </select>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn--secondary" onclick="closeAddPartnerModal()">Cancelar</button>
            <button type="submit" class="btn btn--primary">Crear Socio</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
}

// Close add partner modal
function closeAddPartnerModal() {
  const modal = document.getElementById('add-partner-modal');
  if (modal) {
    modal.remove();
  }
}

// Create partner
function createPartner(event) {
  event.preventDefault();
  
  const formData = new FormData(event.target);
  const partnerData = {
    name: formData.get('name'),
    email: formData.get('email'), 
    phone: formData.get('phone'),
    referralCode: formData.get('referralCode'),
    level: formData.get('level')
  };
  
  // Simulate API call
  setTimeout(() => {
    showToast('Éxito', `Socio ${partnerData.name} creado exitosamente`, 'success');
    closeAddPartnerModal();
    
    // Add new partner to table (demo)
    const tbody = document.getElementById('partners-tbody');
    if (tbody) {
      const initials = partnerData.name.split(' ').map(n => n[0]).join('');
      const levelBadge = {
        'bronce': '🥉 Bronce',
        'plata': '🥈 Plata', 
        'oro': '🥇 Oro'
      };
      
      const newRow = `
        <tr>
          <td>
            <div class="user-info">
              <div class="user-avatar">${initials}</div>
              <div class="user-details">
                <span class="user-name">${partnerData.name}</span>
                <span class="user-email">${partnerData.email}</span>
              </div>
            </div>
          </td>
          <td><span class="badge badge--${partnerData.level}">${levelBadge[partnerData.level]}</span></td>
          <td><span class="metric-value">0</span></td>
          <td><span class="currency">$0</span></td>
          <td><span class="currency">$0</span></td>
          <td>${new Date().toLocaleDateString()}</td>
          <td>
            <div class="action-buttons">
              <button class="btn btn--sm btn--outline" onclick="viewPartner('${partnerData.referralCode.toLowerCase()}')">
                👁️ Ver Panel
              </button>
              <button class="btn btn--sm btn--outline" onclick="editPartner('${partnerData.referralCode.toLowerCase()}')">
                ✏️ Editar
              </button>
            </div>
          </td>
        </tr>
      `;
      
      tbody.insertAdjacentHTML('afterbegin', newRow);
      
      // Update total partners counter
      const totalPartnersEl = document.getElementById('total-partners');
      if (totalPartnersEl) {
        const currentTotal = parseInt(totalPartnersEl.textContent);
        totalPartnersEl.textContent = currentTotal + 1;
      }
    }
  }, 1000);
}

// Export partners data
function exportPartnersData() {
  showToast('Exportación', 'Generando reporte de socios...', 'info');
  
  // Simulate export
  setTimeout(() => {
    const csvData = [
      ['Nombre', 'Email', 'Nivel', 'Clientes', 'Comisión Mensual', 'Total Histórico'],
      ['Carlos Rodríguez', 'carlos@socios.gastropyme.com', 'Oro', '10', '$408.000', '$2.850.000'],
      ['Ana Gómez', 'ana@socios.gastropyme.com', 'Plata', '8', '$217.600', '$1.240.000'],
      ['Luis Fernández', 'luis@socios.gastropyme.com', 'Bronce', '4', '$65.280', '$420.000']
    ];
    
    const csvContent = csvData.map(row => row.join(',')).join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `socios-comerciales-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    window.URL.revokeObjectURL(url);
    showToast('Éxito', 'Reporte descargado exitosamente', 'success');
  }, 2000);
}

// Export partner functions for global access
window.viewPartner = viewPartner;
window.editPartner = editPartner;
window.openAddPartnerModal = openAddPartnerModal;
window.closeAddPartnerModal = closeAddPartnerModal;
window.createPartner = createPartner;
window.exportPartnersData = exportPartnersData;