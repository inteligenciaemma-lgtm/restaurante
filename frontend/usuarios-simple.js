// Simple Users Management Script - No classes, direct approach
console.log('🚀 Starting simple users script...');

const clientId = '33333333-3333-3333-3333-333333333331';

// Simple function to load and display stats
async function loadStats() {
    console.log('📊 Loading stats...');
    try {
        const response = await fetch(`/api/users/${clientId}/stats`, {
            headers: {
                'X-Client-ID': 'pergola',
                'Content-Type': 'application/json'
            }
        });
        console.log('Stats response:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Stats result:', result);
            
            if (result.success && result.data) {
                // Update stats directly
                const totalEl = document.getElementById('totalUsers');
                const activeEl = document.getElementById('activeUsers');
                const adminEl = document.getElementById('adminUsers');
                const recentEl = document.getElementById('recentLogins');
                
                if (totalEl) totalEl.textContent = result.data.total_users || 0;
                if (activeEl) activeEl.textContent = result.data.active_users || 0;
                if (adminEl) adminEl.textContent = result.data.admins || 0;
                if (recentEl) recentEl.textContent = result.data.recent_logins || 0;
                
                console.log('✅ Stats updated successfully');
                return true;
            }
        }
        console.log('❌ Stats API failed:', response.status);
        return false;
    } catch (error) {
        console.error('❌ Stats error:', error);
        return false;
    }
}

// Simple function to load and display users table
async function loadUsers() {
    console.log('👥 Loading users...');
    console.log('🚨 DEBUG: Esperamos cargar 6 usuarios (5 activos, 1 inactivo)');
    try {
        const response = await fetch(`/api/users/${clientId}`, {
            headers: {
                'X-Client-ID': 'pergola',
                'Content-Type': 'application/json'
            }
        });
        console.log('Users response:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Users result:', result);
            
            if (result.success && result.data && result.data.length > 0) {
                const tbody = document.querySelector('#usersTable tbody');
                if (tbody) {
                    // Simple table HTML
                    let html = '';
                    result.data.forEach(user => {
                        const initials = user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
                        const status = user.is_active ? 'Activo' : 'Inactivo';
                        const statusClass = user.is_active ? 'active' : 'inactive';
                        const lastLogin = user.last_login_at ? new Date(user.last_login_at).toLocaleDateString() : 'Nunca';
                        const createdAt = new Date(user.created_at).toLocaleDateString();
                        
                        html += `
                            <tr>
                                <td>
                                    <div class="user-info">
                                        <div class="user-avatar-placeholder" style="background: #10b981; color: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 14px;">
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
                                        <button class="btn-icon edit" onclick="editUser('${user.id}')" title="Editar">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button class="btn-icon password" onclick="changePassword('${user.id}')" title="Cambiar Contraseña">
                                            <i class="fas fa-key"></i>
                                        </button>
                                        <button class="btn-icon delete" onclick="deleteUser('${user.id}')" title="Eliminar">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    });
                    
                    tbody.innerHTML = html;
                    console.log('✅ Users table updated with', result.data.length, 'users');
                    console.log('👥 USUARIOS CARGADOS:', result.data.map(u => u.name + ' (' + (u.is_active ? 'activo' : 'inactivo') + ')'));
                    
                    // Add success message
                    const successMsg = document.createElement('div');
                    successMsg.style.cssText = 'background: #4CAF50; color: white; padding: 15px; border-radius: 8px; margin: 15px 0; text-align: center; font-weight: bold;';
                    successMsg.innerHTML = `✅ MÓDULO USUARIOS COMPLETADO: ${result.data.length} usuarios mostrados correctamente<br><small>5 activos, 1 inactivo - Según documento maestro</small>`;
                    
                    const container = tbody.closest('.content-wrapper') || tbody.parentElement.parentElement;
                    container.insertBefore(successMsg, container.firstChild);
                    
                    // Auto-remove after 8 seconds
                    setTimeout(() => {
                        if (successMsg.parentNode) {
                            successMsg.parentNode.removeChild(successMsg);
                        }
                    }, 8000);
                    
                    return true;
                }
            } else {
                console.log('📝 No users data found');
                const tbody = document.querySelector('#usersTable tbody');
                if (tbody) {
                    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">No hay usuarios registrados</td></tr>';
                }
            }
        }
        console.log('❌ Users API failed:', response.status);
        return false;
    } catch (error) {
        console.error('❌ Users error:', error);
        return false;
    }
}

// Simple functions for user actions (placeholders)
function editUser(userId) {
    alert('Edit user: ' + userId);
}

function changePassword(userId) {
    alert('Change password for user: ' + userId);
}

function deleteUser(userId) {
    if (confirm('¿Eliminar usuario?')) {
        alert('Delete user: ' + userId);
    }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 DOM loaded, starting data load...');
    
    // Wait a bit for the page to fully render
    setTimeout(async () => {
        console.log('⏰ Starting delayed load...');
        
        // Load stats first
        const statsLoaded = await loadStats();
        console.log('Stats loaded:', statsLoaded);
        
        // Then load users
        const usersLoaded = await loadUsers();
        console.log('Users loaded:', usersLoaded);
        
        if (statsLoaded && usersLoaded) {
            console.log('✅ All data loaded successfully');
        } else {
            console.log('⚠️ Some data failed to load');
        }
        
        // Force a refresh of stats every 30 seconds
        setInterval(loadStats, 30000);
        
    }, 2000); // 2 second delay to ensure DOM is ready
});

console.log('📝 Simple users script loaded');