/**
 * Asesor Inteligente (Servicio de IA)
 * 
 * Este servicio centraliza la lógica de los modelos de IA.
 * En una implementación real, podría comunicarse con una API de Machine Learning.
 */

/**
 * Analiza una orden en curso y sugiere un producto para añadir.
 * @param {Array<string>} currentItemIds - IDs de los productos ya en el ticket.
 * @returns {object|null} Una sugerencia de producto o null.
 */
function getUpsellingSuggestion(currentItemIds) {
    console.log('IA: Analizando orden para sugerencia de upselling...');
    // Lógica de IA: Market Basket Analysis.
    // Simulación: si hay una hamburguesa, sugerir papas.
    if (currentItemIds.includes('prod1') && !currentItemIds.includes('prod2')) {
        return {
            productId: 'prod2',
            message: 'Los clientes también suelen llevar Papas Fritas.',
        };
    }
    return null;
}

/**
 * Analiza datos históricos para detectar patrones de fraude.
 * @param {Array<object>} transactions - Transacciones a analizar.
 * @returns {Array<object>} Una lista de transacciones sospechosas.
 */
function detectAnomalousTransactions(transactions) {
    console.log('IA: Buscando anomalías en las transacciones...');
    // Lógica de IA: Detección de Anomalías.
    // Simulación: marcar transacciones con más de 2 anulaciones.
    const suspicious = transactions.filter(tx => tx.voids > 2);
    return suspicious;
}

module.exports = {
    getUpsellingSuggestion,
    detectAnomalousTransactions,
};
