// Utilidades para exportación de datos
class ExportUtils {
    static async exportToJSON(data, filename = 'export.json') {
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        this.downloadBlob(blob, filename);
    }

    static async exportToCSV(data, filename = 'export.csv', headers = []) {
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error('Los datos deben ser un array no vacío');
        }

        // Auto-generar headers si no se proporcionan
        if (headers.length === 0) {
            headers = Object.keys(data[0]);
        }

        // Generar CSV
        const csvHeaders = headers.join(',');
        const csvRows = data.map(row => 
            headers.map(header => {
                let value = row[header] || '';
                // Escapar comillas y comas
                if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                    value = `"${value.replace(/"/g, '""')}"`;
                }
                return value;
            }).join(',')
        );

        const csvContent = [csvHeaders, ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        this.downloadBlob(blob, filename);
    }

    static downloadBlob(blob, filename) {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    static formatClientesForExport(clientes) {
        return clientes.map(cliente => ({
            ID: cliente.id,
            Nombre: cliente.nombre,
            Email: cliente.email,
            Teléfono: cliente.telefono,
            'Fecha Registro': cliente.fecha_registro,
            'Fecha Nacimiento': cliente.fecha_nacimiento || 'N/A',
            Segmento: cliente.segmento?.nombre || 'N/A',
            'Total Gastado': cliente.historial?.total_gastado || 0,
            'Número Visitas': cliente.historial?.numero_visitas || 0,
            'Última Visita': cliente.historial?.ultima_visita || 'N/A',
            'Ticket Promedio': cliente.historial?.ticket_promedio || 0,
            Estado: cliente.estado,
            Notas: cliente.notas || ''
        }));
    }

    static async generateCompleteReport(crmData) {
        const reportData = {
            fecha_reporte: new Date().toISOString(),
            resumen: {
                total_clientes: crmData.clientes?.length || 0,
                total_campanias: crmData.campanias?.length || 0,
                total_segmentos: crmData.segmentos?.length || 0,
                clientes_activos: crmData.clientes?.filter(c => c.estado === 'activo').length || 0,
                campanias_activas: crmData.campanias?.filter(c => c.estado === 'activa').length || 0
            },
            clientes: this.formatClientesForExport(crmData.clientes || []),
            campanias: crmData.campanias || [],
            segmentos: crmData.segmentos || []
        };

        const filename = `reporte_crm_${new Date().toISOString().split('T')[0]}.json`;
        await this.exportToJSON(reportData, filename);
    }
}

// Hacer disponible globalmente
window.ExportUtils = ExportUtils;