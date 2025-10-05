// ==============================================
// SOCIOS COMERCIALES - SISTEMA COMPLETO
// ==============================================

class SociosManager {
    constructor() {
        this.partnerId = this.getPartnerId();
        this.apiBase = '/api/partners';
        this.currentSection = 'dashboard';
        this.partnerData = {
            id: 'socio123',
            name: 'Carlos Rodríguez',
            level: 'Oro',
            referralCode: 'CARLOSGANA30',
            clients: [],
            earnings: [],
            teamMembers: []
        };
        
        this.init();
    }
    
    getPartnerId() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('partnerId') || 'partner-001';
    }
    
    async init() {
        this.showLoading();
        this.setupEventListeners();
        await this.loadPartnerData();
        this.renderDashboard();
        this.hideLoading();
    }
    
    showLoading() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.style.display = 'flex';
        }
    }
    
    hideLoading() {
        setTimeout(() => {
            const loadingScreen = document.getElementById('loadingScreen');
            if (loadingScreen) {
                loadingScreen.style.display = 'none';
            }
        }, 1500);
    }
    
    setupEventListeners() {
        // Sidebar navigation
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('nav-link') || e.target.closest('.nav-link')) {
                const link = e.target.classList.contains('nav-link') ? e.target : e.target.closest('.nav-link');
                e.preventDefault();
                this.switchSection(link.dataset.section);
            }
        });
        
        // Mobile menu toggle
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebarOverlay');
        
        if (mobileMenuBtn && sidebar) {
            mobileMenuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('show');
                sidebarOverlay?.classList.toggle('show');
            });
        }
        
        if (sidebarOverlay) {
            sidebarOverlay.addEventListener('click', () => {
                sidebar?.classList.remove('show');
                sidebarOverlay.classList.remove('show');
            });
        }
        
        // Copy referral link
        const copyLinkBtn = document.getElementById('copyLinkBtn');
        if (copyLinkBtn) {
            copyLinkBtn.addEventListener('click', () => this.copyReferralLink());
        }
        
        // Share tools button
        const shareToolsBtn = document.getElementById('shareToolsBtn');
        if (shareToolsBtn) {
            shareToolsBtn.addEventListener('click', () => this.openShareModal());
        }
        
        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
    }
    
    switchSection(sectionName) {
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[data-section="${sectionName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
        
        // Update breadcrumb
        this.updateBreadcrumb(sectionName);
        
        // Show/hide sections
        document.querySelectorAll('.section-content').forEach(section => {
            section.classList.remove('active');
        });
        
        const targetSection = document.getElementById(sectionName + 'Section');
        if (targetSection) {
            targetSection.classList.add('active');
        }
        
        // Load section-specific data
        this.loadSectionData(sectionName);
    }
    
    updateBreadcrumb(sectionName) {
        const sectionNames = {
            'dashboard': 'Dashboard',
            'clients': 'Mis Restaurantes',
            'earnings': 'Ganancias', 
            'referrals': 'Herramientas de Venta',
            'team': 'Mi Equipo',
            'levels': 'Niveles de Socio'
        };
        
        const currentSubSection = document.getElementById('currentSubSection');
        if (currentSubSection) {
            currentSubSection.textContent = sectionNames[sectionName] || 'Dashboard';
        }
    }
    
    async loadPartnerData() {
        try {
            // Simulating API call with mock data
            this.partnerData = {
                id: 'socio123',
                name: 'Carlos Rodríguez', 
                level: 'Oro',
                referralCode: 'CARLOSGANA30',
                clients: [
                    { name: 'La Brasa Roja', date: '2025-08-01', plan: 'Profesional', commission: 40800, status: 'Activo' },
                    { name: 'El Corral', date: '2025-08-05', plan: 'Profesional', commission: 40800, status: 'Activo' },
                    { name: 'Sushi Bar Local', date: '2025-07-15', plan: 'Emprendedor', commission: 27200, status: 'Activo' },
                    { name: 'Café de la Esquina', date: '2025-07-20', plan: 'Básico', commission: 16320, status: 'Activo' },
                    { name: 'Pizzería Donatello', date: '2025-06-10', plan: 'Profesional', commission: 40800, status: 'Activo' },
                    { name: 'Restaurante Típico', date: '2025-06-02', plan: 'Emprendedor', commission: 27200, status: 'Activo' },
                    { name: 'Bar El Nocturno', date: '2025-05-18', plan: 'Básico', commission: 16320, status: 'Activo' },
                    { name: 'Frutería La Fresca', date: '2025-05-09', plan: 'Emprendedor', commission: 27200, status: 'Activo' },
                    { name: 'Asadero Central', date: '2025-04-25', plan: 'Profesional', commission: 40800, status: 'Activo' },
                    { name: 'Tacos & Cerveza', date: '2025-08-28', plan: 'Básico', commission: 0, status: 'Pendiente' }
                ],
                earnings: [
                    { month: 'Marzo', implementation: 160650, recurring: 40800 },
                    { month: 'Abril', implementation: 160650, recurring: 81600 },
                    { month: 'Mayo', implementation: 321300, recurring: 163200 },
                    { month: 'Junio', implementation: 321300, recurring: 244800 },
                    { month: 'Julio', implementation: 321300, recurring: 326400 },
                    { month: 'Agosto', implementation: 321300, recurring: 408000 }
                ],
                teamMembers: [
                    { name: 'Ana Gomez', clients: 4, monthlySales: 816000, bonus: 57120 },
                    { name: 'Luis Fernandez', clients: 2, monthlySales: 408000, bonus: 28560 }
                ]
            };
            
            console.log('✅ Partner data loaded:', this.partnerData);
        } catch (error) {
            console.error('Error loading partner data:', error);
            this.showToast('Error cargando datos', 'error');
        }
    }
    
    renderDashboard() {
        this.updateHeader();
        this.updateKPIs();
        this.updateReferralTools();
        this.renderClientsTable();
        this.renderEarningsChart();
        this.updateLevelsSection();
    }
    
    updateHeader() {
        const headerName = document.getElementById('headerPartnerName');
        const partnerName = document.getElementById('partnerName');
        const partnerLevel = document.getElementById('partnerLevel');
        const levelBadge = document.getElementById('levelBadge');
        
        if (headerName) headerName.textContent = this.partnerData.name.split(' ')[0];
        if (partnerName) partnerName.textContent = this.partnerData.name;
        if (partnerLevel) partnerLevel.textContent = `Socio ${this.partnerData.level}`;
        if (levelBadge) {
            levelBadge.textContent = `Socio ${this.partnerData.level}`;
            levelBadge.className = `level-badge level-${this.partnerData.level.toLowerCase()}`;
        }
    }
    
    updateKPIs() {
        const activeClients = this.partnerData.clients.filter(c => c.status === 'Activo').length;
        const monthlyCommission = this.partnerData.clients
            .filter(c => c.status === 'Activo')
            .reduce((sum, c) => sum + c.commission, 0);
        const totalEarnings = this.partnerData.earnings
            .reduce((sum, e) => sum + e.implementation + e.recurring, 0);
        
        const totalClientsEl = document.getElementById('totalClients');
        const monthlyCommissionEl = document.getElementById('monthlyCommission');
        const totalEarningsEl = document.getElementById('totalEarnings');
        const nextPayoutEl = document.getElementById('nextPayout');
        
        if (totalClientsEl) totalClientsEl.textContent = activeClients;
        if (monthlyCommissionEl) monthlyCommissionEl.textContent = this.formatCurrency(monthlyCommission);
        if (totalEarningsEl) totalEarningsEl.textContent = this.formatCurrency(totalEarnings);
        if (nextPayoutEl) nextPayoutEl.textContent = this.formatCurrency(monthlyCommission);
    }
    
    updateReferralTools() {
        const referralLink = document.getElementById('referralLink');
        const referralCode = document.getElementById('referralCode');
        
        const baseUrl = 'https://gastropyme.com/registro';
        const fullLink = `${baseUrl}?ref=${this.partnerData.referralCode}`;
        
        if (referralLink) referralLink.value = fullLink;
        if (referralCode) referralCode.value = this.partnerData.referralCode;
    }
    
    renderClientsTable() {
        const tbody = document.getElementById('clientsTableBody');
        if (!tbody) return;
        
        let html = '';
        this.partnerData.clients.forEach(client => {
            const statusClass = client.status === 'Activo' ? 'success' : 'warning';
            const statusIcon = client.status === 'Activo' ? 'check-circle' : 'clock';
            
            html += `
                <tr>
                    <td style="font-weight: 600;">${client.name}</td>
                    <td>${new Date(client.date).toLocaleDateString('es-CO')}</td>
                    <td><span class="gp-badge gp-badge--primary">${client.plan}</span></td>
                    <td style="color: var(--partner-success); font-weight: 600;">${this.formatCurrency(client.commission)}</td>
                    <td>
                        <span class="gp-badge gp-badge--${statusClass}">
                            <i class="fas fa-${statusIcon}"></i> ${client.status}
                        </span>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }
    
    renderEarningsChart() {
        const canvas = document.getElementById('earningsChart');
        if (!canvas) return;
        
        // Destroy existing chart if it exists
        if (this.earningsChartInstance) {
            this.earningsChartInstance.destroy();
        }
        
        const ctx = canvas.getContext('2d');
        const labels = this.partnerData.earnings.map(e => e.month);
        const implementationData = this.partnerData.earnings.map(e => e.implementation);
        const recurringData = this.partnerData.earnings.map(e => e.recurring);
        
        this.earningsChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Ganancia por Implementación',
                        data: implementationData,
                        backgroundColor: 'rgba(46, 125, 50, 0.3)',
                        borderColor: 'var(--partner-primary)',
                        borderWidth: 2
                    },
                    {
                        label: 'Ganancia Recurrente',
                        data: recurringData,
                        backgroundColor: 'rgba(102, 187, 106, 0.3)',
                        borderColor: 'var(--partner-secondary)',
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { 
                        stacked: true,
                        grid: { display: false }
                    },
                    y: { 
                        stacked: true,
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => this.formatCurrency(value)
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${context.dataset.label}: ${this.formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    updateLevelsSection() {
        const activeClients = this.partnerData.clients.filter(c => c.status === 'Activo').length;
        
        // Update tier cards
        const tiers = ['tierBronce', 'tierPlata', 'tierOro'];
        tiers.forEach(tierId => {
            const tier = document.getElementById(tierId);
            if (tier) {
                tier.classList.remove('active');
                if ((tierId === 'tierOro' && activeClients >= 26) ||
                    (tierId === 'tierPlata' && activeClients >= 11 && activeClients <= 25) ||
                    (tierId === 'tierBronce' && activeClients <= 10)) {
                    tier.classList.add('active');
                }
            }
        });
    }
    
    loadSectionData(sectionName) {
        switch(sectionName) {
            case 'clients':
                this.renderClientsTable();
                break;
            case 'earnings':
                setTimeout(() => this.renderEarningsChart(), 100);
                break;
            case 'levels':
                this.updateLevelsSection();
                break;
            default:
                break;
        }
    }
    
    copyReferralLink() {
        const linkInput = document.getElementById('referralLink');
        if (linkInput) {
            linkInput.select();
            document.execCommand('copy');
            this.showToast('¡Enlace copiado! Listo para compartir 🚀', 'success');
        }
    }
    
    openShareModal() {
        // Create and show share modal
        const modalHTML = `
            <div class="gp-modal-overlay" id="shareModal" style="display: flex;">
                <div class="gp-modal">
                    <div class="modal-header">
                        <h3><i class="fas fa-share-alt"></i> Compartir Herramientas</h3>
                        <button class="close" onclick="document.getElementById('shareModal').remove()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div style="text-align: center; padding: 2rem;">
                            <h4>Comparte tu enlace de referido</h4>
                            <div style="background: #f8f9fa; padding: 1rem; border-radius: 8px; margin: 1rem 0;">
                                <code>${document.getElementById('referralLink')?.value || ''}</code>
                            </div>
                            <p>O usa tu código de descuento: <strong>${this.partnerData.referralCode}</strong></p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="document.getElementById('shareModal').remove()">Cerrar</button>
                        <button class="btn btn-primary" onclick="sociosManager.copyReferralLink()">Copiar Enlace</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }
    
    logout() {
        if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
            // Clear session storage
            sessionStorage.clear();
            localStorage.clear();
            
            // Redirect to login or main page
            window.location.href = '/';
        }
    }
    
    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const messageEl = toast?.querySelector('.toast-message');
        const iconEl = toast?.querySelector('.toast-icon i');
        
        if (toast && messageEl && iconEl) {
            messageEl.textContent = message;
            
            // Update icon based on type
            const icons = {
                'success': 'fas fa-check',
                'error': 'fas fa-times',
                'warning': 'fas fa-exclamation-triangle',
                'info': 'fas fa-info-circle'
            };
            
            iconEl.className = icons[type] || icons.success;
            toast.classList.add('show');
            
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }
    }
    
    formatCurrency(value) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(value);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.sociosManager = new SociosManager();
});

// Export for global access
window.SociosManager = SociosManager;