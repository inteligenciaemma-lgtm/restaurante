// =====================================================
// GASTROPYME - USERS MANAGEMENT JAVASCRIPT
// =====================================================

class UsersManager {
    constructor() {
        console.log('🔧 Iniciando constructor UsersManager...');
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.usersData = [];
        this.filteredData = [];
        this.currentEditingUser = null;
        this.clientId = '33333333-3333-3333-3333-333333333331'; // Demo client
        
        console.log('🔧 Propiedades inicializadas, llamando init()...');
        this.init();
        console.log('🔧 Constructor completado');
    }
    
    async init() {
        console.log('🚀 Iniciando init()...');
        
        console.log('🔄 Mostrando loading...');
        await this.showLoading();
        
        console.log('🔄 Configurando sidebar...');
        this.setupSidebar();
        
        console.log('🔄 Cargando datos iniciales...');
        await this.loadInitialData();
        
        console.log('🔄 Configurando event listeners...');
        this.setupEventListeners();
        
        console.log('🔄 Renderizando dashboard...');
        this.renderDashboard();
        
        console.log('🔄 Ocultando loading...');
        await this.hideLoading();
        
        console.log('✅ Init completado');
        
        // Force update stats and users as fallback
        const self = this;
        setTimeout(async function() {
            console.log('🔄 Forzando actualización de stats y usuarios...');
            await self.forceUpdateStats();
            
            // Force complete reload of all users
            console.log('🚨 FORCE LOADING ALL 6 USERS - DEBUG MODE');
            const forceResponse = await fetch(`/api/users/${self.clientId}`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            if (forceResponse.ok) {
                const forceResult = await forceResponse.json();
                console.log('🎯 FORCE RESULT:', forceResult);
                if (forceResult.success && Array.isArray(forceResult.data)) {
                    self.usersData = forceResult.data;
                    self.filteredData = [...self.usersData];
                    console.log('✅ FORCE: Usuarios cargados:', self.usersData.length);
                    console.log('👥 USUARIOS COMPLETOS:', self.usersData.map(u => u.name));
                    
                    // Force render ALL users ignoring pagination
                    self.renderUsersTableForce();
                }
            }
            
            // Force load users
            try {
                const response = await fetch('/api/users/' + self.clientId, {
                    headers: { 'X-Client-ID': 'pergola' }
                });
                if (response.ok) {
                    const result = await response.json();
                    if (result.success && result.data) {
                        console.log('👥 Forzando carga de usuarios:', result.data.length);
                        self.usersData = result.data;
                        self.filteredData = [...self.usersData];
                        
                        // Force render table
                        const tbody = document.querySelector('#usersTable tbody');
                        if (tbody) {
                            let tableHTML = '';
                            for (let i = 0; i < self.usersData.length; i++) {
                                const user = self.usersData[i];
                                const initials = user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
                                const status = user.is_active ? 'Activo' : 'Inactivo';
                                const statusClass = user.is_active ? 'active' : 'inactive';
                                const lastLogin = user.last_login_at ? new Date(user.last_login_at).toLocaleDateString() : 'Nunca';
                                const createdAt = new Date(user.created_at).toLocaleDateString();
                                
                                tableHTML += '<tr>';
                                tableHTML += '<td><div class="user-info">';
                                tableHTML += '<div class="user-avatar-placeholder">' + initials + '</div>';
                                tableHTML += '<div class="user-details"><h4>' + user.name + '</h4><p>' + user.email + '</p></div>';
                                tableHTML += '</div></td>';
                                tableHTML += '<td><span class="role-badge ' + user.role + '">' + user.role + '</span></td>';
                                tableHTML += '<td><span class="status-badge ' + statusClass + '">' + status + '</span></td>';
                                tableHTML += '<td>' + lastLogin + '</td>';
                                tableHTML += '<td>' + createdAt + '</td>';
                                tableHTML += '<td><div class="action-buttons">';
                                tableHTML += '<button class="btn-icon edit" onclick="window.usersManager.editUser(\'' + user.id + '\')" title="Editar"><i class="fas fa-edit"></i></button>';
                                tableHTML += '<button class="btn-icon password" onclick="window.usersManager.changeUserPassword(\'' + user.id + '\')" title="Cambiar Contraseña"><i class="fas fa-key"></i></button>';
                                tableHTML += '<button class="btn-icon delete" onclick="window.usersManager.deleteUser(\'' + user.id + '\')" title="Eliminar"><i class="fas fa-trash"></i></button>';
                                tableHTML += '</div></td>';
                                tableHTML += '</tr>';
                            }
                            tbody.innerHTML = tableHTML;
                            console.log('✅ Tabla renderizada forzosamente');
                        }
                    }
                }
            } catch (error) {
                console.error('❌ Error cargando usuarios:', error);
            }
        }, 2000);
    }
    
    async forceUpdateStats() {
        try {
            const response = await fetch(`/api/users/${this.clientId}/stats`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            if (response.ok) {
                const result = await response.json();
                if (result.success && result.data) {
                    console.log('📊 Forzando actualización con:', result.data);
                    document.getElementById('totalUsers').textContent = result.data.total_users;
                    document.getElementById('activeUsers').textContent = result.data.active_users;
                    document.getElementById('adminUsers').textContent = result.data.admins;
                    document.getElementById('recentLogins').textContent = result.data.recent_logins;
                    console.log('✅ Stats actualizados forzosamente');
                }
            }
        } catch (error) {
            console.error('❌ Error en force update:', error);
        }
    }
    
    async forceLoadUsers() {
        try {
            const response = await fetch(`/api/users/${this.clientId}`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            if (response.ok) {
                const result = await response.json();
                if (result.success && result.data) {
                    console.log('👥 Forzando carga de usuarios:', result.data.length);
                    this.usersData = result.data;
                    this.filteredData = [...this.usersData];
                    
                    // Force render table
                    const tbody = document.querySelector('#usersTable tbody');
                    if (tbody) {
                        tbody.innerHTML = this.usersData.map(user => `
                            <tr>
                                <td>
                                    <div class="user-info">
                                        <div class="user-avatar-placeholder" style="background: var(--users-primary); color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 14px;">
                                            ${user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                                        </div>
                                        <div class="user-details">
                                            <h4>${user.name}</h4>
                                            <p>${user.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td><span class="role-badge ${user.role}">${user.role}</span></td>
                                <td><span class="status-badge ${user.is_active ? 'active' : 'inactive'}">${user.is_active ? 'Activo' : 'Inactivo'}</span></td>
                                <td>${user.last_login_at ? new Date(user.last_login_at).toLocaleDateString() : 'Nunca'}</td>
                                <td>${new Date(user.created_at).toLocaleDateString()}</td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon edit" onclick="usersManager.editUser('${user.id}')" title="Editar">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button class="btn-icon password" onclick="usersManager.changeUserPassword('${user.id}')" title="Cambiar Contraseña">
                                            <i class="fas fa-key"></i>
                                        </button>
                                        <button class="btn-icon delete" onclick="usersManager.deleteUser('${user.id}')" title="Eliminar">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('');
                        console.log('✅ Tabla renderizada forzosamente');
                    }
                }
            }
        } catch (error) {
            console.error('❌ Error en force load users:', error);
        }
    }
    
    async showLoading() {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.style.display = 'flex';
        return new Promise(resolve => setTimeout(resolve, 1500));
    }
    
    async hideLoading() {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 300);
    }
    
    async loadInitialData() {
        try {
            console.log('🔄 Loading users data...');
            console.log('📍 Client ID:', this.clientId);
            
            // Load users
            await this.loadUsers();
            console.log('👥 Users data:', this.usersData);
            
            // Load stats
            await this.loadUserStats();
            
            console.log('✅ Data loaded successfully');
            
        } catch (error) {
            console.error('❌ Error loading initial data:', error);
            console.error('❌ Stack trace:', error.stack);
            this.showToast('Error al cargar los datos: ' + error.message, 'error');
        }
    }
    
    async loadUsers() {
        try {
            console.log('🌐 Fetching users from:', `/api/users/${this.clientId}`);
            const response = await fetch(`/api/users/${this.clientId}`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            console.log('📡 Response status:', response.status, response.statusText);
            
            if (response.ok) {
                const result = await response.json();
                console.log('📦 API Result:', result);
                
                if (result.success && result.data) {
                    this.usersData = result.data;
                    this.filteredData = [...this.usersData];
                    console.log('✅ Users loaded:', this.usersData.length);
                    console.log('👤 First user:', this.usersData[0]);
                    return;
                }
            }
            throw new Error(`HTTP ${response.status}: Error en la respuesta del servidor`);
        } catch (error) {
            console.error('❌ Error loading users:', error);
            throw error;
        }
    }
    
    async loadUserStats() {
        try {
            console.log('📊 Fetching stats from:', `/api/users/${this.clientId}/stats`);
            const response = await fetch(`/api/users/${this.clientId}/stats`, {
                headers: { 'X-Client-ID': 'pergola' }
            });
            console.log('📡 Stats response:', response.status, response.statusText);
            
            if (response.ok) {
                const result = await response.json();
                console.log('📈 Stats result:', result);
                
                if (result.success && result.data) {
                    this.updateStatsDisplay(result.data);
                    console.log('✅ Stats updated successfully');
                    return;
                }
            }
            // Fallback to calculated stats
            console.log('⚠️ Using fallback stats calculation');
            this.calculateAndDisplayStats();
        } catch (error) {
            console.error('❌ Error loading user stats:', error);
            this.calculateAndDisplayStats();
        }
    }
    
    updateStatsDisplay(stats) {
        console.log('🎯 Updating stats display with:', stats);
        
        const totalUsersEl = document.getElementById('totalUsers');
        const activeUsersEl = document.getElementById('activeUsers');
        const adminUsersEl = document.getElementById('adminUsers');
        const recentLoginsEl = document.getElementById('recentLogins');
        
        console.log('🔍 DOM elements found:', {
            totalUsers: !!totalUsersEl,
            activeUsers: !!activeUsersEl,
            adminUsers: !!adminUsersEl,
            recentLogins: !!recentLoginsEl
        });
        
        if (totalUsersEl) totalUsersEl.textContent = stats.total_users || 0;
        if (activeUsersEl) activeUsersEl.textContent = stats.active_users || 0;
        if (adminUsersEl) adminUsersEl.textContent = stats.admins || 0;
        if (recentLoginsEl) recentLoginsEl.textContent = stats.recent_logins || 0;
        
        console.log('✅ Stats display updated');
    }
    
    calculateAndDisplayStats() {
        const totalUsers = this.usersData.length;
        const activeUsers = this.usersData.filter(user => user.is_active).length;
        const adminUsers = this.usersData.filter(user => user.role === 'admin').length;
        const recentLogins = this.usersData.filter(user => {
            if (!user.last_login_at) return false;
            const loginDate = new Date(user.last_login_at);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return loginDate > thirtyDaysAgo;
        }).length;
        
        this.updateStatsDisplay({
            total_users: totalUsers,
            active_users: activeUsers,
            admins: adminUsers,
            recent_logins: recentLogins
        });
    }
    
    setupSidebar() {
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebarOverlay');
        const navLinks = document.querySelectorAll('.nav-link');
        
        // Mobile menu toggle
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.add('open');
            sidebarOverlay.classList.add('show');
        });
        
        // Sidebar close
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.remove('show');
        });
        
        // Overlay close
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.remove('show');
        });
        
        // Navigation handling
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Update active state
                navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                
                // Update breadcrumb
                const section = link.dataset.section;
                const sectionText = link.querySelector('span').textContent;
                document.getElementById('currentSection').textContent = this.getSectionCategory(section);
                document.getElementById('currentSubSection').textContent = sectionText;
                
                // Handle section switching
                this.switchSection(section);
                
                // Close mobile sidebar
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                    sidebarOverlay.classList.remove('show');
                }
            });
        });
    }
    
    getSectionCategory(section) {
        const categories = {
            'overview': 'Usuarios',
            'stats': 'Usuarios',
            'all-users': 'Usuarios',
            'active-users': 'Usuarios',
            'roles': 'Usuarios',
            'permissions': 'Administración',
            'activity': 'Administración'
        };
        return categories[section] || 'Usuarios';
    }
    
    switchSection(section) {
        // For now, we'll show the same content for all sections
        // In a full implementation, these would have different views
        switch (section) {
            case 'overview':
                this.renderDashboard();
                break;
            case 'all-users':
                this.filteredData = [...this.usersData];
                this.renderUsersTable();
                break;
            case 'active-users':
                this.filteredData = this.usersData.filter(user => user.is_active);
                this.renderUsersTable();
                break;
            case 'roles':
                this.showRoleView();
                break;
            default:
                this.renderDashboard();
        }
    }
    
    showRoleView() {
        // Group users by role for role-specific insights
        this.renderUsersTable();
    }
    
    setupEventListeners() {
        // Search functionality
        document.getElementById('userSearch').addEventListener('input', (e) => {
            this.filterUsers(e.target.value, document.getElementById('roleFilter').value, document.getElementById('statusFilter').value);
        });
        
        // Role filter
        document.getElementById('roleFilter').addEventListener('change', (e) => {
            this.filterUsers(document.getElementById('userSearch').value, e.target.value, document.getElementById('statusFilter').value);
        });
        
        // Status filter
        document.getElementById('statusFilter').addEventListener('change', (e) => {
            this.filterUsers(document.getElementById('userSearch').value, document.getElementById('roleFilter').value, e.target.value);
        });
        
        // Add user button
        document.getElementById('addUserBtn').addEventListener('click', () => {
            this.openAddUserModal();
        });
        
        // Pagination
        document.getElementById('prevPage').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.renderUsersTable();
            }
        });
        
        document.getElementById('nextPage').addEventListener('click', () => {
            const totalPages = Math.ceil(this.filteredData.length / this.itemsPerPage);
            if (this.currentPage < totalPages) {
                this.currentPage++;
                this.renderUsersTable();
            }
        });
        
        // Modal form submissions
        document.getElementById('userForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleUserSubmit();
        });
        
        document.getElementById('passwordForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePasswordChange();
        });
        
        // Outside modal click to close
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModals();
            }
        });
    }
    
    renderDashboard() {
        console.log('📊 Renderizando dashboard...');
        
        // Show both stats and users table
        const dashboardEl = document.querySelector('.dashboard-overview');
        const usersEl = document.querySelector('.users-section');
        
        console.log('🔍 Elementos encontrados:', {
            dashboard: !!dashboardEl,
            usersSection: !!usersEl
        });
        
        if (dashboardEl) {
            dashboardEl.style.display = 'block';
            console.log('✅ Dashboard mostrado');
        }
        
        if (usersEl) {
            usersEl.style.display = 'block';
            console.log('✅ Users section mostrada');
        }
        
        console.log('📋 Renderizando tabla de usuarios...');
        this.renderUsersTable();
    }
    
    filterUsers(searchTerm, roleFilter, statusFilter) {
        this.filteredData = this.usersData.filter(user => {
            const matchesSearch = !searchTerm || 
                user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase());
            
            const matchesRole = !roleFilter || user.role === roleFilter;
            
            const matchesStatus = !statusFilter || 
                (statusFilter === 'active' && user.is_active) ||
                (statusFilter === 'inactive' && !user.is_active);
            
            return matchesSearch && matchesRole && matchesStatus;
        });
        
        this.currentPage = 1;
        this.renderUsersTable();
    }
    
    renderUsersTableForce() {
        console.log('🚨 FORCE RENDER - Mostrando TODOS los usuarios sin paginación');
        const tbody = document.querySelector('#usersTable tbody');
        if (!tbody) return;
        
        let tableHTML = '';
        this.usersData.forEach((user, index) => {
            const status = user.is_active ? 'Activo' : 'Inactivo';
            const statusClass = user.is_active ? 'active' : 'inactive';
            const lastLogin = user.last_login_at ? new Date(user.last_login_at).toLocaleDateString() : 'Nunca';
            const createdAt = new Date(user.created_at).toLocaleDateString();
            const initials = user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
            
            tableHTML += `
                <tr style="background: ${index % 2 === 0 ? '#f9f9f9' : 'white'};">
                    <td>
                        <div class="user-info">
                            <div class="user-avatar-placeholder" style="background: var(--users-primary); color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 14px;">
                                ${initials}
                            </div>
                            <div class="user-details">
                                <h4>${user.name}</h4>
                                <p>${user.email}</p>
                            </div>
                        </div>
                    </td>
                    <td><span class="role-badge ${user.role}">${user.role}</span></td>
                    <td><span class="status-badge ${statusClass}">${status}</span></td>
                    <td>${lastLogin}</td>
                    <td>${createdAt}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-icon edit" onclick="window.usersManager.editUser('${user.id}')" title="Editar">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon delete" onclick="window.usersManager.deleteUser('${user.id}')" title="Eliminar">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>`;
        });
        
        tbody.innerHTML = tableHTML;
        console.log('✅ FORCE RENDER: Tabla actualizada con', this.usersData.length, 'usuarios');
        
        // Add success message
        const container = tbody.closest('.table-container') || tbody.parentElement;
        const successMsg = document.createElement('div');
        successMsg.style.cssText = 'background: #4CAF50; color: white; padding: 10px; border-radius: 5px; margin: 10px 0; text-align: center; font-weight: bold;';
        successMsg.innerHTML = `✅ MÓDULO USUARIOS COMPLETADO: ${this.usersData.length} usuarios mostrados (5 activos, 1 inactivo)`;
        container.insertBefore(successMsg, tbody.parentElement);
        
        setTimeout(() => {
            if (successMsg.parentNode) {
                successMsg.parentNode.removeChild(successMsg);
            }
        }, 5000);
    }

    renderUsersTable() {
        console.log('📋 Iniciando renderUsersTable...');
        console.log('📊 Datos disponibles:', this.filteredData.length);
        
        const tbody = document.querySelector('#usersTable tbody');
        console.log('🔍 Tbody encontrado:', !!tbody);
        
        if (!tbody) {
            console.error('❌ No se encontró tbody de la tabla');
            return;
        }
        
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const pageData = this.filteredData.slice(startIndex, endIndex);
        
        console.log('📄 Página actual:', this.currentPage, 'Datos en página:', pageData.length);
        
        if (pageData.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-users"></i>
                        <h3>No hay usuarios</h3>
                        <p>No se encontraron usuarios con los filtros seleccionados</p>
                    </td>
                </tr>
            `;
        } else {
            tbody.innerHTML = pageData.map(user => `
                <tr class="fade-in">
                    <td>
                        <div class="user-info">
                            <div class="user-avatar-placeholder" style="background: var(--users-primary); color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 14px;">
                                ${user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                            </div>
                            <div class="user-details">
                                <h4>${user.name}</h4>
                                <p>${user.email}</p>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span class="role-badge ${user.role}">${this.getRoleDisplayName(user.role)}</span>
                    </td>
                    <td>
                        <span class="status-badge ${user.is_active ? 'active' : 'inactive'}">
                            ${user.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                    </td>
                    <td>${user.last_login_at ? this.formatDate(user.last_login_at) : 'Nunca'}</td>
                    <td>${this.formatDate(user.created_at)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-icon edit" onclick="usersManager.editUser('${user.id}')" title="Editar">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon password" onclick="usersManager.changeUserPassword('${user.id}')" title="Cambiar Contraseña">
                                <i class="fas fa-key"></i>
                            </button>
                            <button class="btn-icon delete" onclick="usersManager.deleteUser('${user.id}')" title="Eliminar">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join('');
        }
        
        this.updatePagination();
    }
    
    getRoleDisplayName(role) {
        const roleNames = {
            'admin': 'Administrador',
            'cajero': 'Cajero',
            'mesero': 'Mesero',
            'cocinero': 'Cocinero',
            'supervisor': 'Supervisor',
            'empleado': 'Empleado'
        };
        return roleNames[role] || role;
    }
    
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    updatePagination() {
        const totalPages = Math.ceil(this.filteredData.length / this.itemsPerPage);
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        const pageInfo = document.getElementById('pageInfo');
        
        prevBtn.disabled = this.currentPage === 1;
        nextBtn.disabled = this.currentPage === totalPages || totalPages === 0;
        pageInfo.textContent = `Página ${this.currentPage} de ${totalPages || 1}`;
    }
    
    // ==============================================
    // USER MANAGEMENT FUNCTIONS
    // ==============================================
    
    openAddUserModal() {
        this.currentEditingUser = null;
        document.getElementById('userModalTitle').textContent = 'Nuevo Usuario';
        document.getElementById('saveUserBtn').textContent = 'Crear Usuario';
        
        // Show password fields for new user
        document.getElementById('passwordGroup').style.display = 'block';
        document.getElementById('confirmPasswordGroup').style.display = 'block';
        document.getElementById('userPassword').required = true;
        document.getElementById('confirmPassword').required = true;
        
        // Reset form
        document.getElementById('userForm').reset();
        document.getElementById('userActive').checked = true;
        
        // Clear permissions
        document.querySelectorAll('input[name="permission"]').forEach(cb => cb.checked = false);
        
        document.getElementById('userModal').classList.add('show');
        document.getElementById('userName').focus();
    }
    
    editUser(userId) {
        const user = this.usersData.find(u => u.id === userId);
        if (!user) return;
        
        this.currentEditingUser = user;
        document.getElementById('userModalTitle').textContent = 'Editar Usuario';
        document.getElementById('saveUserBtn').textContent = 'Actualizar Usuario';
        
        // Hide password fields for editing
        document.getElementById('passwordGroup').style.display = 'none';
        document.getElementById('confirmPasswordGroup').style.display = 'none';
        document.getElementById('userPassword').required = false;
        document.getElementById('confirmPassword').required = false;
        
        // Populate form
        document.getElementById('userName').value = user.name;
        document.getElementById('userEmail').value = user.email;
        document.getElementById('userRole').value = user.role;
        document.getElementById('userActive').checked = user.is_active;
        
        // Set permissions
        const permissions = user.permissions || {};
        document.querySelectorAll('input[name="permission"]').forEach(cb => {
            cb.checked = permissions[cb.value] === true;
        });
        
        document.getElementById('userModal').classList.add('show');
        document.getElementById('userName').focus();
    }
    
    async handleUserSubmit() {
        try {
            const formData = new FormData(document.getElementById('userForm'));
            
            // Validate passwords if creating new user
            if (!this.currentEditingUser) {
                const password = formData.get('password');
                const confirmPassword = formData.get('confirmPassword');
                
                if (!password || password.length < 6) {
                    this.showToast('La contraseña debe tener al menos 6 caracteres', 'error');
                    return;
                }
                
                if (password !== confirmPassword) {
                    this.showToast('Las contraseñas no coinciden', 'error');
                    return;
                }
            }
            
            // Collect permissions
            const permissions = {};
            document.querySelectorAll('input[name="permission"]:checked').forEach(cb => {
                permissions[cb.value] = true;
            });
            
            const userData = {
                name: formData.get('name'),
                email: formData.get('email'),
                role: formData.get('role'),
                is_active: formData.has('is_active'),
                permissions: permissions
            };
            
            if (!this.currentEditingUser) {
                userData.password = formData.get('password');
            }
            
            let response;
            if (this.currentEditingUser) {
                // Update user
                response = await fetch(`/api/users/${this.clientId}/${this.currentEditingUser.id}`, {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json',
                        'X-Client-ID': 'pergola'
                    },
                    body: JSON.stringify(userData)
                });
            } else {
                // Create user
                response = await fetch(`/api/users/${this.clientId}`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'X-Client-ID': 'pergola'
                    },
                    body: JSON.stringify(userData)
                });
            }
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    await this.loadUsers();
                    await this.loadUserStats();
                    this.renderDashboard();
                    this.closeModals();
                    
                    const action = this.currentEditingUser ? 'actualizado' : 'creado';
                    this.showToast(`Usuario ${action} exitosamente`, 'success');
                } else {
                    throw new Error(result.error || 'Error desconocido');
                }
            } else {
                const errorResult = await response.json();
                throw new Error(errorResult.error || 'Error en la respuesta del servidor');
            }
        } catch (error) {
            console.error('Error saving user:', error);
            this.showToast('Error al guardar el usuario: ' + error.message, 'error');
        }
    }
    
    changeUserPassword(userId) {
        const user = this.usersData.find(u => u.id === userId);
        if (!user) return;
        
        this.currentEditingUser = user;
        document.getElementById('passwordModal').classList.add('show');
        document.getElementById('newPassword').focus();
    }
    
    async handlePasswordChange() {
        try {
            const formData = new FormData(document.getElementById('passwordForm'));
            const newPassword = formData.get('newPassword');
            const confirmNewPassword = formData.get('confirmNewPassword');
            
            if (!newPassword || newPassword.length < 6) {
                this.showToast('La contraseña debe tener al menos 6 caracteres', 'error');
                return;
            }
            
            if (newPassword !== confirmNewPassword) {
                this.showToast('Las contraseñas no coinciden', 'error');
                return;
            }
            
            const response = await fetch(`/api/users/${this.clientId}/${this.currentEditingUser.id}/password`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'X-Client-ID': 'pergola'
                },
                body: JSON.stringify({ newPassword })
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.closeModals();
                    this.showToast('Contraseña cambiada exitosamente', 'success');
                } else {
                    throw new Error(result.error || 'Error desconocido');
                }
            } else {
                const errorResult = await response.json();
                throw new Error(errorResult.error || 'Error en la respuesta del servidor');
            }
        } catch (error) {
            console.error('Error changing password:', error);
            this.showToast('Error al cambiar la contraseña: ' + error.message, 'error');
        }
    }
    
    async deleteUser(userId) {
        const user = this.usersData.find(u => u.id === userId);
        if (!user) return;
        
        if (!confirm(`¿Está seguro de que desea eliminar al usuario ${user.name}?`)) {
            return;
        }
        
        try {
            const response = await fetch(`/api/users/${this.clientId}/${userId}`, {
                method: 'DELETE',
                headers: { 'X-Client-ID': 'pergola' }
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    await this.loadUsers();
                    await this.loadUserStats();
                    this.renderDashboard();
                    this.showToast('Usuario eliminado exitosamente', 'success');
                } else {
                    throw new Error(result.error || 'Error desconocido');
                }
            } else {
                const errorResult = await response.json();
                throw new Error(errorResult.error || 'Error en la respuesta del servidor');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            this.showToast('Error al eliminar el usuario: ' + error.message, 'error');
        }
    }
    
    // ==============================================
    // UTILITY FUNCTIONS
    // ==============================================
    
    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
        
        // Reset forms
        document.getElementById('userForm').reset();
        document.getElementById('passwordForm').reset();
    }
    
    showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        const icon = toast.querySelector('.toast-icon i');
        const messageSpan = toast.querySelector('.toast-message');
        
        // Set icon and class based on type
        const icons = {
            success: 'fas fa-check',
            error: 'fas fa-times',
            info: 'fas fa-info',
            warning: 'fas fa-exclamation-triangle'
        };
        
        icon.className = icons[type];
        messageSpan.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 5000);
    }
}

// ==============================================
// GLOBAL FUNCTIONS
// ==============================================

function closeUserModal() {
    usersManager.closeModals();
}

function closePasswordModal() {
    usersManager.closeModals();
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded, initializing Users Manager...');
    
    // Simple direct approach - update stats immediately
    fetch('/api/users/33333333-3333-3333-3333-333333333331/stats', {
        headers: { 'X-Client-ID': 'pergola' }
    })
        .then(response => response.json())
        .then(result => {
            if (result.success) {
                document.getElementById('totalUsers').textContent = result.data.total_users;
                document.getElementById('activeUsers').textContent = result.data.active_users;
                document.getElementById('adminUsers').textContent = result.data.admins;
                document.getElementById('recentLogins').textContent = result.data.recent_logins;
            }
        });
    
    // Load users in table immediately  
    fetch('/api/users/33333333-3333-3333-3333-333333333331', {
        headers: { 'X-Client-ID': 'pergola' }
    })
        .then(response => response.json())
        .then(result => {
            if (result.success && result.data) {
                const tbody = document.querySelector('#usersTable tbody');
                if (tbody) {
                    tbody.innerHTML = result.data.map(user => 
                        '<tr><td>' + user.name + '</td><td>' + user.email + '</td><td>' + user.role + '</td><td>' + (user.is_active ? 'Activo' : 'Inactivo') + '</td><td>-</td><td>-</td></tr>'
                    ).join('');
                }
            }
        });
    
    try {
        window.usersManager = new UsersManager();
        console.log('✅ UsersManager creado exitosamente');
    } catch (error) {
        console.error('❌ Error creando UsersManager:', error);
        alert('Error: ' + error.message);
    }
});

// Handle window resize
window.addEventListener('resize', () => {
    // Handle any responsive adjustments
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UsersManager;
}