// =====================================================
// GESTIÓN DE USUARIOS - JAVASCRIPT COMPLETO
// =====================================================

class UsersSystem {
    constructor() {
        this.clientId = '33333333-3333-3333-3333-333333333331';
        this.users = [];
        this.filteredUsers = [];
        this.selectedUser = null;
        this.isEditMode = false;
        this.stats = {
            total: 0,
            active: 0,
            roles: {},
            avgPermissions: 0
        };
        
        this.roleHierarchy = {
            admin: ['pos', 'users', 'inventory', 'reports', 'cash', 'tables'],
            manager: ['pos', 'inventory', 'reports', 'cash', 'tables'],
            mesero: ['pos', 'tables'],
            cajero: ['pos', 'cash'],
            employee: ['pos']
        };
        
        this.init();
    }
    
    async init() {
        await this.showLoading();
        this.setupEventListeners();
        await this.loadData();
        this.renderData();
        await this.hideLoading();
    }
    
    async showLoading() {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.remove('hidden');
        }
        return new Promise(resolve => setTimeout(resolve, 1000));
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
                this.showUserModal();
            }
        });
    }
    
    async loadData() {
        try {
            console.log('👥 Loading users data...');
            
            const response = await fetch(`/api/users/${this.clientId}`);
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.users = result.data || [];
                    this.filteredUsers = [...this.users];
                    this.calculateStats();
                    console.log('✅ Users data loaded successfully:', this.users.length, 'users');
                } else {
                    throw new Error(result.message || 'Error en la respuesta del servidor');
                }
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
        } catch (error) {
            console.error('❌ Error loading users data:', error);
            this.showToast('Error al cargar datos de usuarios', 'error');
            
            // Fallback to empty data
            this.users = [];
            this.filteredUsers = [];
            this.calculateStats();
        }
    }
    
    calculateStats() {
        this.stats = {
            total: this.users.length,
            active: this.users.filter(u => u.is_active).length,
            roles: {},
            avgPermissions: 0
        };
        
        // Calculate role distribution
        this.users.forEach(user => {
            if (this.stats.roles[user.role]) {
                this.stats.roles[user.role]++;
            } else {
                this.stats.roles[user.role] = 1;
            }
        });
        
        // Calculate average permissions
        let totalPermissions = 0;
        this.users.forEach(user => {
            const permissions = user.permissions || {};
            totalPermissions += Object.keys(permissions).filter(p => permissions[p]).length;
        });
        
        this.stats.avgPermissions = this.users.length > 0 ? 
            Math.round(totalPermissions / this.users.length) : 0;
    }
    
    renderData() {
        this.updateStats();
        this.renderUsersList();
    }
    
    updateStats() {
        // Update stats cards
        document.getElementById('total-users').textContent = this.stats.total;
        document.getElementById('active-users').textContent = this.stats.active;
        document.getElementById('total-roles').textContent = Object.keys(this.stats.roles).length;
        document.getElementById('avg-permissions').textContent = this.stats.avgPermissions;
        
        // Update users count
        document.getElementById('users-count').textContent = `${this.stats.total} usuarios`;
        
        // Update percentage
        const activePercentage = this.stats.total > 0 ? 
            Math.round((this.stats.active / this.stats.total) * 100) : 0;
        document.getElementById('active-percentage').textContent = `${activePercentage}%`;
        
        // Update roles breakdown
        const rolesText = Object.keys(this.stats.roles).map(role => 
            this.formatRoleName(role)).join(', ');
        document.getElementById('roles-breakdown').textContent = rolesText || 'Sin roles';
        
        // Update permissions detail
        document.getElementById('permissions-detail').textContent = 'POS, Inventario, Usuarios';
        
        // Update change indicator
        document.getElementById('users-change').textContent = '+0';
    }
    
    renderUsersList() {
        const usersList = document.getElementById('users-list');
        
        if (this.filteredUsers.length === 0) {
            usersList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👥</div>
                    <p>No hay usuarios que mostrar</p>
                    <button class="btn btn-primary" onclick="usuarios.showUserModal()" style="margin-top: 1rem;">
                        + Crear Primer Usuario
                    </button>
                </div>
            `;
            return;
        }
        
        usersList.innerHTML = this.filteredUsers.map(user => `
            <div class="user-item ${this.selectedUser?.id === user.id ? 'selected' : ''}" 
                 onclick="usuarios.selectUser('${user.id}')">
                <div class="user-avatar">
                    ${this.getInitials(user.name)}
                </div>
                <div class="user-info">
                    <div class="user-name">${user.name}</div>
                    <div class="user-details">
                        <span>${user.email}</span>
                        <span class="role-badge ${user.role}">${this.formatRoleName(user.role)}</span>
                    </div>
                </div>
                <div class="user-status">
                    <span class="status-badge ${user.is_active ? 'active' : 'inactive'}">
                        ${user.is_active ? '✅ Activo' : '❌ Inactivo'}
                    </span>
                </div>
            </div>
        `).join('');
    }
    
    selectUser(userId) {
        this.selectedUser = this.users.find(u => u.id === userId);
        
        // Update selection in list
        document.querySelectorAll('.user-item').forEach(item => {
            item.classList.remove('selected');
        });
        event.currentTarget.classList.add('selected');
        
        // Show user details
        this.showUserDetails();
    }
    
    showUserDetails() {
        if (!this.selectedUser) return;
        
        const user = this.selectedUser;
        const detailsTitle = document.getElementById('details-title');
        const detailsActions = document.getElementById('details-actions');
        const detailsContent = document.getElementById('user-details-content');
        
        detailsTitle.textContent = `👤 ${user.name}`;
        detailsActions.style.display = 'flex';
        
        const permissions = user.permissions || {};
        const permissionsList = Object.entries(permissions)
            .filter(([key, value]) => value)
            .map(([key]) => key);
        
        const createdDate = new Date(user.created_at).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        const updatedDate = new Date(user.updated_at).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        detailsContent.innerHTML = `
            <div class="user-profile">
                <div class="profile-avatar">
                    ${this.getInitials(user.name)}
                </div>
                <div class="profile-name">${user.name}</div>
                <div class="profile-email">${user.email}</div>
                <div class="profile-badges">
                    <span class="role-badge ${user.role}">${this.formatRoleName(user.role)}</span>
                    <span class="status-badge ${user.is_active ? 'active' : 'inactive'}">
                        ${user.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                </div>
            </div>
            
            <div class="info-sections">
                <div class="info-section">
                    <div class="section-title">
                        📋 Información General
                    </div>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="info-label">ID de Usuario</span>
                            <span class="info-value">${user.id}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Rol</span>
                            <span class="info-value">${this.formatRoleName(user.role)}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Estado</span>
                            <span class="info-value">${user.is_active ? '✅ Activo' : '❌ Inactivo'}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Último Login</span>
                            <span class="info-value">${user.last_login_at ? 
                                new Date(user.last_login_at).toLocaleString('es-ES') : 'Nunca'}</span>
                        </div>
                    </div>
                </div>
                
                <div class="info-section">
                    <div class="section-title">
                        🔐 Permisos
                    </div>
                    <div class="permissions-list">
                        ${this.getAllPermissions().map(perm => `
                            <div class="permission-badge ${permissionsList.includes(perm.key) ? 'granted' : ''}">
                                ${perm.icon} ${perm.name}
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="info-section">
                    <div class="section-title">
                        📅 Fechas
                    </div>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="info-label">Creado</span>
                            <span class="info-value">${createdDate}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Última Actualización</span>
                            <span class="info-value">${updatedDate}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    filterUsers() {
        const roleFilter = document.getElementById('role-filter').value;
        const statusFilter = document.getElementById('status-filter').value;
        
        this.filteredUsers = this.users.filter(user => {
            let matchesRole = !roleFilter || user.role === roleFilter;
            let matchesStatus = true;
            
            if (statusFilter === 'active') {
                matchesStatus = user.is_active;
            } else if (statusFilter === 'inactive') {
                matchesStatus = !user.is_active;
            }
            
            return matchesRole && matchesStatus;
        });
        
        // Clear selection if filtered user is not visible
        if (this.selectedUser && !this.filteredUsers.find(u => u.id === this.selectedUser.id)) {
            this.selectedUser = null;
            document.getElementById('details-title').textContent = '👤 Selecciona un Usuario';
            document.getElementById('details-actions').style.display = 'none';
            document.getElementById('user-details-content').innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👤</div>
                    <p>Selecciona un usuario de la lista para ver sus detalles</p>
                </div>
            `;
        }
        
        this.renderUsersList();
    }
    
    showUserModal(userId = null) {
        this.isEditMode = !!userId;
        const user = userId ? this.users.find(u => u.id === userId) : null;
        
        const modal = document.getElementById('user-modal');
        const title = document.getElementById('user-modal-title');
        const submitBtn = document.getElementById('user-submit-btn');
        const form = document.getElementById('user-form');
        
        title.textContent = this.isEditMode ? '✏️ Editar Usuario' : '👤 Nuevo Usuario';
        submitBtn.innerHTML = this.isEditMode ? '💾 Actualizar Usuario' : '💾 Crear Usuario';
        
        // Reset form
        form.reset();
        
        if (this.isEditMode && user) {
            document.getElementById('user-name').value = user.name;
            document.getElementById('user-email').value = user.email;
            document.getElementById('user-role').value = user.role;
            document.getElementById('user-status').value = user.is_active.toString();
            
            // Set permissions
            const permissions = user.permissions || {};
            document.querySelectorAll('input[name="permissions"]').forEach(checkbox => {
                checkbox.checked = !!permissions[checkbox.value];
            });
            
            // Hide password section for edit mode
            document.getElementById('password-section').style.display = 'block';
            document.getElementById('user-password').required = false;
        } else {
            // Show password section for new user
            document.getElementById('password-section').style.display = 'block';
            document.getElementById('user-password').required = true;
        }
        
        this.updatePermissionOptions();
        modal.classList.add('show');
    }
    
    showEditModal() {
        if (this.selectedUser) {
            this.showUserModal(this.selectedUser.id);
        }
    }
    
    updatePermissionOptions() {
        const selectedRole = document.getElementById('user-role').value;
        const rolePermissions = this.roleHierarchy[selectedRole] || [];
        
        // Update permissions based on role
        document.querySelectorAll('input[name="permissions"]').forEach(checkbox => {
            const permissionKey = checkbox.value;
            
            if (selectedRole === 'admin') {
                // Admin has all permissions
                checkbox.checked = true;
                checkbox.disabled = true;
            } else if (rolePermissions.includes(permissionKey)) {
                // Role has this permission by default
                checkbox.checked = true;
                checkbox.disabled = false;
            } else {
                // Permission not included in role
                checkbox.checked = false;
                checkbox.disabled = false;
            }
        });
    }
    
    async handleUserSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.target);
        
        // Collect permissions
        const permissions = {};
        document.querySelectorAll('input[name="permissions"]:checked').forEach(checkbox => {
            permissions[checkbox.value] = true;
        });
        
        const userData = {
            name: formData.get('name'),
            email: formData.get('email'),
            role: formData.get('role'),
            is_active: formData.get('is_active') === 'true',
            permissions: permissions
        };
        
        // Add password if provided
        const password = formData.get('password');
        if (password && password.trim()) {
            userData.password = password;
        }
        
        try {
            let response;
            let message;
            
            if (this.isEditMode) {
                // Update existing user
                response = await fetch(`/api/users/${this.clientId}/${this.selectedUser.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(userData)
                });
                message = 'Usuario actualizado exitosamente';
            } else {
                // Create new user
                if (!password || password.length < 6) {
                    this.showToast('La contraseña debe tener al menos 6 caracteres', 'warning');
                    return;
                }
                
                response = await fetch(`/api/users/${this.clientId}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(userData)
                });
                message = 'Usuario creado exitosamente';
            }
            
            const result = await response.json();
            
            if (result.success) {
                this.closeModal('user-modal');
                await this.refreshData();
                this.showToast(message, 'success');
                
                // Select the new/updated user
                if (result.data) {
                    this.selectUser(result.data.id);
                }
            } else {
                this.showToast(result.message || 'Error al procesar usuario', 'error');
            }
        } catch (error) {
            console.error('Error processing user:', error);
            this.showToast('Error de conexión al procesar usuario', 'error');
        }
    }
    
    showPasswordModal() {
        if (!this.selectedUser) return;
        
        const modal = document.getElementById('password-modal');
        const form = document.getElementById('password-form');
        
        form.reset();
        modal.classList.add('show');
    }
    
    async handlePasswordSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.target);
        
        const newPassword = formData.get('newPassword');
        const confirmPassword = formData.get('confirmPassword');
        
        if (newPassword !== confirmPassword) {
            this.showToast('Las contraseñas no coinciden', 'warning');
            return;
        }
        
        if (newPassword.length < 6) {
            this.showToast('La contraseña debe tener al menos 6 caracteres', 'warning');
            return;
        }
        
        try {
            const response = await fetch(`/api/users/${this.clientId}/${this.selectedUser.id}/password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ newPassword })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.closeModal('password-modal');
                this.showToast('Contraseña cambiada exitosamente', 'success');
            } else {
                this.showToast(result.message || 'Error al cambiar contraseña', 'error');
            }
        } catch (error) {
            console.error('Error changing password:', error);
            this.showToast('Error de conexión al cambiar contraseña', 'error');
        }
    }
    
    async toggleUserStatus() {
        if (!this.selectedUser) return;
        
        const newStatus = !this.selectedUser.is_active;
        const action = newStatus ? 'activar' : 'desactivar';
        
        if (!confirm(`¿Estás seguro de que deseas ${action} a ${this.selectedUser.name}?`)) {
            return;
        }
        
        try {
            const response = await fetch(`/api/users/${this.clientId}/${this.selectedUser.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ is_active: newStatus })
            });
            
            const result = await response.json();
            
            if (result.success) {
                await this.refreshData();
                this.selectUser(this.selectedUser.id); // Refresh details
                this.showToast(`Usuario ${newStatus ? 'activado' : 'desactivado'} exitosamente`, 'success');
            } else {
                this.showToast(result.message || 'Error al cambiar estado', 'error');
            }
        } catch (error) {
            console.error('Error changing user status:', error);
            this.showToast('Error de conexión al cambiar estado', 'error');
        }
    }
    
    async refreshData() {
        await this.showLoading();
        await this.loadData();
        this.renderData();
        await this.hideLoading();
        this.showToast('Datos actualizados', 'success');
    }
    
    async exportUsers() {
        try {
            const exportData = {
                users: this.users,
                stats: this.stats,
                exportedAt: new Date().toISOString(),
                exportedBy: 'admin'
            };
            
            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `usuarios-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('Usuarios exportados exitosamente', 'success');
        } catch (error) {
            console.error('Error exporting users:', error);
            this.showToast('Error al exportar usuarios', 'error');
        }
    }
    
    // Utility functions
    getInitials(name) {
        return name.split(' ')
            .map(word => word.charAt(0))
            .join('')
            .toUpperCase()
            .slice(0, 2);
    }
    
    formatRoleName(role) {
        const roleNames = {
            admin: 'Admin',
            manager: 'Gerente',
            mesero: 'Mesero',
            cajero: 'Cajero',
            employee: 'Empleado'
        };
        return roleNames[role] || role;
    }
    
    getAllPermissions() {
        return [
            { key: 'pos', name: 'Punto de Venta', icon: '🛒' },
            { key: 'inventory', name: 'Inventario', icon: '📦' },
            { key: 'users', name: 'Usuarios', icon: '👥' },
            { key: 'reports', name: 'Reportes', icon: '📊' },
            { key: 'cash', name: 'Caja', icon: '💰' },
            { key: 'tables', name: 'Mesas', icon: '🪑' }
        ];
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
}

// Global object for easy access
const usuarios = {
    init: function() {
        window.usersSystem = new UsersSystem();
    },
    
    // Delegate methods
    selectUser: (userId) => window.usersSystem?.selectUser(userId),
    filterUsers: () => window.usersSystem?.filterUsers(),
    showUserModal: (userId) => window.usersSystem?.showUserModal(userId),
    showEditModal: () => window.usersSystem?.showEditModal(),
    showPasswordModal: () => window.usersSystem?.showPasswordModal(),
    updatePermissionOptions: () => window.usersSystem?.updatePermissionOptions(),
    handleUserSubmit: (event) => window.usersSystem?.handleUserSubmit(event),
    handlePasswordSubmit: (event) => window.usersSystem?.handlePasswordSubmit(event),
    toggleUserStatus: () => window.usersSystem?.toggleUserStatus(),
    refreshData: () => window.usersSystem?.refreshData(),
    exportUsers: () => window.usersSystem?.exportUsers(),
    closeModal: (modalId) => window.usersSystem?.closeModal(modalId)
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing Users Management System...');
    usuarios.init();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UsersSystem;
}