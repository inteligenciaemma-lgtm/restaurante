// API Client para comunicación con el backend
class APIClient {
    constructor(baseURL = '/api') {
        this.baseURL = baseURL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const config = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        };

        try {
            console.log(`🌐 API Request: ${config.method || 'GET'} ${url}`);
            
            const response = await fetch(url, config);
            
            if (!response.ok) {
                const errorData = await response.text();
                let errorMessage;
                
                try {
                    const errorJson = JSON.parse(errorData);
                    errorMessage = errorJson.error || errorJson.message || `HTTP ${response.status}`;
                } catch {
                    errorMessage = errorData || `HTTP ${response.status}`;
                }
                
                throw new Error(errorMessage);
            }

            const data = await response.json();
            console.log('✅ API Response:', data);
            return data;
        } catch (error) {
            console.error('❌ API Error:', error);
            throw error;
        }
    }

    // Métodos HTTP
    async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        
        return this.request(url, {
            method: 'GET'
        });
    }

    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE'
        });
    }

    // Métodos específicos para el CRM
    async getClientes(filtros = {}) {
        return this.get('/crm/clientes', filtros);
    }

    async getCliente(id) {
        return this.get(`/crm/clientes/${id}`);
    }

    async createCliente(cliente) {
        return this.post('/crm/clientes', cliente);
    }

    async updateCliente(id, cliente) {
        return this.put(`/crm/clientes/${id}`, cliente);
    }

    async deleteCliente(id) {
        return this.delete(`/crm/clientes/${id}`);
    }

    async getCampanias(filtros = {}) {
        return this.get('/crm/campanias', filtros);
    }

    async createCampania(campania) {
        return this.post('/crm/campanias', campania);
    }

    async activarCampania(id) {
        return this.post(`/crm/campanias/${id}/activar`);
    }

    async getSegmentos() {
        return this.get('/crm/segmentos');
    }

    async recalcularSegmentos() {
        return this.post('/crm/segmentos/recalcular');
    }

    async getAnalytics(periodo = '30d') {
        return this.get('/crm/analytics', { periodo });
    }

    async getInteracciones(clienteId, limite = 50) {
        return this.get(`/crm/clientes/${clienteId}/interacciones`, { limite });
    }

    async registrarInteraccion(interaccion) {
        return this.post('/crm/interacciones', interaccion);
    }

    async exportarDatos(formato = 'json') {
        const response = await fetch(`${this.baseURL}/crm/export?formato=${formato}`);
        
        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        return response.blob();
    }

    async sincronizarVenta(ventaData) {
        return this.post('/crm/sync/venta', ventaData);
    }
}

// Instancia global del cliente API
window.apiClient = new APIClient();